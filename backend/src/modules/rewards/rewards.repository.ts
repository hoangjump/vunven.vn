import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  LessThanOrEqual,
  MoreThanOrEqual,
  IsNull,
  Or,
} from 'typeorm';
import { Reward, RewardRedemption } from './entities';
import { CreateRewardDto, UpdateRewardDto } from './dto/rewards.dto';

@Injectable()
export class RewardsRepository {
  constructor(
    @InjectRepository(Reward)
    private readonly rewardRepo: Repository<Reward>,
    @InjectRepository(RewardRedemption)
    private readonly redemptionRepo: Repository<RewardRedemption>,
  ) {}

  /**
   * Create a new reward
   */
  async create(dto: CreateRewardDto): Promise<Reward> {
    const reward = this.rewardRepo.create({
      ...dto,
      stock: dto.stock ?? -1,
      isActive: dto.isActive ?? true,
    });
    return this.rewardRepo.save(reward);
  }

  /**
   * Update a reward
   */
  async update(id: number, dto: UpdateRewardDto): Promise<Reward> {
    await this.rewardRepo.update(id, dto);
    return this.rewardRepo.findOne({ where: { id } });
  }

  /**
   * Get reward by ID
   */
  async findById(id: number): Promise<Reward | null> {
    return this.rewardRepo.findOne({ where: { id } });
  }

  /**
   * Get available rewards (active, in stock, within date range)
   */
  async findAvailable(options?: {
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<{ rewards: Reward[]; total: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const now = new Date();

    const where: any = {
      isActive: true,
    };

    if (options?.type) {
      where.type = options.type;
    }

    // Build query for valid date range
    const queryBuilder = this.rewardRepo
      .createQueryBuilder('r')
      .where('r.is_active = :active', { active: true })
      .andWhere('(r.stock = -1 OR r.stock > 0)')
      .andWhere('(r.valid_from IS NULL OR r.valid_from <= :now)', { now })
      .andWhere('(r.valid_until IS NULL OR r.valid_until >= :now)', { now });

    if (options?.type) {
      queryBuilder.andWhere('r.type = :type', { type: options.type });
    }

    const [rewards, total] = await queryBuilder
      .orderBy('r.coin_cost', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { rewards, total };
  }

  /**
   * Get all rewards (admin)
   */
  async findAll(options?: {
    type?: string;
    activeOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ rewards: Reward[]; total: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    const where: any = {};

    if (options?.type) {
      where.type = options.type;
    }

    if (options?.activeOnly) {
      where.isActive = true;
    }

    const [rewards, total] = await this.rewardRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { rewards, total };
  }

  /**
   * Decrement stock (atomic)
   */
  async decrementStock(id: number): Promise<boolean> {
    const result = await this.rewardRepo
      .createQueryBuilder()
      .update(Reward)
      .set({
        stock: () => 'stock - 1',
        redeemedCount: () => 'redeemed_count + 1',
      })
      .where('id = :id', { id })
      .andWhere('(stock = -1 OR stock > 0)')
      .execute();

    return result.affected > 0;
  }

  /**
   * Create redemption record
   */
  async createRedemption(data: {
    userId: number;
    rewardId: number;
    coinSpent: number;
    vndValue: number;
    voucherCode?: string;
    note?: string;
  }): Promise<RewardRedemption> {
    const redemption = this.redemptionRepo.create({
      ...data,
      status: 'pending',
    });
    return this.redemptionRepo.save(redemption);
  }

  /**
   * Update redemption status
   */
  async updateRedemptionStatus(
    id: number,
    status: 'pending' | 'processing' | 'delivered' | 'cancelled' | 'expired',
    voucherCode?: string,
  ): Promise<RewardRedemption> {
    const update: any = { status, updatedAt: new Date() };
    if (voucherCode) {
      update.voucherCode = voucherCode;
    }
    if (status === 'delivered') {
      update.deliveredAt = new Date();
    }
    await this.redemptionRepo.update(id, update);
    return this.redemptionRepo.findOne({ where: { id } });
  }

  /**
   * Get user's redemptions
   */
  async getUserRedemptions(
    userId: number,
    options?: { status?: string; page?: number; limit?: number },
  ): Promise<{ redemptions: RewardRedemption[]; total: number }> {
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    const where: any = { userId };
    if (options?.status) {
      where.status = options.status;
    }

    const [redemptions, total] = await this.redemptionRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { redemptions, total };
  }

  /**
   * Get redemption by ID
   */
  async getRedemptionById(id: number): Promise<RewardRedemption | null> {
    return this.redemptionRepo.findOne({ where: { id } });
  }

  /**
   * Get reward stats
   */
  async getStats(): Promise<{
    totalRewards: number;
    activeRewards: number;
    totalRedemptions: number;
    totalCoinsSpent: number;
  }> {
    const totalRewards = await this.rewardRepo.count();
    const activeRewards = await this.rewardRepo.count({
      where: { isActive: true },
    });
    const totalRedemptions = await this.redemptionRepo.count({
      where: { status: 'delivered' },
    });

    const coinsResult = await this.redemptionRepo
      .createQueryBuilder('r')
      .select('SUM(r.coin_spent)', 'total')
      .where('r.status = :status', { status: 'delivered' })
      .getRawOne();

    return {
      totalRewards,
      activeRewards,
      totalRedemptions,
      totalCoinsSpent: Number(coinsResult?.total) || 0,
    };
  }
}
