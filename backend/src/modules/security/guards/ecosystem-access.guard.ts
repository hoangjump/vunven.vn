import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import Redis from 'ioredis';

@Injectable()
export class EcosystemAccessGuard implements CanActivate {
  private readonly logger = new Logger(EcosystemAccessGuard.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const internalKey = request.header('x-vunven-internal-key');
    const caller = request.header('x-vunven-caller');
    const appKey = request.header('x-vunven-app-key');
    const platform = request.header('x-platform');

    const expectedInternalKey = this.configService.get<string>(
      'ECOSYSTEM_INTERNAL_KEY',
      '',
    );
    const expectedAppKey = this.configService.get<string>(
      'IOS_APP_CONTENT_KEY',
      '',
    );

    if (
      expectedInternalKey &&
      internalKey === expectedInternalKey &&
      caller === 'web-bff'
    ) {
      return true;
    }

    if (
      expectedAppKey &&
      appKey === expectedAppKey &&
      platform?.toLowerCase() === 'ios'
    ) {
      return true;
    }

    if (await this.verifyDeal1kSignedRequest(request)) {
      return true;
    }

    this.logRejectedRequest(request, 'not_authorized');

    throw new ForbiddenException(
      'This resource is restricted to VunVen ecosystem clients.',
    );
  }

  private async verifyDeal1kSignedRequest(request: {
    originalUrl?: string;
    url?: string;
    path?: string;
    method?: string;
    body?: unknown;
    header(name: string): string | undefined;
    ip?: string;
  }): Promise<boolean> {
    if (!this.isDeal1kPartnerPath(request)) {
      return false;
    }

    const caller = request.header('x-vunven-caller');
    const expectedCaller = this.configService.get<string>(
      'DEAL1K_SIGNED_CALLER',
      'deal1k-web',
    );

    if (caller !== expectedCaller) {
      return false;
    }

    const secret = this.configService.get<string>('DEAL1K_HMAC_SECRET', '');
    if (!secret) {
      this.logRejectedRequest(request, 'missing_deal1k_secret');
      return false;
    }

    const timestampHeader = request.header('x-vunven-timestamp');
    const nonce = request.header('x-vunven-nonce');
    const signature = request.header('x-vunven-signature');

    if (!timestampHeader || !nonce || !signature) {
      this.logRejectedRequest(request, 'missing_signed_headers');
      return false;
    }

    const timestamp = Number.parseInt(timestampHeader, 10);
    if (!Number.isFinite(timestamp)) {
      this.logRejectedRequest(request, 'invalid_timestamp');
      return false;
    }

    const skewWindowSeconds = this.configService.get<number>(
      'ECOSYSTEM_SIGNED_SKEW_SECONDS',
      60,
    );
    const now = Math.floor(Date.now() / 1000);
    const skew = Math.abs(now - timestamp);
    if (skew > skewWindowSeconds) {
      this.logRejectedRequest(request, 'timestamp_skew', skew);
      return false;
    }

    const canonicalPathWithQuery = this.buildCanonicalPathWithQuery(request);
    const bodyHash = this.buildBodyHash(request);
    const method = (request.method || 'GET').toUpperCase();
    const payload = [
      method,
      canonicalPathWithQuery,
      bodyHash,
      String(timestamp),
      nonce,
      caller,
    ].join('\n');

    const expectedSignature = createHmac('sha256', secret)
      .update(payload)
      .digest('hex');

    if (!this.signaturesMatch(expectedSignature, signature)) {
      this.logRejectedRequest(request, 'signature_mismatch', skew);
      return false;
    }

    const nonceTtlSeconds = this.configService.get<number>(
      'ECOSYSTEM_SIGNED_NONCE_TTL_SECONDS',
      90,
    );
    const nonceKey = `ecosystem_nonce:${caller}:${nonce}`;
    const reserved = await this.redis.set(
      nonceKey,
      '1',
      'EX',
      nonceTtlSeconds,
      'NX',
    );

    if (reserved !== 'OK') {
      this.logRejectedRequest(request, 'nonce_replay', skew, true);
      return false;
    }

    return true;
  }

  private isDeal1kPartnerPath(request: {
    originalUrl?: string;
    url?: string;
    path?: string;
  }): boolean {
    const rawPath = request.path || request.originalUrl || request.url || '';
    return rawPath.includes('/flash-deals/partner');
  }

  private buildCanonicalPathWithQuery(request: {
    originalUrl?: string;
    url?: string;
  }): string {
    const rawUrl = request.originalUrl || request.url || '';
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const sortedEntries = Array.from(parsedUrl.searchParams.entries()).sort(
      ([keyA, valueA], [keyB, valueB]) => {
        if (keyA === keyB) {
          return valueA.localeCompare(valueB);
        }
        return keyA.localeCompare(keyB);
      },
    );

    const sortedParams = new URLSearchParams();
    for (const [key, value] of sortedEntries) {
      sortedParams.append(key, value);
    }

    const search = sortedParams.toString();
    return search ? `${parsedUrl.pathname}?${search}` : parsedUrl.pathname;
  }

  private buildBodyHash(request: {
    method?: string;
    body?: unknown;
  }): string {
    const method = (request.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || request.body == null) {
      return createHash('sha256').update('').digest('hex');
    }

    const body =
      typeof request.body === 'string'
        ? request.body
        : Buffer.isBuffer(request.body)
          ? request.body
          : JSON.stringify(request.body);

    return createHash('sha256').update(body).digest('hex');
  }

  private signaturesMatch(expected: string, actual: string): boolean {
    if (!/^[a-fA-F0-9]+$/.test(actual) || actual.length !== expected.length) {
      return false;
    }

    return timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(actual.toLowerCase(), 'hex'),
    );
  }

  private logRejectedRequest(
    request: {
      originalUrl?: string;
      url?: string;
      ip?: string;
      header(name: string): string | undefined;
    },
    rejectReason: string,
    skew?: number,
    replay = false,
  ) {
    this.logger.warn(
      `Rejected ecosystem request path=${request.originalUrl || request.url} ip=${request.ip || 'unknown'} caller=${request.header('x-vunven-caller') || 'none'} platform=${request.header('x-platform') || 'none'} requestId=${request.header('x-request-id') || 'none'} skew=${typeof skew === 'number' ? skew : 'n/a'} replay=${replay ? 'yes' : 'no'} rejectReason=${rejectReason} hasInternalKey=${request.header('x-vunven-internal-key') ? 'yes' : 'no'} hasAppKey=${request.header('x-vunven-app-key') ? 'yes' : 'no'} ua=${request.header('user-agent') || 'unknown'}`,
    );
  }
}
