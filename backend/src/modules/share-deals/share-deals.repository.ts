import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Between,
  LessThan,
  MoreThanOrEqual,
  MoreThan,
} from 'typeorm';
import {
  ShareDeal,
  ShareDealConversion,
  ShareDealLeaderboard,
} from './entities';
import { ConversionStatus } from './entities/share-deal-conversion.entity';

/**
 * Share Deals Repository
 * Handles database operations for share deals
 */
@Injectable()
export class ShareDealsRepository {
  constructor(
    @InjectRepository(ShareDeal)
    private readonly shareDealRepo: Repository<ShareDeal>,

    @InjectRepository(ShareDealConversion)
    private readonly conversionRepo: Repository<ShareDealConversion>,

    @InjectRepository(ShareDealLeaderboard)
    private readonly leaderboardRepo: Repository<ShareDealLeaderboard>,
  ) {}

  // ============================================
  // Share Deal Operations
  // ============================================

  /**
   * Create a new share deal
   */
  async createShareDeal(data: Partial<ShareDeal>): Promise<ShareDeal> {
    const shareDeal = this.shareDealRepo.create(data);
    return this.shareDealRepo.save(shareDeal);
  }

  /**
   * Find share deal by share code
   */
  async findByShareCode(shareCode: string): Promise<ShareDeal | null> {
    return this.shareDealRepo.findOne({
      where: { shareCode },
      relations: ['sharer'],
    });
  }

  /**
   * Find share deal by ID
   */
  async findById(id: number): Promise<ShareDeal | null> {
    return this.shareDealRepo.findOne({
      where: { id },
      relations: ['sharer'],
    });
  }

  /**
   * Find share deals by user
   */
  async findByUserId(
    userId: number,
    limit: number = 20,
    offset: number = 0,
  ): Promise<ShareDeal[]> {
    return this.shareDealRepo.find({
      where: { sharerUserId: userId },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  /**
   * Count share deals by user
   */
  async countByUserId(userId: number): Promise<number> {
    return this.shareDealRepo.count({
      where: { sharerUserId: userId },
    });
  }

  /**
   * Find active share deals by user
   */
  async findActiveByUserId(userId: number): Promise<ShareDeal[]> {
    return this.shareDealRepo.find({
      where: {
        sharerUserId: userId,
        status: 'active',
        expiresAt: MoreThanOrEqual(new Date()),
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Update share deal click count
   */
  async incrementClickCount(id: number): Promise<void> {
    await this.shareDealRepo.increment({ id }, 'clickCount', 1);
  }

  /**
   * Check if share code exists
   */
  async shareCodeExists(shareCode: string): Promise<boolean> {
    const count = await this.shareDealRepo.count({
      where: { shareCode },
    });
    return count > 0;
  }

  /**
   * Update expired share deals
   */
  async markExpiredDeals(): Promise<number> {
    const result = await this.shareDealRepo.update(
      {
        status: 'active' as const,
        expiresAt: LessThan(new Date()),
      },
      {
        status: 'expired' as const,
      },
    );
    return result.affected || 0;
  }

  // ============================================
  // Conversion Operations
  // ============================================

  /**
   * Create a new conversion
   */
  async createConversion(
    data: Partial<ShareDealConversion>,
  ): Promise<ShareDealConversion> {
    const conversion = this.conversionRepo.create(data);
    return this.conversionRepo.save(conversion);
  }

  /**
   * Find conversion by order ID
   */
  async findConversionByOrderId(
    orderId: string,
    platform: string,
    itemId?: number,
  ): Promise<ShareDealConversion | null> {
    const where: any = { orderId, orderPlatform: platform };
    if (itemId) {
      where.orderItemId = itemId;
    }
    return this.conversionRepo.findOne({ where });
  }

  /**
   * Get single conversion by ID with ShareDeal relation
   */
  async getConversionWithShareDeal(
    conversionId: number,
  ): Promise<ShareDealConversion | null> {
    return this.conversionRepo.findOne({
      where: { id: conversionId },
      relations: ['shareDeal'],
    });
  }

  /**
   * Find conversions by share deal
   */
  async findConversionsByShareDealId(
    shareDealId: number,
  ): Promise<ShareDealConversion[]> {
    return this.conversionRepo.find({
      where: { shareDealId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find conversions by user (sharer)
   */
  async findConversionsByUserId(
    userId: number,
    status?: ConversionStatus,
    limit: number = 50,
    offset: number = 0,
  ): Promise<ShareDealConversion[]> {
    const query = this.conversionRepo
      .createQueryBuilder('c')
      .innerJoinAndSelect('c.shareDeal', 'sd')
      .where('sd.sharerUserId = :userId', { userId });

    if (status) {
      query.andWhere('c.status = :status', { status });
    }

    return query
      .orderBy('c.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getMany();
  }

  /**
   * Count conversions by user
   */
  async countConversionsByUserId(
    userId: number,
    status?: ConversionStatus,
  ): Promise<number> {
    const query = this.conversionRepo
      .createQueryBuilder('c')
      .innerJoin('c.shareDeal', 'sd')
      .where('sd.sharerUserId = :userId', { userId });

    if (status) {
      query.andWhere('c.status = :status', { status });
    }

    return query.getCount();
  }

  /**
   * Find conversions needing review (flagged)
   */
  async findFlaggedConversions(
    limit: number = 50,
    offset: number = 0,
  ): Promise<ShareDealConversion[]> {
    return this.conversionRepo.find({
      where: { status: 'flagged' as const },
      relations: ['shareDeal', 'shareDeal.sharer'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  /**
   * Update conversion status
   */
  async updateConversionStatus(
    id: number,
    status: ConversionStatus,
    reviewedBy?: number,
    reason?: string,
  ): Promise<void> {
    await this.conversionRepo.update(id, {
      status,
      reviewedBy,
      reviewedAt: new Date(),
      statusReason: reason,
    });
  }

  /**
   * Get user earnings summary
   */
  async getUserEarningsSummary(userId: number): Promise<{
    totalVnd: number;
    totalXu: number;
    thisMonthVnd: number;
    thisMonthXu: number;
    pendingVnd: number;
    pendingCount: number;
  }> {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Total approved
    const totalResult = await this.conversionRepo
      .createQueryBuilder('c')
      .innerJoin('c.shareDeal', 'sd')
      .select('SUM(c.sharer_bonus_vnd)', 'totalVnd')
      .addSelect('SUM(c.sharer_bonus_xu)', 'totalXu')
      .where('sd.sharer_user_id = :userId', { userId })
      .andWhere('c.status = :status', { status: 'approved' })
      .getRawOne();

    // This month approved
    const monthResult = await this.conversionRepo
      .createQueryBuilder('c')
      .innerJoin('c.shareDeal', 'sd')
      .select('SUM(c.sharer_bonus_vnd)', 'thisMonthVnd')
      .addSelect('SUM(c.sharer_bonus_xu)', 'thisMonthXu')
      .where('sd.sharer_user_id = :userId', { userId })
      .andWhere('c.status = :status', { status: 'approved' })
      .andWhere('c.created_at >= :firstOfMonth', { firstOfMonth })
      .getRawOne();

    // Pending
    const pendingResult = await this.conversionRepo
      .createQueryBuilder('c')
      .innerJoin('c.shareDeal', 'sd')
      .select('SUM(c.sharer_bonus_vnd)', 'pendingVnd')
      .addSelect('COUNT(*)', 'pendingCount')
      .where('sd.sharer_user_id = :userId', { userId })
      .andWhere('c.status IN (:...statuses)', {
        statuses: ['pending', 'flagged'],
      })
      .getRawOne();

    return {
      totalVnd: parseFloat(totalResult?.totalVnd || '0'),
      totalXu: parseInt(totalResult?.totalXu || '0', 10),
      thisMonthVnd: parseFloat(monthResult?.thisMonthVnd || '0'),
      thisMonthXu: parseInt(monthResult?.thisMonthXu || '0', 10),
      pendingVnd: parseFloat(pendingResult?.pendingVnd || '0'),
      pendingCount: parseInt(pendingResult?.pendingCount || '0', 10),
    };
  }

  // ============================================
  // Leaderboard Operations
  // ============================================

  /**
   * Get or create leaderboard entry
   */
  async getOrCreateLeaderboardEntry(
    userId: number,
    periodMonth: string,
  ): Promise<ShareDealLeaderboard> {
    let entry = await this.leaderboardRepo.findOne({
      where: { userId, periodMonth },
    });

    if (!entry) {
      entry = this.leaderboardRepo.create({
        userId,
        periodMonth,
      });
      entry = await this.leaderboardRepo.save(entry);
    }

    return entry;
  }

  /**
   * Update leaderboard stats
   */
  async updateLeaderboardStats(
    userId: number,
    periodMonth: string,
    stats: Partial<ShareDealLeaderboard>,
  ): Promise<void> {
    await this.leaderboardRepo.update({ userId, periodMonth }, stats);
  }

  /**
   * Get leaderboard for a month
   */
  async getLeaderboard(
    periodMonth: string,
    limit: number = 20,
  ): Promise<ShareDealLeaderboard[]> {
    return this.leaderboardRepo.find({
      where: { periodMonth },
      relations: ['user'],
      order: { totalBonusXu: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get user rank for a month
   */
  async getUserRank(
    userId: number,
    periodMonth: string,
  ): Promise<number | null> {
    const entry = await this.leaderboardRepo.findOne({
      where: { userId, periodMonth },
    });
    return entry?.rankPosition || null;
  }

  /**
   * Recalculate rankings for a month
   */
  async recalculateRankings(periodMonth: string): Promise<void> {
    // Get all entries sorted by bonus
    const entries = await this.leaderboardRepo.find({
      where: { periodMonth },
      order: { totalBonusXu: 'DESC' },
    });

    // Update ranks
    for (let i = 0; i < entries.length; i++) {
      await this.leaderboardRepo.update(entries[i].id, {
        rankPosition: i + 1,
      });
    }
  }

  // ============================================
  // Statistics
  // ============================================

  /**
   * Get user stats summary
   */
  async getUserStats(userId: number): Promise<{
    totalShares: number;
    totalClicks: number;
    totalConversions: number;
    totalBonusVnd: number;
    totalBonusXu: number;
    activeLinks: number;
  }> {
    const result = await this.shareDealRepo
      .createQueryBuilder('sd')
      .select('COUNT(*)', 'totalShares')
      .addSelect('SUM(sd.click_count)', 'totalClicks')
      .addSelect('SUM(sd.conversion_count)', 'totalConversions')
      .addSelect('SUM(sd.total_bonus_vnd)', 'totalBonusVnd')
      .addSelect('SUM(sd.total_bonus_xu)', 'totalBonusXu')
      .where('sd.sharer_user_id = :userId', { userId })
      .getRawOne();

    const activeLinks = await this.shareDealRepo.count({
      where: {
        sharerUserId: userId,
        status: 'active',
        expiresAt: MoreThanOrEqual(new Date()),
      },
    });

    return {
      totalShares: parseInt(result?.totalShares || '0', 10),
      totalClicks: parseInt(result?.totalClicks || '0', 10),
      totalConversions: parseInt(result?.totalConversions || '0', 10),
      totalBonusVnd: parseFloat(result?.totalBonusVnd || '0'),
      totalBonusXu: parseInt(result?.totalBonusXu || '0', 10),
      activeLinks,
    };
  }

  // ============================================
  // Leaderboard Rewards Distribution
  // ============================================

  /**
   * Get reward distribution status for a month
   */
  async getRewardDistributionStatus(periodMonth: string): Promise<{
    distributed: boolean;
    distributedAt?: Date;
  } | null> {
    // Check if any entry has reward_xu > 0 (indicating already distributed)
    const distributedEntry = await this.leaderboardRepo.findOne({
      where: {
        periodMonth,
        rewardXu: MoreThan(0),
      },
    });

    if (distributedEntry) {
      return {
        distributed: true,
        distributedAt: distributedEntry.updatedAt,
      };
    }

    return { distributed: false };
  }

  /**
   * Update leaderboard entry with reward info
   */
  async updateLeaderboardReward(id: number, rewardXu: number): Promise<void> {
    await this.leaderboardRepo.update(id, {
      rewardXu,
      rewardDistributedAt: new Date(),
    });
  }

  /**
   * Mark rewards as distributed for a month (update all entries)
   */
  async markRewardDistributed(periodMonth: string): Promise<void> {
    // This is handled by individual updateLeaderboardReward calls
    // Could add a separate tracking table if needed
  }
}
