import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ReferralTier,
  UserReferralTier,
} from './entities/referral-tier.entity';
import {
  CreateReferralTierDto,
  UpdateReferralTierDto,
} from './dto/referral-tier.dto';

@Injectable()
export class ReferralTierService {
  private readonly logger = new Logger(ReferralTierService.name);

  constructor(
    @InjectRepository(ReferralTier)
    private readonly tierRepo: Repository<ReferralTier>,
    @InjectRepository(UserReferralTier)
    private readonly userTierRepo: Repository<UserReferralTier>,
  ) {}

  // ══════════════════════════════════════════════════════════
  // TIER CRUD (Admin)
  // ══════════════════════════════════════════════════════════

  async createTier(dto: CreateReferralTierDto): Promise<ReferralTier> {
    const tier = this.tierRepo.create({
      name: dto.name,
      description: dto.description || null,
      minReferrals: dto.minReferrals,
      minTotalEarnings: dto.minTotalEarnings || 0,
      commissionRate: dto.commissionRate,
      bonusXu: dto.bonusXu || 0,
      validityDays: dto.validityDays || 30,
      icon: dto.icon || null,
      color: dto.color || null,
      sortOrder: dto.sortOrder || 0,
      isActive: dto.isActive ?? true,
    });
    return this.tierRepo.save(tier);
  }

  async updateTier(
    id: number,
    dto: UpdateReferralTierDto,
  ): Promise<ReferralTier> {
    const tier = await this.tierRepo.findOne({ where: { id } });
    if (!tier) {
      throw new NotFoundException('Tier không tồn tại');
    }

    const updateData: Partial<ReferralTier> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined)
      updateData.description = dto.description || null;
    if (dto.minReferrals !== undefined)
      updateData.minReferrals = dto.minReferrals;
    if (dto.minTotalEarnings !== undefined)
      updateData.minTotalEarnings = dto.minTotalEarnings;
    if (dto.commissionRate !== undefined)
      updateData.commissionRate = dto.commissionRate;
    if (dto.bonusXu !== undefined) updateData.bonusXu = dto.bonusXu;
    if (dto.validityDays !== undefined)
      updateData.validityDays = dto.validityDays;
    if (dto.icon !== undefined) updateData.icon = dto.icon || null;
    if (dto.color !== undefined) updateData.color = dto.color || null;
    if (dto.sortOrder !== undefined) updateData.sortOrder = dto.sortOrder;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    await this.tierRepo.update(id, updateData);
    return this.tierRepo.findOne({ where: { id } }) as Promise<ReferralTier>;
  }

  async deleteTier(id: number): Promise<void> {
    const result = await this.tierRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Tier không tồn tại');
    }
  }

  async getAllTiers(): Promise<ReferralTier[]> {
    return this.tierRepo.find({
      order: { sortOrder: 'ASC' },
    });
  }

  async getActiveTiers(): Promise<ReferralTier[]> {
    return this.tierRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  // ══════════════════════════════════════════════════════════
  // USER TIER RESOLUTION
  // ══════════════════════════════════════════════════════════

  /**
   * Get the commission rate for a user based on their tier
   * Falls back to default 5% if no tier system configured
   */
  async getUserCommissionRate(userId: number): Promise<{
    rate: number;
    validityDays: number;
    tierName: string;
  }> {
    // Check if user has a current tier
    const userTier = await this.userTierRepo.findOne({
      where: { userId, isCurrent: true },
      relations: ['tier'],
    });

    if (userTier && userTier.tier && userTier.tier.isActive) {
      return {
        rate: Number(userTier.tier.commissionRate),
        validityDays: userTier.tier.validityDays,
        tierName: userTier.tier.name,
      };
    }

    // Fall back to lowest active tier (default tier)
    const defaultTier = await this.tierRepo.findOne({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });

    if (defaultTier) {
      return {
        rate: Number(defaultTier.commissionRate),
        validityDays: defaultTier.validityDays,
        tierName: defaultTier.name,
      };
    }

    // Absolute fallback
    return { rate: 5, validityDays: 30, tierName: 'Mặc định' };
  }

  /**
   * Evaluate and upgrade user's tier based on referral count & earnings
   */
  async evaluateUserTier(
    userId: number,
    referralCount: number,
    totalEarnings: number,
  ): Promise<UserReferralTier | null> {
    const tiers = await this.getActiveTiers();
    if (tiers.length === 0) return null;

    // Find the highest tier user qualifies for
    let qualifiedTier: ReferralTier | null = null;
    for (const tier of tiers) {
      if (
        referralCount >= tier.minReferrals &&
        totalEarnings >= Number(tier.minTotalEarnings)
      ) {
        qualifiedTier = tier;
      }
    }

    if (!qualifiedTier) return null;

    // Check current tier
    const currentUserTier = await this.userTierRepo.findOne({
      where: { userId, isCurrent: true },
    });

    // If user already has this tier or a higher one, no change
    if (currentUserTier && currentUserTier.tierId === qualifiedTier.id) {
      await this.userTierRepo.update(currentUserTier.id, {
        referralCount,
        totalEarnings,
      });
      return this.userTierRepo.findOne({
        where: { id: currentUserTier.id },
        relations: ['tier'],
      }) as Promise<UserReferralTier>;
    }

    // Check if this is actually an upgrade (higher sort_order)
    if (currentUserTier) {
      const currentTier = tiers.find((t) => t.id === currentUserTier.tierId);
      if (currentTier && currentTier.sortOrder >= qualifiedTier.sortOrder) {
        await this.userTierRepo.update(currentUserTier.id, {
          referralCount,
          totalEarnings,
        });
        return this.userTierRepo.findOne({
          where: { id: currentUserTier.id },
          relations: ['tier'],
        }) as Promise<UserReferralTier>;
      }

      // Demote current tier
      await this.userTierRepo.update(currentUserTier.id, { isCurrent: false });
    }

    // Assign new tier
    const existing = await this.userTierRepo.findOne({
      where: { userId, tierId: qualifiedTier.id },
    });

    if (existing) {
      // Re-activate existing tier record
      await this.userTierRepo.update(existing.id, {
        isCurrent: true,
        referralCount,
        totalEarnings,
        achievedAt: new Date(),
      });
      return this.userTierRepo.findOne({
        where: { id: existing.id },
        relations: ['tier'],
      }) as Promise<UserReferralTier>;
    }

    // Create new user tier record
    const userTier = this.userTierRepo.create({
      userId,
      tierId: qualifiedTier.id,
      referralCount,
      totalEarnings,
      isCurrent: true,
    });

    const saved = await this.userTierRepo.save(userTier);
    this.logger.log(
      `User ${userId} achieved tier: ${qualifiedTier.name} (referrals=${referralCount}, earnings=${totalEarnings})`,
    );

    return saved;
  }

  /**
   * Get user's current tier info
   */
  async getUserTier(userId: number): Promise<{
    currentTier: ReferralTier | null;
    nextTier: ReferralTier | null;
    referralCount: number;
    totalEarnings: number;
    progress: number; // 0-100% to next tier
  }> {
    const userTier = await this.userTierRepo.findOne({
      where: { userId, isCurrent: true },
      relations: ['tier'],
    });

    const allTiers = await this.getActiveTiers();

    const currentTier = userTier?.tier || null;
    const currentSortOrder = currentTier?.sortOrder ?? -1;

    // Find next tier
    const nextTier =
      allTiers.find((t) => t.sortOrder > currentSortOrder) || null;

    const referralCount = userTier?.referralCount || 0;
    const totalEarnings = Number(userTier?.totalEarnings || 0);

    // Calculate progress to next tier
    let progress = 100;
    if (nextTier) {
      const referralProgress =
        nextTier.minReferrals > 0
          ? Math.min(100, (referralCount / nextTier.minReferrals) * 100)
          : 100;
      const earningsProgress =
        Number(nextTier.minTotalEarnings) > 0
          ? Math.min(
              100,
              (totalEarnings / Number(nextTier.minTotalEarnings)) * 100,
            )
          : 100;
      progress = Math.floor(Math.min(referralProgress, earningsProgress));
    }

    return {
      currentTier,
      nextTier,
      referralCount,
      totalEarnings,
      progress,
    };
  }

  /**
   * Get tier history for a user
   */
  async getUserTierHistory(userId: number): Promise<UserReferralTier[]> {
    return this.userTierRepo.find({
      where: { userId },
      relations: ['tier'],
      order: { achievedAt: 'DESC' },
    });
  }
}
