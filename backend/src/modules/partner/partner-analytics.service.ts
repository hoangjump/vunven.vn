import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerApiUsage } from './entities/partner-api-usage.entity';
import { PartnerLandingPage } from './entities/partner-landing-page.entity';
import { PartnerProfile } from './entities/partner-profile.entity';
import { PARTNER_TIERS } from './constants/tier-limits.constant';
import { CacheService } from '@common/services/cache.service';

/**
 * Partner Analytics Service
 * Tracks API usage, page views, and provides real-time + historical analytics
 */
@Injectable()
export class PartnerAnalyticsService {
  private readonly logger = new Logger(PartnerAnalyticsService.name);

  constructor(
    @InjectRepository(PartnerApiUsage)
    private readonly apiUsageRepository: Repository<PartnerApiUsage>,
    @InjectRepository(PartnerLandingPage)
    private readonly landingPageRepository: Repository<PartnerLandingPage>,
    @InjectRepository(PartnerProfile)
    private readonly partnerProfileRepository: Repository<PartnerProfile>,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Get current month usage summary
   * Reads from Redis counter first (real-time), fallback to DB
   */
  async getUsageSummary(partnerId: number): Promise<{
    currentMonth: {
      requests: number;
      converts: number;
      views: number;
      clicks: number;
    };
    tier: string;
    limit: number;
  }> {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });
    if (!partner) {
      throw new NotFoundException(`Đối tác với ID ${partnerId} không tồn tại`);
    }

    const period = this.getCurrentPeriod();
    const tierConfig =
      PARTNER_TIERS[partner.tier as keyof typeof PARTNER_TIERS];

    // Read real-time quota counter from Redis (same key used by PartnerApiKeyGuard)
    const quotaKey = `partner:quota:${partnerId}:${period}`;
    const quotaRaw = await this.cacheService.get(quotaKey);
    const quotaRequests = quotaRaw ? parseInt(String(quotaRaw), 10) : 0;

    // Aggregate actual views/clicks from all landing pages
    const pageStats = await this.landingPageRepository
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.viewCount), 0)', 'totalViews')
      .addSelect('COALESCE(SUM(p.clickCount), 0)', 'totalClicks')
      .where('p.partnerId = :partnerId', { partnerId })
      .getRawOne();

    const totalViews = parseInt(pageStats?.totalViews || '0', 10);
    const totalClicks = parseInt(pageStats?.totalClicks || '0', 10);

    // API requests from Redis quota or DB
    let requests = quotaRequests;
    if (!requests) {
      const dbUsage = await this.apiUsageRepository.findOne({
        where: { partnerId, period },
      });
      requests = dbUsage ? Number(dbUsage.requestCount) : 0;
    }

    return {
      currentMonth: {
        requests,
        converts: 0,
        views: totalViews,
        clicks: totalClicks,
      },
      tier: partner.tier,
      limit: tierConfig?.maxApiReqs ?? 500,
    };
  }

  /**
   * Flush Redis usage counters to database
   * Called by cron job periodically
   */
  async flushUsageToDb(): Promise<void> {
    this.logger.log('Flushing partner usage counters from Redis to DB...');

    const prefix = 'partner:usage:';
    const cursor = '0';
    let flushedCount = 0;

    // Scan for all partner usage keys
    const keysToProcess = new Map<string, { field: string; key: string }>();

    do {
      // Use scan via cache service pattern — we need raw Redis scan here
      // We'll collect keys by scanning the known pattern
      const scanKey = `${prefix}*:requests`;

      // Get all partner IDs that have usage data
      // We scan for :requests keys and derive partners from them
      const requestsExists = await this.cacheService.exists(
        scanKey.replace('*', ''),
      );
      if (!requestsExists) break;

      // Since CacheService doesn't expose raw scan, we'll use deleteByPrefix pattern
      // but instead collect the keys. For now, use a pragmatic approach:
      // scan known partners from DB and check Redis for each
      break;
    } while (cursor !== '0');

    // Pragmatic approach: query all active partners and check Redis
    const partners = await this.partnerProfileRepository.find({
      where: { status: 'active' },
      select: ['partnerId'],
    });

    const period = this.getCurrentPeriod();

    for (const partner of partners) {
      const redisPrefix = `partner:usage:${partner.partnerId}:${period}`;
      const [requests, converts, views, clicks] = await Promise.all([
        this.cacheService.get<number>(`${redisPrefix}:requests`),
        this.cacheService.get<number>(`${redisPrefix}:converts`),
        this.cacheService.get<number>(`${redisPrefix}:views`),
        this.cacheService.get<number>(`${redisPrefix}:clicks`),
      ]);

      // Skip if no data in Redis
      if (
        requests === null &&
        converts === null &&
        views === null &&
        clicks === null
      ) {
        continue;
      }

      // Upsert into DB
      const existing = await this.apiUsageRepository.findOne({
        where: { partnerId: partner.partnerId, period },
      });

      if (existing) {
        existing.requestCount = requests || Number(existing.requestCount);
        existing.linkConverts = converts || Number(existing.linkConverts);
        existing.pageViews = views || Number(existing.pageViews);
        existing.uniqueClicks = clicks || Number(existing.uniqueClicks);
        await this.apiUsageRepository.save(existing);
      } else {
        const usage = this.apiUsageRepository.create({
          partnerId: partner.partnerId,
          period,
          requestCount: requests || 0,
          linkConverts: converts || 0,
          pageViews: views || 0,
          uniqueClicks: clicks || 0,
        });
        await this.apiUsageRepository.save(usage);
      }

      flushedCount++;
    }

    this.logger.log(`Flushed usage data for ${flushedCount} partners`);
  }

  /**
   * Get analytics history from DB
   */
  async getAnalytics(
    partnerId: number,
    period?: string,
  ): Promise<PartnerApiUsage[]> {
    const where: Record<string, unknown> = { partnerId };
    if (period) {
      where.period = period;
    }

    return this.apiUsageRepository.find({
      where,
      order: { period: 'DESC' },
    });
  }

  /**
   * Get current period string (YYYY-MM)
   */
  private getCurrentPeriod(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }
}
