import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHmac } from 'crypto';
import { ShopeeConfig } from '../entities/shopee-config.entity';
import { CreateShopeeConfigDto } from '../dto/create-shopee-config.dto';
import { UpdateShopeeConfigDto } from '../dto/update-shopee-config.dto';
import { ShopeeAlertService } from './shopee-alert.service';

@Injectable()
export class ShopeeConfigService {
  private readonly logger = new Logger(ShopeeConfigService.name);

  constructor(
    @InjectRepository(ShopeeConfig)
    private configRepo: Repository<ShopeeConfig>,
    private alertService: ShopeeAlertService,
  ) {}

  // ===== Encoding (simple base64) =====
  encode(text: string): string {
    if (!text) return text;
    return Buffer.from(text, 'utf-8').toString('base64');
  }

  decode(encoded: string): string {
    if (!encoded) return encoded;
    try {
      const base64Regex = /^[A-Za-z0-9+/=]+$/;

      if (
        encoded.includes('; ') ||
        encoded.includes('SPC_') ||
        !base64Regex.test(encoded)
      ) {
        return encoded;
      }

      const decoded = Buffer.from(encoded, 'base64').toString('utf-8');

      if (decoded && decoded.length > 0 && !decoded.includes('\ufffd')) {
        return decoded;
      }

      return encoded;
    } catch {
      return encoded;
    }
  }

  // ===== Shopee API Signature =====
  generateSignature(
    partnerId: string,
    partnerKey: string,
    apiPath: string,
    timestamp: number,
    accessToken?: string,
    shopId?: string,
  ): string {
    let baseString = `${partnerId}${apiPath}${timestamp}`;
    if (accessToken) baseString += accessToken;
    if (shopId) baseString += shopId;

    return createHmac('sha256', partnerKey).update(baseString).digest('hex');
  }

  // ===== Safe Response =====
  toSafeResponse(config: ShopeeConfig) {
    return {
      id: config.id,
      region: config.region,
      displayName: config.displayName,
      isActive: config.isActive,
      verificationStatus: config.verificationStatus,
      verifiedAt: config.verifiedAt,
      integrationMethod: config.integrationMethod,
      hasCookies: !!config.cookies,
      hasAppId: !!config.appId,
      hasAppSecret: !!config.appSecret,
      hasAccessToken: !!config.accessToken,
      hasRefreshToken: !!config.refreshToken,
      hasAffiliateId: !!config.affiliateId,
      tokenExpiresAt: config.tokenExpiresAt,
      isTokenExpired: config.tokenExpiresAt
        ? new Date() > config.tokenExpiresAt
        : true,
      cashbackMinPercentage: config.cashbackMinPercentage,
      cashbackMaxPercentage: config.cashbackMaxPercentage,
      cashbackWeightFactor: config.cashbackWeightFactor,
      categoryRates: config.categoryRates,
      autoSyncEnabled: config.autoSyncEnabled,
      syncIntervalMinutes: config.syncIntervalMinutes,
      lastSyncAt: config.lastSyncAt,
      lastSyncStatus: config.lastSyncStatus,
      lastSyncError: config.lastSyncError,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  // ===== CRUD Operations =====
  async create(dto: CreateShopeeConfigDto): Promise<unknown> {
    const config = this.configRepo.create({
      ...dto,
      appSecret: dto.appSecret ? this.encode(dto.appSecret) : null,
      accessToken: dto.accessToken ? this.encode(dto.accessToken) : null,
      refreshToken: dto.refreshToken ? this.encode(dto.refreshToken) : null,
    });

    const saved = await this.configRepo.save(config);
    return this.toSafeResponse(saved);
  }

  async findAll(): Promise<unknown[]> {
    const configs = await this.configRepo.find({
      order: { region: 'ASC' },
    });
    return configs.map((c) => this.toSafeResponse(c));
  }

  async findOne(id: number): Promise<unknown> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config) throw new NotFoundException(`Shopee config #${id} not found`);
    return this.toSafeResponse(config);
  }

  async findByRegion(region: string): Promise<unknown> {
    const config = await this.configRepo.findOne({ where: { region } });
    if (!config)
      throw new NotFoundException(`Shopee config for ${region} not found`);
    return this.toSafeResponse(config);
  }

  async findByRegionInternal(region: string): Promise<ShopeeConfig | null> {
    const config = await this.configRepo.findOne({ where: { region } });
    if (!config) return null;

    return {
      ...config,
      cookies: this.decode(config.cookies),
      appSecret: this.decode(config.appSecret),
      accessToken: this.decode(config.accessToken),
      refreshToken: this.decode(config.refreshToken),
    };
  }

  async update(id: number, dto: UpdateShopeeConfigDto): Promise<unknown> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config) throw new NotFoundException(`Shopee config #${id} not found`);

    const updateData: Partial<ShopeeConfig> = { ...dto };
    if (dto.appSecret) updateData.appSecret = this.encode(dto.appSecret);
    if (dto.accessToken) updateData.accessToken = this.encode(dto.accessToken);
    if (dto.refreshToken)
      updateData.refreshToken = this.encode(dto.refreshToken);

    await this.configRepo.update(id, updateData);
    const updated = await this.configRepo.findOne({ where: { id } });
    return this.toSafeResponse(updated);
  }

  async remove(id: number): Promise<void> {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config) throw new NotFoundException(`Shopee config #${id} not found`);
    await this.configRepo.remove(config);
  }

  // ===== Shopee API Integration =====
  async verifyCredentials(
    id: number,
  ): Promise<{ success: boolean; message: string }> {
    const config = await this.configRepo.findOne({ where: { id } });

    if (!config) {
      return { success: false, message: 'Config not found' };
    }

    if (config.integrationMethod === 'cookie') {
      if (!config.cookies) {
        return { success: false, message: 'Missing cookies' };
      }

      try {
        const cookiesString = this.decode(config.cookies);

        if (!cookiesString || cookiesString.length < 10) {
          await this.alertService.sendAdminAlert(
            'Shopee Cookies Invalid',
            'Cookies quá ngắn hoặc không hợp lệ.',
            config.region,
          );
          return { success: false, message: 'Invalid cookies: too short' };
        }

        const testUrl = `${config.affiliateBaseUrl}/api/v3/report/list?page_size=1&page_num=1&version=1`;

        this.logger.log(`Verifying cookies for ${config.region}...`);

        const response = await fetch(testUrl, {
          method: 'GET',
          headers: {
            Cookie: cookiesString,
            accept: 'application/json, text/plain, */*',
            'affiliate-program-type': '1',
            referer: `${config.affiliateBaseUrl}/report/conversion_report`,
            'user-agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          },
        });

        if (!response.ok) {
          await this.configRepo.update(id, { verificationStatus: 'failed' });
          await this.alertService.sendAdminAlert(
            'Shopee API Error',
            `API trả về status ${response.status}. Có thể cookies đã hết hạn.`,
            config.region,
          );
          return { success: false, message: `API returned ${response.status}` };
        }

        const data = await response.json();

        if (data.code !== 0) {
          await this.configRepo.update(id, { verificationStatus: 'failed' });
          await this.alertService.sendAdminAlert(
            'Shopee Cookies Expired',
            `Lỗi: ${data.msg || 'Cookies expired or invalid'}`,
            config.region,
          );
          return {
            success: false,
            message: data.msg || 'Cookies expired or invalid',
          };
        }

        await this.configRepo.update(id, {
          verificationStatus: 'verified',
          verifiedAt: new Date(),
        });

        return {
          success: true,
          message: 'Cookies verified successfully! API access confirmed.',
        };
      } catch (error) {
        this.logger.error(`Verify cookies failed: ${error.message}`);
        await this.configRepo.update(id, { verificationStatus: 'failed' });
        await this.alertService.sendAdminAlert(
          'Shopee Verification Failed',
          `Exception: ${error.message}`,
          config.region,
        );
        return {
          success: false,
          message: `Verification failed: ${error.message}`,
        };
      }
    }

    if (config.integrationMethod === 'oauth') {
      const decodedConfig = {
        ...config,
        appSecret: this.decode(config.appSecret),
        accessToken: this.decode(config.accessToken),
      };

      if (!decodedConfig.appId || !decodedConfig.appSecret) {
        return { success: false, message: 'Missing App ID or App Secret' };
      }

      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const path = '/api/v2/shop/get_shop_info';
        const signature = this.generateSignature(
          decodedConfig.appId,
          decodedConfig.appSecret,
          path,
          timestamp,
          decodedConfig.accessToken,
        );

        const url = `https://partner.shopeemall.com${path}`;
        const params = new URLSearchParams({
          partner_id: decodedConfig.appId,
          timestamp: timestamp.toString(),
          sign: signature,
          ...(decodedConfig.accessToken && {
            access_token: decodedConfig.accessToken,
          }),
        });

        const response = await fetch(`${url}?${params.toString()}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        const data = await response.json();

        if (data.error) {
          await this.configRepo.update(id, {
            verificationStatus: 'failed',
          });
          return { success: false, message: data.message || 'API error' };
        }

        await this.configRepo.update(id, {
          verificationStatus: 'verified',
          verifiedAt: new Date(),
        });

        return {
          success: true,
          message: 'OAuth credentials verified successfully',
        };
      } catch (error) {
        this.logger.error(`Verify OAuth credentials failed: ${error.message}`);
        await this.configRepo.update(id, {
          verificationStatus: 'failed',
        });
        return { success: false, message: error.message };
      }
    }

    return { success: false, message: 'Unknown integration method' };
  }
}
