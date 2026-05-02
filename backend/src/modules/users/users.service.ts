import {
  Inject,
  Injectable,
  NotFoundException,
  Logger,
  forwardRef,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { UsersRepository } from './users.repository';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthService } from '@modules/auth/auth.service';
import {
  RankConfigService,
  RankConfigInterface,
} from '@modules/platform-config/rank-config.service';
import {
  UserRankCode,
  RANK_CONFIGS,
  getRankByOrders,
  getNextRank,
  calculateWeightedCashbackPercent,
  RankConfig,
} from '@common/constants/user-ranks.constant';

/**
 * Users Service
 * Business logic for user management
 */
@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly rankConfigService: RankConfigService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) {}

  /**
   * Create a new user
   */
  async create(userData: {
    email: string;
    passwordHash: string | null;
    fullName: string;
    phone?: string | null;
    googleId?: string;
    facebookId?: string;
    referralCode: string;
    referredBy: number | null;
    isVerified?: boolean;
  }): Promise<User> {
    return this.usersRepository.create(userData);
  }

  /**
   * Find user by ID
   */
  async findById(userId: number): Promise<User | null> {
    this.logger.log(`UsersService.findById called with userId: ${userId}`);
    const user = await this.usersRepository.findById(userId);
    this.logger.log(
      `UsersService.findById result: ${user ? `found userId=${user.userId}` : 'null'}`,
    );
    return user;
  }

  /**
   * Find user by ID (throws if not found)
   */
  async findByIdOrFail(userId: number): Promise<User> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }
    return user;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  /**
   * Find user by Google ID
   */
  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.usersRepository.findByGoogleId(googleId);
  }

  /**
   * Find user by Facebook ID
   */
  async findByFacebookId(facebookId: string): Promise<User | null> {
    return this.usersRepository.findByFacebookId(facebookId);
  }

  /**
   * Find user by referral code
   */
  async findByReferralCode(referralCode: string): Promise<User | null> {
    return this.usersRepository.findByReferralCode(referralCode);
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: number,
    updateData: UpdateUserDto,
  ): Promise<User> {
    const user = await this.findByIdOrFail(userId);

    const updated = await this.usersRepository.update(userId, updateData);
    if (!updated) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    return updated;
  }

  /**
   * Update user (generic update for internal use)
   */
  async update(
    userId: number,
    updateData: Partial<User>,
  ): Promise<User | null> {
    return this.usersRepository.update(userId, updateData);
  }

  /**
   * Get user balance
   */
  async getBalance(userId: number): Promise<number> {
    const user = await this.findByIdOrFail(userId);
    return user.balance;
  }

  /**
   * Update user balance (add or subtract)
   */
  async updateBalance(userId: number, amount: number): Promise<void> {
    await this.findByIdOrFail(userId);
    await this.usersRepository.updateBalance(userId, amount);
  }

  /**
   * Get user's referrals
   */
  async getReferrals(userId: number): Promise<User[]> {
    await this.findByIdOrFail(userId);
    return this.usersRepository.findReferrals(userId);
  }

  /**
   * Verify user email
   */
  async verifyEmail(userId: number): Promise<User> {
    const user = await this.findByIdOrFail(userId);

    const updated = await this.usersRepository.update(userId, {
      isVerified: true,
    });

    return updated!;
  }

  /**
   * Update user's referral code
   */
  async updateReferralCode(
    userId: number,
    referralCode: string,
  ): Promise<User> {
    await this.findByIdOrFail(userId);
    const updated = await this.usersRepository.update(userId, { referralCode });
    return updated!;
  }

  /**
   * Get all users with pagination (for admin)
   */
  async findAll(
    page: number,
    limit: number,
  ): Promise<{ users: User[]; total: number }> {
    return this.usersRepository.findAll(page, limit);
  }

  // ========== RANK SYSTEM ==========

  /**
   * Get user rank info (uses database config)
   */
  async getUserRankInfo(userId: number): Promise<{
    currentRank: RankConfigInterface;
    nextRank: RankConfigInterface | null;
    totalOrders: number;
    ordersToNextRank: number;
    progress: number;
  }> {
    const user = await this.findByIdOrFail(userId);
    const totalOrders = user.totalOrders || 0;

    // Use database-driven rank config instead of static constants
    const currentRank =
      (await this.rankConfigService.getRankByCode(user.rankCode)) ||
      (await this.rankConfigService.getRankByOrders(totalOrders));
    const nextRank = await this.rankConfigService.getNextRank(currentRank.code);

    let ordersToNextRank = 0;
    let progress = 100;

    if (nextRank) {
      ordersToNextRank = Math.max(0, nextRank.minOrders - totalOrders);
      const orderRange = nextRank.minOrders - currentRank.minOrders;
      const ordersInRange = totalOrders - currentRank.minOrders;
      progress = Math.min(100, Math.round((ordersInRange / orderRange) * 100));
    }

    return {
      currentRank,
      nextRank,
      totalOrders,
      ordersToNextRank,
      progress,
    };
  }

  /**
   * Calculate cashback percentage for user based on rank (uses database config)
   */
  async calculateUserCashbackPercent(userId: number): Promise<number> {
    const user = await this.findByIdOrFail(userId);
    const rankConfig =
      (await this.rankConfigService.getRankByCode(user.rankCode)) ||
      (await this.rankConfigService.getRankByOrders(user.totalOrders || 0));

    return this.rankConfigService.calculateWeightedCashback(rankConfig);
  }

  /**
   * Update user rank based on order count (uses database config)
   */
  async updateUserRank(
    userId: number,
    confirmedOrdersCount: number,
  ): Promise<User> {
    const user = await this.findByIdOrFail(userId);
    const newRank =
      await this.rankConfigService.getRankByOrders(confirmedOrdersCount);

    if (user.rankCode !== newRank.code) {
      await this.usersRepository.update(userId, {
        rankCode: newRank.code,
        totalOrders: confirmedOrdersCount,
        rankUpdatedAt: new Date(),
      });
    } else {
      await this.usersRepository.update(userId, {
        totalOrders: confirmedOrdersCount,
      });
    }

    return this.findByIdOrFail(userId);
  }

  /**
   * Get all rank configs from database
   */
  async getAllRanks(): Promise<RankConfigInterface[]> {
    const ranks = await this.rankConfigService.findActive();
    return ranks
      .map((r) => ({
        code: r.code,
        name: r.name,
        nameVi: r.nameVi,
        minOrders: r.minOrders,
        cashbackMinPercent: Number(r.cashbackMinPercent),
        cashbackMaxPercent: Number(r.cashbackMaxPercent),
        cashbackWeightLow: Number(r.cashbackWeightLow),
        cashbackWeightHigh: Number(r.cashbackWeightHigh),
        weightFactor: Number(r.weightFactor),
        badgeColor: r.badgeColor,
        badgeIcon: r.badgeIcon,
        colorHex: r.colorHex,
        avgCashback: Number(r.avgCashback),
        companyRetention: Number(r.companyRetention),
        cashbackBonus: Number(r.cashbackBonus),
        dailyWithdrawalLimit: Number(r.dailyWithdrawalLimit || 0),
        monthlyWithdrawalLimit: Number(r.monthlyWithdrawalLimit || 0),
        maxWithdrawalPerRequest: Number(r.maxWithdrawalPerRequest || 0),
      }))
      .sort((a, b) => a.minOrders - b.minOrders);
  }

  // ===== API TOKEN METHODS =====

  /**
   * Get user's API token status
   */
  async getApiToken(userId: number): Promise<{
    hasToken: boolean;
    token: string | null;
    maskedToken: string | null;
  }> {
    const user = await this.findByIdOrFail(userId);
    const hasToken = !!user.apiToken;
    const maskedToken = user.apiToken
      ? user.apiToken.substring(0, 8) +
        '••••••••••••••••••••••••' +
        user.apiToken.substring(56)
      : null;
    // Don't return the full token in GET request (only show when just generated)
    return { hasToken, token: null, maskedToken };
  }

  /**
   * Generate new API token for user
   */
  async generateApiToken(userId: number): Promise<string> {
    const token = randomBytes(32).toString('hex');
    await this.usersRepository.update(userId, { apiToken: token });
    this.logger.log(`Generated new API token for user ${userId}`);
    return token;
  }

  /**
   * Revoke user's API token
   */
  async revokeApiToken(userId: number): Promise<void> {
    await this.usersRepository.update(userId, { apiToken: null });
    this.logger.log(`Revoked API token for user ${userId}`);
  }

  /**
   * Find user by API token
   */
  async findByApiToken(token: string): Promise<User | null> {
    return this.usersRepository.findByApiToken(token);
  }

  async requestAccountDeletion(userId: number): Promise<{
    status: 'scheduled';
    scheduledDeletionAt: string;
  }> {
    const scheduledDeletionAt = new Date();
    scheduledDeletionAt.setDate(scheduledDeletionAt.getDate() + 30);

    await this.findByIdOrFail(userId);
    await this.usersRepository.update(userId, {
      accountStatus: 'deletion_scheduled',
      deletionRequestedAt: new Date(),
      scheduledDeletionAt,
      apiToken: null,
      isVerified: false,
    });
    await this.authService.revokeAllUserTokens(userId);

    this.logger.log(
      `Account deletion scheduled for user ${userId} at ${scheduledDeletionAt.toISOString()}`,
    );

    return {
      status: 'scheduled',
      scheduledDeletionAt: scheduledDeletionAt.toISOString(),
    };
  }

  async cancelScheduledDeletion(userId: number): Promise<User> {
    await this.findByIdOrFail(userId);
    const user = await this.usersRepository.update(userId, {
      accountStatus: 'active',
      deletionRequestedAt: null,
      scheduledDeletionAt: null,
      isVerified: true,
    });
    return user!;
  }

  /**
   * Get leaderboard — top users by cashback earned
   */
  async getLeaderboard(limit = 10) {
    return this.usersRepository.getLeaderboard(limit);
  }
}
