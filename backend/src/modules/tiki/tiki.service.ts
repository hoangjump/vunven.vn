import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { PlatformConfigService } from '@modules/platform-config/platform-config.service';
import { UrlShortenerService } from '@modules/url-shortener/url-shortener.service';
import { TikiAffiliateLink } from './entities/tiki-affiliate-link.entity';
import { TikiRefSequence } from './entities/tiki-ref-sequence.entity';

interface TikiUserLike {
  userId?: number;
  sub?: number;
  refCode?: string | null;
  referralCode?: string | null;
}

interface TikiExtraConfig {
  owner?: string;
  payout_model?: string;
  apiUrl?: string;
  partnerName?: string;
  partnerCode?: string;
}

interface TikiCreateResponse {
  data?: {
    tially_links?: Array<{
      tracking_link?: string;
      short_link?: string;
    }>;
  };
  success?: boolean;
  error?: unknown;
}

export interface TikiGenerateLinkResult {
  success: true;
  shortLink: string;
  trackingLink: string;
  originalLink: string;
  code: string;
  sequence: number;
  message: string;
}

@Injectable()
export class TikiService {
  private readonly logger = new Logger(TikiService.name);
  private readonly defaultApiUrl =
    'https://affiliate.tiki.com.vn/api/v1/universal-campaigns/create';

  constructor(
    @InjectRepository(TikiAffiliateLink)
    private readonly tikiAffiliateLinkRepository: Repository<TikiAffiliateLink>,
    private readonly dataSource: DataSource,
    private readonly platformConfigService: PlatformConfigService,
    private readonly urlShortenerService: UrlShortenerService,
    private readonly configService: ConfigService,
  ) {}

  async generateLink(
    user: TikiUserLike,
    originalLink: string,
  ): Promise<TikiGenerateLinkResult> {
    const userId = this.resolveUserId(user);
    const normalizedOriginalLink = this.validateTikiUrl(originalLink);
    const referralCode = this.resolveReferralCode(user);
    const sequence = await this.allocateSequence(userId, referralCode);
    const code = `VUNVEN${referralCode}${sequence}`;
    const config = await this.getTikiConfig();
    const requestPayload = this.buildRequestPayload(
      code,
      referralCode,
      normalizedOriginalLink,
      config.extraConfig,
    );

    try {
      const response = await fetch(config.apiUrl, {
        method: 'POST',
        headers: this.buildHeaders(config.accessToken, config.cookieHeader),
        body: JSON.stringify(requestPayload),
      });

      const responseBody = (await response.json().catch(() => null)) as
        | TikiCreateResponse
        | null;

      if (!response.ok || !responseBody?.data) {
        throw new ServiceUnavailableException('Tiki chưa tạo được link hoàn tiền');
      }

      const trackingLink = this.normalizeTrackingLink(
        responseBody.data.tially_links?.[0]?.tracking_link,
      );
      const shortenedUrl = await this.urlShortenerService.create(userId, {
        originalUrl: trackingLink,
        title: 'Tiki Hoàn Tiền',
      });
      const shortLink = `${this.getShortUrlBase()}/${shortenedUrl.shortCode}`;

      await this.tikiAffiliateLinkRepository.save(
        this.tikiAffiliateLinkRepository.create({
          userId,
          referralCode,
          sequence,
          campaignCode: code,
          campaignName: referralCode,
          originalLink: normalizedOriginalLink,
          trackingLink,
          shortUrlId: shortenedUrl.urlId,
          shortCode: shortenedUrl.shortCode,
          rawResponse: responseBody as Record<string, unknown>,
          status: 'success',
          errorMessage: null,
        }),
      );

      return {
        success: true,
        shortLink,
        trackingLink,
        originalLink: normalizedOriginalLink,
        code,
        sequence,
        message: 'Tạo link Tiki hoàn tiền thành công!',
      };
    } catch (error) {
      await this.persistFailedLink(
        userId,
        referralCode,
        sequence,
        code,
        normalizedOriginalLink,
        error,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }

      this.logger.error(
        `Tiki link generation failed: code=${code}, message=${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw new ServiceUnavailableException('Tiki chưa tạo được link hoàn tiền');
    }
  }

  private resolveUserId(user: TikiUserLike): number {
    const userId = Number(user.userId || user.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('Không xác định được người dùng');
    }
    return userId;
  }

  private resolveReferralCode(user: TikiUserLike): string {
    const rawCode = user.refCode || user.referralCode || `U${this.resolveUserId(user)}`;
    const sanitized = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!sanitized) {
      throw new BadRequestException('Mã giới thiệu không hợp lệ');
    }
    return sanitized;
  }

  private validateTikiUrl(originalLink: string): string {
    let url: URL;
    try {
      url = new URL(originalLink.trim());
    } catch {
      throw new BadRequestException('Link Tiki không hợp lệ');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new BadRequestException('Link Tiki phải dùng http hoặc https');
    }

    const hostname = url.hostname.toLowerCase();
    if (hostname !== 'tiki.vn' && !hostname.endsWith('.tiki.vn')) {
      throw new BadRequestException('Link phải thuộc tiki.vn');
    }

    url.protocol = 'https:';
    return url.toString();
  }

  private async allocateSequence(
    userId: number,
    referralCode: string,
  ): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        `
          INSERT INTO tiki_ref_sequences (user_id, referral_code, current_sequence)
          VALUES ($1, $2, 0)
          ON CONFLICT (referral_code) DO NOTHING
        `,
        [userId, referralCode],
      );

      const rows = await manager.query(
        `
          UPDATE tiki_ref_sequences
          SET current_sequence = current_sequence + 1,
              user_id = COALESCE(user_id, $1),
              updated_at = NOW()
          WHERE referral_code = $2
          RETURNING current_sequence
        `,
        [userId, referralCode],
      );

      const sequence = Number(rows[0]?.current_sequence);
      if (!Number.isInteger(sequence) || sequence <= 0) {
        throw new InternalServerErrorException('Không tạo được số thứ tự Tiki');
      }
      return sequence;
    });
  }

  private async getTikiConfig(): Promise<{
    accessToken: string;
    cookieHeader: string | null;
    apiUrl: string;
    extraConfig: TikiExtraConfig;
  }> {
    const config = await this.platformConfigService.findByPlatformInternal('tiki');
    if (!config || !config.isActive) {
      throw new ServiceUnavailableException('Chưa cấu hình Tiki affiliate');
    }

    const extraConfig = (config.extraConfig || {}) as TikiExtraConfig;
    const accessToken = config.accessToken?.trim();
    if (!accessToken) {
      throw new ServiceUnavailableException('Tiki access token chưa được cấu hình');
    }

    if (!extraConfig.owner) {
      throw new ServiceUnavailableException('Tiki owner chưa được cấu hình');
    }

    return {
      accessToken,
      cookieHeader: this.resolveCookieHeader(config.cookies),
      apiUrl: extraConfig.apiUrl || this.defaultApiUrl,
      extraConfig,
    };
  }

  private resolveCookieHeader(cookies: Record<string, unknown> | null): string | null {
    if (!cookies) {
      return null;
    }

    if (typeof cookies.cookieHeader === 'string') {
      return cookies.cookieHeader;
    }

    const pairs = Object.entries(cookies)
      .filter(([, value]) => typeof value === 'string' || typeof value === 'number')
      .map(([key, value]) => `${key}=${value}`);

    return pairs.length > 0 ? pairs.join('; ') : null;
  }

  private buildRequestPayload(
    code: string,
    referralCode: string,
    originalLink: string,
    extraConfig: TikiExtraConfig,
  ) {
    return {
      code,
      name: referralCode,
      type: 'UNIVERSAL',
      tially_links: [
        {
          partner_name: extraConfig.partnerName || 'TIKI-AFF',
          partner_code: extraConfig.partnerCode || 'TIKIAFF',
          original_link: originalLink,
        },
      ],
      owner: extraConfig.owner,
      payout_model: extraConfig.payout_model || 'CPS',
    };
  }

  private buildHeaders(accessToken: string, cookieHeader: string | null) {
    const headers: Record<string, string> = {
      accept: '*/*',
      'accept-language': 'vi-VN',
      authorization: `Bearer ${accessToken}`,
      'content-type': 'text/plain;charset=UTF-8',
      origin: 'https://affiliate.tiki.com.vn',
      referer: 'https://affiliate.tiki.com.vn/get-link/build-link',
      'user-agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari/537.36',
    };

    if (cookieHeader) {
      headers.cookie = cookieHeader;
    }

    return headers;
  }

  private normalizeTrackingLink(rawLink: string | undefined): string {
    if (!rawLink) {
      throw new ServiceUnavailableException('Tiki không trả tracking_link');
    }

    const normalized = rawLink.trim().replace(/^hhttps:\/\//i, 'https://');
    let url: URL;
    try {
      url = new URL(normalized);
    } catch {
      throw new ServiceUnavailableException('Tiki trả tracking_link không hợp lệ');
    }

    if (url.protocol !== 'https:') {
      throw new ServiceUnavailableException('Tiki tracking_link phải dùng https');
    }

    return url.toString();
  }

  private async persistFailedLink(
    userId: number,
    referralCode: string,
    sequence: number,
    code: string,
    originalLink: string,
    error: unknown,
  ): Promise<void> {
    try {
      await this.tikiAffiliateLinkRepository.save(
        this.tikiAffiliateLinkRepository.create({
          userId,
          referralCode,
          sequence,
          campaignCode: code,
          campaignName: referralCode,
          originalLink,
          trackingLink: null,
          shortUrlId: null,
          shortCode: null,
          rawResponse: null,
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        }),
      );
    } catch (persistError) {
      this.logger.warn(
        `Failed to persist Tiki failure row: code=${code}, message=${persistError instanceof Error ? persistError.message : 'Unknown error'}`,
      );
    }
  }

  private getShortUrlBase(): string {
    return this.configService.get<string>('FRONTEND_URL') || 'https://vunven.vn';
  }
}
