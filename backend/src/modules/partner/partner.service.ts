import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash, randomBytes } from 'crypto';
import { PartnerProfile } from './entities/partner-profile.entity';
import { CreatePartnerDto, UpdatePartnerDto } from './dto';
import { CacheService } from '@common/services/cache.service';
import { PARTNER_TIERS } from './constants/tier-limits.constant';

/**
 * Partner Service
 * Core business logic for partner profile management
 */
@Injectable()
export class PartnerService {
  private readonly logger = new Logger(PartnerService.name);

  constructor(
    @InjectRepository(PartnerProfile)
    private readonly partnerProfileRepository: Repository<PartnerProfile>,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Find existing partner profile or auto-create for extension users.
   */
  async findOrCreateForUser(
    userId: number,
    userInfo?: { email?: string; fullName?: string },
  ): Promise<PartnerProfile> {
    const existing = await this.partnerProfileRepository.findOne({
      where: { userId },
    });
    if (existing) return existing;

    const emailPrefix =
      userInfo?.email?.split('@')[0]?.replace(/[^a-zA-Z0-9]/g, '') || 'user';
    const suffix = Math.random().toString(36).slice(2, 6);
    const nickname = `${emailPrefix}${suffix}`.toLowerCase().slice(0, 50);

    const partner = this.partnerProfileRepository.create({
      userId,
      nickname,
      displayName: userInfo?.fullName || nickname,
      status: 'active',
      tier: 'free',
    });

    const saved = await this.partnerProfileRepository.save(partner);
    this.logger.log(
      `Auto-created partner: userId=${userId}, nickname=${nickname}`,
    );
    return saved;
  }

  /**
   * Register a new partner profile (manual)
   */
  async register(
    userId: number,
    dto: CreatePartnerDto,
  ): Promise<PartnerProfile> {
    // Check nickname uniqueness
    const existingNickname = await this.partnerProfileRepository.findOne({
      where: { nickname: dto.nickname },
    });
    if (existingNickname) {
      throw new ConflictException('Nickname đã được sử dụng');
    }

    // Check user doesn't already have a partner profile
    const existingProfile = await this.partnerProfileRepository.findOne({
      where: { userId },
    });
    if (existingProfile) {
      throw new ConflictException('Tài khoản đã có hồ sơ đối tác');
    }

    const partner = this.partnerProfileRepository.create({
      userId,
      nickname: dto.nickname,
      displayName: dto.displayName,
      description: dto.description || null,
      status: 'active',
      tier: 'free',
    });

    const saved = await this.partnerProfileRepository.save(partner);
    this.logger.log(
      `Partner registered: userId=${userId}, nickname=${dto.nickname}`,
    );
    return saved;
  }

  /**
   * Find partner profile by user ID
   */
  async findByUserId(userId: number): Promise<PartnerProfile | null> {
    return this.partnerProfileRepository.findOne({
      where: { userId },
    });
  }

  /**
   * Find partner profile by nickname
   */
  async findByNickname(nickname: string): Promise<PartnerProfile | null> {
    return this.partnerProfileRepository.findOne({
      where: { nickname },
    });
  }

  /**
   * Find partner profile by API key hash
   */
  async findByApiKeyHash(hash: string): Promise<PartnerProfile | null> {
    return this.partnerProfileRepository.findOne({
      where: { apiKeyHash: hash },
    });
  }

  /**
   * Find partner profile by ID (throws if not found)
   */
  async findById(partnerId: number): Promise<PartnerProfile> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }
    return partner;
  }

  /**
   * Update partner profile
   */
  async updateProfile(
    partnerId: number,
    dto: UpdatePartnerDto,
  ): Promise<PartnerProfile> {
    const partner = await this.findById(partnerId);
    const tierConfig =
      PARTNER_TIERS[partner.tier as keyof typeof PARTNER_TIERS] ||
      PARTNER_TIERS.free;

    // Tier-gated fields: branding (logo, favicon) requires Pro+
    if (tierConfig.branding !== 'full') {
      if (dto.logoUrl || dto.faviconUrl) {
        throw new ForbiddenException('Custom branding yêu cầu gói Pro trở lên');
      }
    }

    // Tier-gated: SEO fields require Pro+
    if (!tierConfig.seo) {
      if (dto.seoTitle || dto.seoDescription || dto.ogImageUrl) {
        throw new ForbiddenException('SEO settings yêu cầu gói Pro trở lên');
      }
    }

    // Tier-gated: floating icons limit
    if (
      dto.floatingIcons &&
      Array.isArray(dto.floatingIcons) &&
      tierConfig.maxIcons !== -1
    ) {
      if (dto.floatingIcons.length > tierConfig.maxIcons) {
        throw new ForbiddenException(
          `Gói ${tierConfig.name} chỉ cho phép tối đa ${tierConfig.maxIcons} floating icon. Vui lòng nâng cấp.`,
        );
      }
    }

    // Tier-gated: fanpage URL requires Pro+
    if (!tierConfig.fbLanding && dto.fanpageUrl) {
      throw new ForbiddenException('Fanpage URL yêu cầu gói Pro trở lên');
    }

    const allowedFields = [
      'displayName',
      'description',
      'themeConfig',
      'logoUrl',
      'faviconUrl',
      'seoTitle',
      'seoDescription',
      'ogImageUrl',
      'floatingIcons',
      'fanpageUrl',
      'shopeeAffiliateId',
      'lazadaAffiliateId',
      'tiktokAffiliateId',
      'accesstradeId',
    ];
    for (const field of allowedFields) {
      if (dto[field] !== undefined) {
        partner[field] = dto[field];
      }
    }
    const saved = await this.partnerProfileRepository.save(partner);

    this.logger.log(`Partner profile updated: partnerId=${partnerId}`);
    return saved;
  }

  /**
   * Generate a new API key for a partner
   * Returns the full key (shown once only)
   */
  async generateApiKey(
    partnerId: number,
  ): Promise<{ key: string; prefix: string }> {
    const partner = await this.findById(partnerId);

    const raw = randomBytes(32).toString('hex');
    const fullKey = `tvp_live_${raw}`;
    const hash = createHash('sha256').update(fullKey).digest('hex');
    const prefix = fullKey.substring(0, 12);

    partner.apiKeyHash = hash;
    partner.apiKeyPrefix = prefix;
    partner.apiKeyCreatedAt = new Date();
    await this.partnerProfileRepository.save(partner);

    this.logger.log(
      `API key generated for partner ${partnerId}, prefix=${prefix}`,
    );
    return { key: fullKey, prefix };
  }

  /**
   * Rotate API key — old key remains valid for 24h via Redis
   */
  async rotateApiKey(
    partnerId: number,
  ): Promise<{ key: string; prefix: string }> {
    const partner = await this.findById(partnerId);

    // Save old hash to Redis with 24h TTL for graceful migration
    if (partner.apiKeyHash) {
      await this.cacheService.set(
        `partner:old_key:${partner.apiKeyHash}`,
        String(partnerId),
        CacheService.TTL.DAY,
      );
      this.logger.log(
        `Old API key cached for 24h migration: partnerId=${partnerId}`,
      );
    }

    // Generate new key
    return this.generateApiKey(partnerId);
  }

  /**
   * Revoke API key
   */
  async revokeApiKey(partnerId: number): Promise<void> {
    const partner = await this.findById(partnerId);

    partner.apiKeyHash = null;
    partner.apiKeyPrefix = null;
    await this.partnerProfileRepository.save(partner);

    this.logger.log(`API key revoked for partner ${partnerId}`);
  }

  /**
   * Downgrade partner to free tier
   */
  async downgradeToFree(partnerId: number): Promise<void> {
    const partner = await this.findById(partnerId);

    partner.tier = 'free';
    partner.subscriptionStartsAt = null;
    partner.subscriptionExpiresAt = null;
    await this.partnerProfileRepository.save(partner);

    this.logger.log(`Partner ${partnerId} downgraded to free tier`);
  }

  /**
   * Update API key last used timestamp
   */
  async updateLastUsed(partnerId: number): Promise<void> {
    await this.partnerProfileRepository.update(partnerId, {
      apiKeyLastUsed: new Date(),
    });
  }
}
