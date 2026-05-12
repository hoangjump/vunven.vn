import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { RewardsRepository } from './rewards.repository';
import { CoinsService } from '../coins/coins.service';
import { Reward, RewardRedemption } from './entities';
import {
  CreateRewardDto,
  UpdateRewardDto,
  RedeemRewardDto,
  RewardQueryDto,
  RedemptionQueryDto,
} from './dto/rewards.dto';

/**
 * Rewards Service
 * Business logic for reward/voucher redemption system
 */
@Injectable()
export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);

  constructor(
    private readonly rewardsRepository: RewardsRepository,
    private readonly coinsService: CoinsService,
  ) {}

  /**
   * Get available rewards for user
   */
  async getAvailableRewards(query: RewardQueryDto): Promise<{
    rewards: Reward[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { rewards, total } = await this.rewardsRepository.findAvailable({
      type: query.type,
      page: query.page,
      limit: query.limit,
    });

    const limit = query.limit || 20;
    return {
      rewards,
      total,
      page: query.page || 1,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get all rewards (admin)
   */
  async getAllRewards(query: RewardQueryDto) {
    const { rewards, total } = await this.rewardsRepository.findAll({
      type: query.type,
      activeOnly: query.activeOnly,
      page: query.page,
      limit: query.limit,
    });

    const limit = query.limit || 20;
    return {
      rewards,
      total,
      page: query.page || 1,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get reward by ID
   */
  async getRewardById(id: number): Promise<Reward> {
    const reward = await this.rewardsRepository.findById(id);
    if (!reward) {
      throw new NotFoundException('Reward not found');
    }
    return reward;
  }

  /**
   * Create a new reward (admin)
   */
  async createReward(dto: CreateRewardDto): Promise<Reward> {
    const reward = await this.rewardsRepository.create(dto);
    this.logger.log(`Created reward: ${reward.id} - ${reward.name}`);
    return reward;
  }

  /**
   * Update reward (admin)
   */
  async updateReward(id: number, dto: UpdateRewardDto): Promise<Reward> {
    const existing = await this.getRewardById(id);
    const updated = await this.rewardsRepository.update(id, dto);
    this.logger.log(`Updated reward: ${id}`);
    return updated;
  }

  /**
   * Redeem a reward
   */
  async redeemReward(
    userId: number,
    dto: RedeemRewardDto,
  ): Promise<{
    redemption: RewardRedemption;
    coinSpent: number;
    reward: Reward;
  }> {
    // Get reward
    const reward = await this.getRewardById(dto.rewardId);

    // Validate availability
    if (!reward.isActive) {
      throw new BadRequestException('Reward is not active');
    }

    const now = new Date();
    if (reward.validFrom && reward.validFrom > now) {
      throw new BadRequestException('Reward is not yet available');
    }
    if (reward.validUntil && reward.validUntil < now) {
      throw new BadRequestException('Reward has expired');
    }

    // Check stock
    if (reward.stock === 0) {
      throw new BadRequestException('Reward is out of stock');
    }

    // Check user's available hạt gạo balance
    const balance = await this.coinsService.getAvailableBalance(userId);
    if (balance.availableBalance < reward.coinCost) {
      throw new BadRequestException(
        `Insufficient available balance. Required: ${reward.coinCost}, Available: ${balance.availableBalance}`,
      );
    }

    // Decrement stock (atomic)
    if (reward.stock > 0) {
      const decremented = await this.rewardsRepository.decrementStock(
        reward.id,
      );
      if (!decremented) {
        throw new BadRequestException('Reward is out of stock');
      }
    }

    // Get coin config for rate
    const coinConfig = await this.coinsService.getConfig();

    // Deduct coins for redemption
    const deductResult = await this.coinsService.deductCoinsForRedemption(
      userId,
      reward.coinCost,
      {
        rewardId: reward.id,
        rewardName: reward.name,
        vndValue: Number(reward.vndValue),
        voucherRate: Number(coinConfig.voucherRate),
      },
    );

    // Generate voucher code if applicable
    let voucherCode: string | undefined;
    if (reward.type.startsWith('voucher_') || reward.type === 'phone_card') {
      voucherCode = this.generateVoucherCode();
    }

    // Create redemption record
    const redemption = await this.rewardsRepository.createRedemption({
      userId,
      rewardId: reward.id,
      coinSpent: reward.coinCost,
      vndValue: Number(reward.vndValue),
      voucherCode,
      note: `Đổi ${reward.name}`,
    });

    // Auto-complete digital rewards
    if (reward.type.startsWith('voucher_') || reward.type === 'phone_card') {
      await this.rewardsRepository.updateRedemptionStatus(
        redemption.id,
        'delivered',
        voucherCode,
      );
      redemption.status = 'delivered';
      redemption.voucherCode = voucherCode;
    }

    this.logger.log(
      `Redemption: userId=${userId}, rewardId=${reward.id}, coins=${reward.coinCost}`,
    );

    return {
      redemption,
      coinSpent: reward.coinCost,
      reward,
    };
  }

  /**
   * Get user's redemption history
   */
  async getUserRedemptions(userId: number, query: RedemptionQueryDto) {
    const { redemptions, total } =
      await this.rewardsRepository.getUserRedemptions(userId, {
        status: query.status,
        page: query.page,
        limit: query.limit,
      });

    const limit = query.limit || 20;
    return {
      redemptions,
      total,
      page: query.page || 1,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get reward stats (admin)
   */
  async getStats() {
    return this.rewardsRepository.getStats();
  }

  /**
   * Generate unique voucher code
   */
  private generateVoucherCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'TV-'; // Vun Vén prefix
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}
