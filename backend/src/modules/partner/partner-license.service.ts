import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '@common/services/cache.service';
import { PartnerProfile } from './entities/partner-profile.entity';
import { PartnerLicenseKey } from './entities/partner-license-key.entity';
import { PartnerExtensionLog } from './entities/partner-extension-log.entity';
import { PartnerService } from './partner.service';
import { EmailService } from '@modules/email/email.service';
import { PARTNER_TIERS, PartnerTier } from './constants/tier-limits.constant';

const KEY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class PartnerLicenseService {
  private readonly logger = new Logger(PartnerLicenseService.name);

  constructor(
    @InjectRepository(PartnerProfile)
    private readonly profileRepo: Repository<PartnerProfile>,
    @InjectRepository(PartnerLicenseKey)
    private readonly keyRepo: Repository<PartnerLicenseKey>,
    @InjectRepository(PartnerExtensionLog)
    private readonly logRepo: Repository<PartnerExtensionLog>,
    private readonly partnerService: PartnerService,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
  ) {}

  // ==========================================
  // PLANS (from constant, not DB)
  // ==========================================

  getPlans() {
    return Object.entries(PARTNER_TIERS).map(([code, config]) => ({
      code,
      name: config.name,
      price: config.price,
      features: config,
    }));
  }

  // ==========================================
  // UNIFIED VERIFY — reads partner_profiles.tier
  // ==========================================

  async verify(
    userId: number,
    deviceId?: string,
    userInfo?: { email?: string; fullName?: string },
  ) {
    const cacheKey = `cache:partner:ext:lic:${userId}:${deviceId || 'default'}`;

    const cached =
      await this.cacheService.get<Record<string, unknown>>(cacheKey);
    if (cached) return cached;

    // Find or auto-create partner profile
    const partner = await this.partnerService.findOrCreateForUser(
      userId,
      userInfo,
    );

    // Check subscription expiry → auto-downgrade to free
    if (partner.tier !== 'free' && partner.subscriptionExpiresAt) {
      if (new Date(partner.subscriptionExpiresAt) < new Date()) {
        const oldTier = partner.tier;
        partner.tier = 'free';
        partner.subscriptionExpiresAt = null;
        partner.subscriptionStartsAt = null;
        await this.profileRepo.save(partner);
        this.logger.log(
          `Auto-downgraded partner ${partner.partnerId} from ${oldTier} to free (expired)`,
        );

        // Send expiry email (non-blocking)
        if (partner.user?.email) {
          this.emailService
            .sendSubscriptionExpired(partner.user.email, {
              name: partner.displayName || partner.nickname,
              tier: PARTNER_TIERS[oldTier as PartnerTier]?.name || oldTier,
            })
            .catch(() => {});
        }
      }
    }

    const tier = (partner.tier as PartnerTier) || 'free';
    const tierConfig = PARTNER_TIERS[tier] || PARTNER_TIERS.free;

    // Auto-add device to active license key (if any)
    if (deviceId) {
      const activeLicense = await this.keyRepo.findOne({
        where: { userId, status: 'active' },
      });
      if (activeLicense) {
        const devices = activeLicense.activeDevices || [];
        if (!devices.find((d) => d.deviceId === deviceId)) {
          if (devices.length >= activeLicense.maxDevices) {
            return {
              valid: false,
              reason: 'max_devices',
              maxDevices: activeLicense.maxDevices,
              message: `Tối đa ${activeLicense.maxDevices} thiết bị`,
            };
          }
          devices.push({ deviceId, activatedAt: new Date().toISOString() });
          activeLicense.activeDevices = devices;
          await this.keyRepo.save(activeLicense);
        }
      }
    }

    const usage = await this.getUsageToday(userId);
    const daysLeft = partner.subscriptionExpiresAt
      ? Math.ceil(
          (new Date(partner.subscriptionExpiresAt).getTime() - Date.now()) /
            86400000,
        )
      : null;

    const result = {
      valid: true,
      tier,
      displayName: tierConfig.name,
      features: tierConfig,
      expiresAt: partner.subscriptionExpiresAt,
      daysLeft,
      partnerId: partner.partnerId,
      usage,
    };

    await this.cacheService.set(cacheKey, result, CacheService.TTL.MEDIUM);
    return result;
  }

  // ==========================================
  // ACTIVATE — upgrades partner tier
  // ==========================================

  async activate(
    userId: number,
    licenseKey: string,
    deviceId?: string,
    userInfo?: { email?: string; fullName?: string },
  ) {
    const key = licenseKey.toUpperCase().trim();

    const license = await this.keyRepo.findOne({ where: { licenseKey: key } });
    if (!license) throw new NotFoundException('Key không tồn tại');
    if (license.status === 'revoked')
      throw new BadRequestException('Key đã bị thu hồi');
    if (license.status === 'expired')
      throw new BadRequestException('Key đã hết hạn');
    if (
      license.status === 'active' &&
      license.userId &&
      license.userId !== userId
    ) {
      throw new BadRequestException('Key đã được kích hoạt bởi tài khoản khác');
    }

    const keyTier = (license.tier as PartnerTier) || 'free';
    const tierConfig = PARTNER_TIERS[keyTier] || PARTNER_TIERS.free;

    // Find or create partner profile
    const partner = await this.partnerService.findOrCreateForUser(
      userId,
      userInfo,
    );

    if (license.status === 'unused') {
      const days = license.billingCycle === 'yearly' ? 365 : 30;
      const now = new Date();
      const exp = new Date(now);
      exp.setDate(exp.getDate() + days);

      // Activate key
      license.userId = userId;
      license.status = 'active';
      license.activatedAt = now;
      license.expiresAt = exp;
      license.activeDevices = deviceId
        ? [{ deviceId, activatedAt: now.toISOString() }]
        : [];
      await this.keyRepo.save(license);

      // Upgrade partner tier
      partner.tier = keyTier;
      partner.subscriptionStartsAt = now;
      partner.subscriptionExpiresAt = exp;
      await this.profileRepo.save(partner);

      this.logger.log(
        `Activated key ${key} for user ${userId}, tier ${keyTier}`,
      );

      // Send activation email (non-blocking)
      if (userInfo?.email) {
        this.emailService
          .sendLicenseActivated(userInfo.email, {
            name: userInfo.fullName || partner.displayName,
            tier: tierConfig.name,
            licenseKey: key,
            billingCycle:
              license.billingCycle === 'yearly' ? 'Hàng năm' : 'Hàng tháng',
            expiresAt: exp.toLocaleDateString('vi-VN'),
          })
          .catch(() => {});
      }
    } else if (
      license.status === 'active' &&
      license.userId === userId &&
      deviceId
    ) {
      const devices = license.activeDevices || [];
      if (!devices.find((d) => d.deviceId === deviceId)) {
        if (devices.length >= license.maxDevices) {
          throw new BadRequestException(
            `Tối đa ${license.maxDevices} thiết bị`,
          );
        }
        devices.push({ deviceId, activatedAt: new Date().toISOString() });
        license.activeDevices = devices;
        await this.keyRepo.save(license);
      }
    }

    await this.invalidateUserCache(userId);

    return {
      tier: keyTier,
      displayName: tierConfig.name,
      features: tierConfig,
      expiresAt: license.expiresAt,
    };
  }

  /**
   * Auto-activate tier for user (after payment or admin action).
   * Upgrades partner profile tier directly.
   */
  async autoActivateForUser(
    userId: number,
    tierCode: string,
    billingCycle: string = 'monthly',
    userInfo?: { email?: string; fullName?: string },
  ) {
    const tier = tierCode as PartnerTier;
    if (!PARTNER_TIERS[tier])
      throw new NotFoundException(`Tier "${tierCode}" not found`);

    const partner = await this.partnerService.findOrCreateForUser(
      userId,
      userInfo,
    );
    const days = billingCycle === 'yearly' ? 365 : 30;
    const now = new Date();

    // If already on same tier → extend from current expiry
    if (partner.tier === tier && partner.subscriptionExpiresAt) {
      const base =
        new Date(partner.subscriptionExpiresAt) > now
          ? new Date(partner.subscriptionExpiresAt)
          : now;
      const newExpiry = new Date(base);
      newExpiry.setDate(newExpiry.getDate() + days);
      partner.subscriptionExpiresAt = newExpiry;
      await this.profileRepo.save(partner);
      await this.invalidateUserCache(userId);

      return {
        tier,
        displayName: PARTNER_TIERS[tier].name,
        expiresAt: newExpiry,
        extended: true,
      };
    }

    // Upgrade tier
    const exp = new Date(now);
    exp.setDate(exp.getDate() + days);
    partner.tier = tier;
    partner.subscriptionStartsAt = now;
    partner.subscriptionExpiresAt = exp;
    await this.profileRepo.save(partner);

    // Expire old keys + gen receipt key
    await this.keyRepo.update(
      { userId, status: 'active' },
      { status: 'expired' },
    );
    const licenseKey = this.generateKeyString();
    await this.keyRepo.save(
      this.keyRepo.create({
        licenseKey,
        userId,
        tier,
        billingCycle,
        status: 'active',
        maxDevices: tier === 'ultra' ? 5 : 2,
        activatedAt: now,
        expiresAt: exp,
        activeDevices: [],
        notes: 'Auto-activated',
      }),
    );

    await this.invalidateUserCache(userId);
    this.logger.log(`Auto-activated tier ${tier} for user ${userId}`);

    return {
      tier,
      displayName: PARTNER_TIERS[tier].name,
      expiresAt: exp,
      extended: false,
      licenseKey,
    };
  }

  async deactivate(userId: number, deviceId: string) {
    const license = await this.keyRepo.findOne({
      where: { userId, status: 'active' },
    });
    if (!license) throw new NotFoundException('Không tìm thấy license');

    license.activeDevices = (license.activeDevices || []).filter(
      (d) => d.deviceId !== deviceId,
    );
    await this.keyRepo.save(license);
    await this.invalidateUserCache(userId);

    return { success: true, message: 'Đã gỡ thiết bị' };
  }

  // ==========================================
  // USAGE TRACKING
  // ==========================================

  async logUsage(
    userId: number,
    action: string,
    keyword?: string,
    itemsCount?: number,
    ipAddress?: string,
  ) {
    const license = await this.keyRepo.findOne({
      where: { userId, status: 'active' },
    });

    await this.logRepo.save(
      this.logRepo.create({
        userId,
        licenseId: license?.id || null,
        action,
        keyword: keyword || null,
        itemsCount: itemsCount || 0,
        ipAddress: ipAddress || null,
      }),
    );

    const dateKey = new Date().toISOString().slice(0, 10);
    await this.cacheService.incr(
      `partner:ext:usage:${userId}:${action}:${dateKey}`,
      86400,
    );
  }

  async getUsageToday(userId: number): Promise<Record<string, number>> {
    const dateKey = new Date().toISOString().slice(0, 10);
    const actions = ['search', 'bulk_crawl', 'export', 'analytics_view'];
    const result: Record<string, number> = {};
    for (const action of actions) {
      result[action] =
        (await this.cacheService.get<number>(
          `partner:ext:usage:${userId}:${action}:${dateKey}`,
        )) || 0;
    }
    return result;
  }

  async checkLimit(
    userId: number,
    action: string,
    params?: { keywords?: number; maxSP?: number },
  ): Promise<{
    allowed: boolean;
    used: number;
    limit: number;
    remaining: number;
    message?: string;
    maxKeywords?: number;
    maxSPPerKW?: number;
  }> {
    const verifyResult = await this.verify(userId);
    const features = verifyResult.features as Record<string, unknown>;

    const dateKey = new Date().toISOString().slice(0, 10);
    const used =
      (await this.cacheService.get<number>(
        `partner:ext:usage:${userId}:${action}:${dateKey}`,
      )) || 0;

    if (action === 'search') {
      // Daily search limit
      const limit = Number(features.dailySearches) || 5;
      if (limit !== -1 && used >= limit) {
        return {
          allowed: false,
          used,
          limit,
          remaining: 0,
          message: `Hết ${limit} lượt tìm kiếm hôm nay`,
        };
      }

      // maxKeywords enforcement
      const maxKW = Number(features.maxKeywords) || 1;
      if (maxKW !== -1 && params?.keywords && params.keywords > maxKW) {
        return {
          allowed: false,
          used,
          limit,
          remaining: 0,
          message: `Tối đa ${maxKW} keyword/lần. Cần nâng gói.`,
          maxKeywords: maxKW,
        };
      }

      // maxSPPerKW enforcement
      const maxSP = Number(features.maxSPPerKW) || 50;
      if (maxSP !== -1 && params?.maxSP && params.maxSP > maxSP) {
        return {
          allowed: false,
          used,
          limit,
          remaining: 0,
          message: `Tối đa ${maxSP} SP/keyword. Cần nâng gói.`,
          maxSPPerKW: maxSP,
        };
      }

      return {
        allowed: true,
        used,
        limit,
        remaining: limit === -1 ? -1 : limit - used,
        maxKeywords: maxKW,
        maxSPPerKW: maxSP,
      };
    }
    if (action === 'bulk_crawl') {
      if (!features.bulkCrawl)
        return {
          allowed: false,
          used: 0,
          limit: 0,
          remaining: 0,
          message: 'Cần gói Pro+',
        };
      return { allowed: true, used, limit: -1, remaining: -1 };
    }
    if (action === 'export') {
      if (!features.extExport)
        return {
          allowed: false,
          used: 0,
          limit: 0,
          remaining: 0,
          message: 'Cần gói Pro+',
        };
      return { allowed: true, used, limit: -1, remaining: -1 };
    }
    if (action === 'analytics_view') {
      if (!features.analytics)
        return {
          allowed: false,
          used: 0,
          limit: 0,
          remaining: 0,
          message: 'Cần gói Pro+',
        };
      return { allowed: true, used, limit: -1, remaining: -1 };
    }
    return { allowed: true, used, limit: -1, remaining: -1 };
  }

  // ==========================================
  // ADMIN: KEY MANAGEMENT
  // ==========================================

  async generateKeys(
    tier: string,
    count: number,
    adminUserId: number,
    billingCycle: string = 'monthly',
    notes?: string,
  ): Promise<string[]> {
    if (!PARTNER_TIERS[tier as PartnerTier])
      throw new NotFoundException(`Tier "${tier}" not found`);

    const batchId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const keys: string[] = [];

    for (let i = 0; i < count; i++) {
      const licenseKey = this.generateKeyString();
      await this.keyRepo.save(
        this.keyRepo.create({
          licenseKey,
          tier,
          billingCycle,
          status: 'unused',
          maxDevices: tier === 'ultra' ? 5 : 2,
          generatedBy: adminUserId,
          batchId,
          notes: notes || null,
        }),
      );
      keys.push(licenseKey);
    }

    this.logger.log(
      `Generated ${count} keys for tier ${tier}, batch ${batchId}`,
    );
    return keys;
  }

  async getKeys(filters: {
    status?: string;
    tier?: string;
    batchId?: string;
    userId?: number;
    page?: number;
    limit?: number;
  }) {
    const { status, tier, batchId, userId, page = 1, limit = 20 } = filters;

    const qb = this.keyRepo
      .createQueryBuilder('k')
      .leftJoinAndSelect('k.user', 'user')
      .orderBy('k.createdAt', 'DESC');

    if (status) qb.andWhere('k.status = :status', { status });
    if (tier) qb.andWhere('k.tier = :tier', { tier });
    if (batchId) qb.andWhere('k.batchId = :batchId', { batchId });
    if (userId) qb.andWhere('k.userId = :userId', { userId });

    const total = await qb.getCount();
    const items = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async revokeKey(keyId: number, reason?: string) {
    const key = await this.keyRepo.findOne({ where: { id: keyId } });
    if (!key) throw new NotFoundException('Key not found');

    key.status = 'revoked';
    key.revokedAt = new Date();
    key.revokeReason = reason || null;
    await this.keyRepo.save(key);

    // Downgrade partner to free if this was their active key
    if (key.userId) {
      const partner = await this.profileRepo.findOne({
        where: { userId: key.userId },
        relations: ['user'],
      });
      if (partner && partner.tier !== 'free') {
        partner.tier = 'free';
        partner.subscriptionExpiresAt = null;
        await this.profileRepo.save(partner);
      }
      await this.invalidateUserCache(key.userId);

      // Send revocation email
      if (partner?.user?.email) {
        this.emailService
          .sendLicenseRevoked(partner.user.email, {
            name: partner.displayName || partner.nickname,
            reason: reason || undefined,
          })
          .catch(() => {});
      }
    }

    return { success: true };
  }

  async extendKey(keyId: number, days: number) {
    const key = await this.keyRepo.findOne({ where: { id: keyId } });
    if (!key) throw new NotFoundException('Key not found');
    if (!key.expiresAt)
      throw new BadRequestException('Key chưa được kích hoạt');

    const newExpiry = new Date(key.expiresAt);
    newExpiry.setDate(newExpiry.getDate() + days);
    key.expiresAt = newExpiry;
    if (key.status === 'expired') key.status = 'active';
    await this.keyRepo.save(key);

    // Also extend partner subscription
    if (key.userId) {
      const partner = await this.profileRepo.findOne({
        where: { userId: key.userId },
      });
      if (partner) {
        partner.subscriptionExpiresAt = newExpiry;
        if (key.tier) partner.tier = key.tier;
        await this.profileRepo.save(partner);
      }
      await this.invalidateUserCache(key.userId);
    }

    return { success: true, expiresAt: newExpiry };
  }

  async getDashboardStats() {
    const [totalKeys, activeKeys, unusedKeys, expiredKeys] = await Promise.all([
      this.keyRepo.count(),
      this.keyRepo.count({ where: { status: 'active' } }),
      this.keyRepo.count({ where: { status: 'unused' } }),
      this.keyRepo.count({ where: { status: 'expired' } }),
    ]);

    const activeUsers = await this.keyRepo
      .createQueryBuilder('k')
      .select('COUNT(DISTINCT k.user_id)', 'count')
      .where('k.status = :status', { status: 'active' })
      .getRawOne();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayUsage = await this.logRepo
      .createQueryBuilder('l')
      .select('COUNT(*)', 'count')
      .where('l.created_at >= :start', { start: todayStart })
      .getRawOne();

    return {
      totalKeys,
      activeKeys,
      unusedKeys,
      expiredKeys,
      activeUsers: parseInt(activeUsers?.count || '0', 10),
      todayUsage: parseInt(todayUsage?.count || '0', 10),
    };
  }

  async getUsageStats(filters: {
    userId?: number;
    action?: string;
    days?: number;
    page?: number;
    limit?: number;
  }) {
    const { userId, action, days = 7, page = 1, limit = 50 } = filters;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const qb = this.logRepo
      .createQueryBuilder('l')
      .where('l.created_at >= :since', { since })
      .orderBy('l.created_at', 'DESC');

    if (userId) qb.andWhere('l.user_id = :userId', { userId });
    if (action) qb.andWhere('l.action = :action', { action });

    const total = await qb.getCount();
    const items = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
    return { items, total, page, limit };
  }

  // ==========================================
  // HELPERS
  // ==========================================

  private generateKeyString(): string {
    const seg = () =>
      Array.from(
        { length: 4 },
        () => KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)],
      ).join('');
    return `TVP-${seg()}-${seg()}-${seg()}`;
  }

  private async invalidateUserCache(userId: number): Promise<void> {
    await this.cacheService.deleteByPrefix(`cache:partner:ext:lic:${userId}:`);
  }
}
