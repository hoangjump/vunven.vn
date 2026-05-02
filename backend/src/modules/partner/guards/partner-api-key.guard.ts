import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash } from 'crypto';
import { CacheService } from '@common/services/cache.service';
import { PartnerProfile } from '../entities/partner-profile.entity';
import { PARTNER_TIERS, PartnerTier } from '../constants/tier-limits.constant';

/**
 * Partner API Key Guard
 * Validates external API requests using the x-partner-key header.
 * Handles key rotation grace period, quota checks, burst limiting,
 * and debounced last_used updates.
 */
@Injectable()
export class PartnerApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(PartnerApiKeyGuard.name);

  constructor(
    @InjectRepository(PartnerProfile)
    private readonly partnerRepo: Repository<PartnerProfile>,
    private readonly cacheService: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // Extract and validate key format
    const apiKey = request.headers['x-partner-key'];
    if (!apiKey || typeof apiKey !== 'string') {
      throw new UnauthorizedException('Invalid partner API key');
    }

    if (!apiKey.startsWith('tvp_live_')) {
      throw new UnauthorizedException('Invalid partner API key');
    }

    // Hash the key
    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    // Lookup partner by key hash
    let profile = await this.partnerRepo.findOne({
      where: { apiKeyHash: keyHash },
    });

    // If not found in DB, check Redis for rotation grace period
    if (!profile) {
      const oldPartnerId = await this.cacheService.get(
        `partner:old_key:${keyHash}`,
      );
      if (oldPartnerId) {
        profile = await this.partnerRepo.findOne({
          where: { partnerId: parseInt(String(oldPartnerId), 10) },
        });
      }
    }

    if (!profile) {
      throw new UnauthorizedException('Invalid partner API key');
    }

    // Check partner status
    if (profile.status !== 'active') {
      throw new UnauthorizedException('Invalid partner API key');
    }

    const tier = profile.tier as PartnerTier;
    const tierConfig = PARTNER_TIERS[tier] || PARTNER_TIERS.free;

    // Monthly quota check (skip if unlimited)
    if (tierConfig.maxApiReqs !== -1) {
      const now = new Date();
      const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const quotaKey = `partner:quota:${profile.partnerId}:${yearMonth}`;

      const quotaResult = await this.cacheService.checkRateLimit(
        quotaKey,
        tierConfig.maxApiReqs,
        2678400, // 31 days
      );

      // Set rate limit headers
      response.setHeader('X-RateLimit-Limit', tierConfig.maxApiReqs);
      response.setHeader('X-RateLimit-Remaining', quotaResult.remaining);
      response.setHeader('X-RateLimit-Reset', quotaResult.resetIn);

      if (!quotaResult.allowed) {
        throw new HttpException(
          'Monthly API quota exceeded. Please upgrade your plan.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // Burst limit check
    const burstKey = `partner:burst:${profile.partnerId}`;
    const burstResult = await this.cacheService.checkRateLimit(
      burstKey,
      tierConfig.rateLimitPerSecond,
      1,
    );

    if (!burstResult.allowed) {
      throw new HttpException(
        'Rate limit exceeded. Please slow down.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Debounced last_used update (every 5 minutes)
    const lastUsedKey = `partner:last_used:${profile.partnerId}`;
    const lastUsedExists = await this.cacheService.get(lastUsedKey);
    if (!lastUsedExists) {
      try {
        await this.partnerRepo.update(profile.partnerId, {
          apiKeyLastUsed: new Date(),
        });
        await this.cacheService.set(lastUsedKey, '1', 300);
      } catch (err) {
        this.logger.warn(
          `Failed to update last_used for partner ${profile.partnerId}: ${err.message}`,
        );
      }
    }

    request.partnerProfile = profile;
    return true;
  }
}
