import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { randomInt } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { ReferralEarning } from './entities/referral-earning.entity';
import { UsersService } from '@modules/users/users.service';
import { CoinsService } from '@modules/coins/coins.service';
import { CoinTransactionType } from '@modules/coins/entities/coin-transaction.entity';
import { ReferralTierService } from './referral-tier.service';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

/**
 * Referral Service
 * Business logic for referral system
 * User A invites User B → User A receives 10% of User B's cashback earnings (for 30 days)
 */
@Injectable()
export class ReferralService {
  private readonly logger = new Logger(ReferralService.name);
  // Referral commission rate (10% of referred user's cashback)
  private readonly REFERRAL_COMMISSION_RATE = 10;
  // Referral validity period: 30 days
  private readonly REFERRAL_VALIDITY_DAYS = 30;

  constructor(
    @InjectRepository(ReferralEarning)
    private readonly referralRepository: Repository<ReferralEarning>,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly coinsService: CoinsService,
    private readonly tierService: ReferralTierService,
  ) {}

  /**
   * Process referral commission when a referred user receives cashback
   * Called when cashback transaction is confirmed/approved
   * Commission is only paid within the referrer's tier validity window.
   *
   * @param referredUserId - User who was referred
   * @param transactionId - The cashback transaction ID
   * @param cashbackAmount - Amount of cashback the referred user received
   */
  async processReferralCommission(
    referredUserId: number,
    transactionId: number,
    cashbackAmount: number,
  ): Promise<ReferralEarning | null> {
    const user = await this.usersService.findById(referredUserId);
    if (!user || !user.referredBy) {
      return null;
    }

    // Check if referral is still within validity period (based on tier)
    const tierInfo = await this.tierService.getUserCommissionRate(
      user.referredBy,
    );
    const userCreatedAt = new Date(user.createdAt);
    const now = new Date();
    const daysSinceRegistration = Math.floor(
      (now.getTime() - userCreatedAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysSinceRegistration > tierInfo.validityDays) {
      // Referral period expired
      return null;
    }

    // Check if commission already paid for this transaction
    const existingCommission = await this.referralRepository.findOne({
      where: { transactionId },
    });
    if (existingCommission) {
      return existingCommission;
    }

    // Calculate commission using tier-based rate
    const commissionRate = tierInfo.rate;
    const bonusAmount =
      Math.round(((cashbackAmount * commissionRate) / 100) * 100) / 100;

    // Minimum commission threshold (1đ)
    if (bonusAmount < 1) {
      return null;
    }

    // Create referral earning record
    const earning = this.referralRepository.create({
      referrerId: user.referredBy,
      referredUserId,
      transactionId,
      sourceCashbackAmount: cashbackAmount,
      commissionRate,
      bonusAmount,
      status: 'pending',
    });

    return this.referralRepository.save(earning);
  }

  /**
   * @deprecated Use processReferralCommission instead
   * Legacy method for fixed bonus - keeping for backwards compatibility
   */
  async processReferralBonus(referredUserId: number): Promise<void> {
    // This method is deprecated
    // New system uses processReferralCommission
  }

  /**
   * Pay pending referral bonuses (convert to coins)
   */
  /**
   * Cron: Pay pending referral bonuses every hour
   */
  @Cron('0 * * * *')
  async handlePendingPayouts() {
    if (!shouldRunSchedulers()) {
      return;
    }

    const count = await this.payPendingBonuses();
    if (count > 0) {
      this.logger.log(`[Referral Cron] Paid ${count} pending bonuses`);
    }
  }

  async payPendingBonuses(): Promise<number> {
    const pendingBonuses = await this.referralRepository.find({
      where: { status: 'pending' },
    });

    let paidCount = 0;
    for (const bonus of pendingBonuses) {
      try {
        // Convert VND bonus to hạt gạo using the current cashbackRate.
        const config = await this.coinsService.getConfig();
        const coins = Math.floor(
          bonus.bonusAmount / Number(config.cashbackRate),
        );

        if (coins > 0) {
          await this.coinsService.addCoins(bonus.referrerId, {
            coins,
            type: CoinTransactionType.REFERRAL,
            description: `Hoa hồng giới thiệu từ user #${bonus.referredUserId}`,
            referenceType: 'referral_earning',
            referenceId: bonus.referralEarningId.toString(),
          });

          this.logger.log(
            `Paid referral bonus: userId=${bonus.referrerId}, vnd=${bonus.bonusAmount}, coins=${coins}`,
          );
        }

        await this.referralRepository.update(bonus.referralEarningId, {
          status: 'paid',
          paidAt: new Date(),
        });
        paidCount++;

        // Auto evaluate tier after payment
        try {
          const stats = await this.getUserReferralStats(bonus.referrerId);
          await this.tierService.evaluateUserTier(
            bonus.referrerId,
            stats.totalReferrals,
            stats.totalEarnings,
          );
        } catch {
          /* tier eval is optional */
        }
      } catch (error) {
        this.logger.error(
          `Failed to pay referral bonus ${bonus.referralEarningId}: ${error.message}`,
        );
      }
    }

    return paidCount;
  }

  /**
   * Get user's referral earnings
   */
  async getUserEarnings(
    userId: number,
  ): Promise<{ earnings: ReferralEarning[]; total: number }> {
    const earnings = await this.referralRepository.find({
      where: { referrerId: userId },
      relations: ['referredUser'],
      order: { earnedAt: 'DESC' },
    });

    const total = earnings.reduce((sum, e) => sum + Number(e.bonusAmount), 0);

    return { earnings, total };
  }

  /**
   * Get referral statistics
   */
  async getUserReferralStats(userId: number): Promise<{
    totalReferrals: number;
    totalEarnings: number;
    pendingEarnings: number;
    referralCode: string;
  }> {
    let user = await this.usersService.findById(userId);

    // Generate referral code if user doesn't have one
    if (user && !user.referralCode) {
      const newCode = await this.generateReferralCode();
      await this.usersService.updateReferralCode(userId, newCode);
      user = await this.usersService.findById(userId);
    }

    const referrals = await this.usersService.getReferrals(userId);

    const earnings = await this.referralRepository.find({
      where: { referrerId: userId },
    });

    const totalEarnings = earnings
      .filter((e) => e.status === 'paid')
      .reduce((sum, e) => sum + Number(e.bonusAmount), 0);

    const pendingEarnings = earnings
      .filter((e) => e.status === 'pending')
      .reduce((sum, e) => sum + Number(e.bonusAmount), 0);

    return {
      totalReferrals: referrals.length,
      totalEarnings,
      pendingEarnings,
      referralCode: user?.referralCode || '',
    };
  }

  /**
   * Evaluate and potentially upgrade user's referral tier
   */
  async evaluateAndUpgradeTier(userId: number): Promise<void> {
    const stats = await this.getUserReferralStats(userId);
    await this.tierService.evaluateUserTier(
      userId,
      stats.totalReferrals,
      stats.totalEarnings,
    );
  }

  /**
   * Generate unique referral code
   */
  private async generateReferralCode(): Promise<string> {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code: string;
    let exists = true;

    while (exists) {
      code = 'REF';
      for (let i = 0; i < 8; i++) {
        code += characters.charAt(randomInt(characters.length));
      }
      const existingUser = await this.usersService.findByReferralCode(code);
      exists = !!existingUser;
    }

    return code!;
  }
}
