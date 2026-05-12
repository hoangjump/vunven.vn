import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { CoinsRepository } from './coins.repository';
import { CoinConfig, CoinTransaction, CoinTransactionType } from './entities';
import {
  WithdrawCoinsDto,
  AddCoinsDto,
  DeductCoinsDto,
  ConvertCashbackDto,
  UpdateCoinConfigDto,
  CoinTransactionQueryDto,
} from './dto/coins.dto';
import { RankConfigService } from '../platform-config/rank-config.service';
import { EntityManager } from 'typeorm';
import { BrandContextService } from '@common/brand';

/**
 * Coins Service
 * Business logic for coin (hạt gạo) system
 */
@Injectable()
export class CoinsService {
  private readonly logger = new Logger(CoinsService.name);
  private configCache: CoinConfig | null = null;
  private configCacheTime: number = 0;
  private readonly CACHE_TTL = 60000; // 1 minute

  constructor(
    private readonly coinsRepository: CoinsRepository,
    @Inject(forwardRef(() => RankConfigService))
    private readonly rankConfigService: RankConfigService,
    private readonly brandContext: BrandContextService,
  ) {}

  /**
   * Get current coin config (with caching)
   */
  async getConfig(): Promise<CoinConfig> {
    const now = Date.now();
    if (this.configCache && now - this.configCacheTime < this.CACHE_TTL) {
      return this.configCache;
    }

    const config = await this.coinsRepository.getConfig();
    if (!config) {
      throw new NotFoundException('Coin config not found');
    }

    this.configCache = config;
    this.configCacheTime = now;
    return config;
  }

  /**
   * Update coin config (admin only)
   * NOTE: platformCommissionPercent and userCommissionPercent are deprecated
   * Use rank-based cashback system instead (see RankConfigService)
   */
  async updateConfig(dto: UpdateCoinConfigDto): Promise<CoinConfig> {
    const config = await this.getConfig();

    const updated = await this.coinsRepository.updateConfig(config.id, {
      ...dto,
      updatedAt: new Date(),
    });

    // Clear cache
    this.configCache = null;

    this.logger.log(`Coin config updated: ${JSON.stringify(dto)}`);
    return updated;
  }

  /**
   * Get user's coin balance
   */
  async getBalance(userId: number): Promise<number> {
    return this.coinsRepository.getUserBalance(userId);
  }

  async getAvailableBalance(userId: number): Promise<{
    totalBalance: number;
    reservedInJars: number;
    availableBalance: number;
  }> {
    return this.coinsRepository.getAvailableBalance(userId);
  }

  /**
   * Get user's coin balance with config info
   */
  async getBalanceWithInfo(userId: number): Promise<{
    coinBalance: number;
    pendingCoins: number;
    totalEarned: number;
    vndEquivalent: number;
    config: {
      cashbackRate: number;
      withdrawRate: number;
      voucherRate: number;
      minWithdrawCoins: number;
    };
  }> {
    const [balance, config, pendingCoins, totalEarned] = await Promise.all([
      this.getBalance(userId),
      this.getConfig(),
      this.coinsRepository.getPendingCoins(userId),
      this.coinsRepository.getTotalEarnedCoins(userId),
    ]);

    return {
      coinBalance: balance,
      pendingCoins,
      totalEarned,
      vndEquivalent: Math.floor(balance * config.withdrawRate),
      config: {
        cashbackRate: Number(config.cashbackRate),
        withdrawRate: Number(config.withdrawRate),
        voucherRate: Number(config.voucherRate),
        minWithdrawCoins: Number(config.minWithdrawCoins),
      },
    };
  }

  /**
   * Convert cashback VND to coins
   * Called when a cashback transaction is confirmed
   * IMPORTANT: dto.vndAmount should already be user's share (rank % applied during order creation)
   * This method just converts VND → hạt gạo (no rank % calculation)
   */
  async convertCashbackToCoins(
    userId: number,
    dto: ConvertCashbackDto,
  ): Promise<{ coins: number; transaction: CoinTransaction }> {
    const config = await this.getConfig();

    // Check if already converted
    const existing = await this.coinsRepository.getTransactionByReference(
      'cashback',
      dto.transactionId,
    );
    if (existing) {
      throw new BadRequestException('Cashback already converted to coins');
    }

    // dto.vndAmount is already the user's share (rank % was applied when calculating cashbackAmount)
    // Just convert VND → hạt gạo using cashbackRate (giống Shopee/AccessTrade processCoinCredits)
    const coins = Math.floor(dto.vndAmount / Number(config.cashbackRate));

    if (coins <= 0) {
      throw new BadRequestException('Amount too small to convert to coins');
    }

    const result = await this.coinsRepository.addCoins(
      userId,
      coins,
      CoinTransactionType.CASHBACK,
      {
        rateApplied: Number(config.cashbackRate),
        vndEquivalent: dto.vndAmount,
        referenceType: 'cashback',
        referenceId: dto.transactionId,
        description:
          dto.description ||
          `Hạt gạo thưởng ${dto.vndAmount.toLocaleString()}đ → ${coins} hạt gạo`,
      },
    );

    this.logger.log(
      `Converted cashback: userId=${userId}, vnd=${dto.vndAmount}đ → ${coins} hạt gạo (rate: ${config.cashbackRate})`,
    );

    return { coins, transaction: result.transaction };
  }

  /**
   * Calculate coins from VND (for display purposes)
   * Uses rank-based cashback % if userId provided, otherwise shows range
   */
  async calculateCoinsFromVnd(
    vndAmount: number,
    userId?: number,
  ): Promise<{
    totalCommission: number;
    cashbackRatePercent: number;
    userShare: number;
    coins: number;
    rankCode?: string;
  }> {
    const config = await this.getConfig();

    let cashbackRatePercent: number;
    let rankCode: string | undefined;

    if (userId) {
      // Có userId → tính theo rank thực của user
      const userCompletedOrders =
        await this.coinsRepository.getUserCompletedOrderCount(userId);
      const rankConfig =
        await this.rankConfigService.getRankByOrders(userCompletedOrders);
      cashbackRatePercent =
        this.rankConfigService.calculateWeightedCashback(rankConfig);
      rankCode = rankConfig.code;
    } else {
      // Không có userId → dùng trung bình (25%)
      cashbackRatePercent = 25;
    }

    const userShare = vndAmount * (cashbackRatePercent / 100);
    const coins = Math.floor(userShare / Number(config.cashbackRate));

    return {
      totalCommission: vndAmount,
      cashbackRatePercent,
      userShare,
      coins,
      rankCode,
    };
  }

  /**
   * Withdraw coins to money
   * Deducts hạt gạo AND creates withdrawal_request record for admin tracking
   */
  async withdrawCoins(
    userId: number,
    dto: WithdrawCoinsDto,
  ): Promise<{
    coinsDeducted: number;
    vndAmount: number;
    withdrawalId: number | null;
    transaction: CoinTransaction;
  }> {
    const config = await this.getConfig();
    const balance = await this.getBalance(userId);

    // Validate minimum
    if (dto.coins < config.minWithdrawCoins) {
      throw new BadRequestException(
        `Minimum withdrawal is ${config.minWithdrawCoins} coins (${(config.minWithdrawCoins * Number(config.withdrawRate)).toLocaleString()}đ)`,
      );
    }

    // Validate balance
    if (dto.coins > balance) {
      throw new BadRequestException(
        `Insufficient balance. You have ${balance} coins, requested ${dto.coins}`,
      );
    }

    // Calculate VND amount
    const vndAmount = dto.coins * Number(config.withdrawRate);

    // Get account details for the withdrawal record
    const accountDetails = await this.buildWithdrawalAccountDetails(
      userId,
      dto,
    );

    // Deduct coins
    const result = await this.createWithdrawalTransaction(userId, {
      coins: dto.coins,
      method: dto.method,
      bankAccountId: dto.bankAccountId,
      momoPhone: dto.momoPhone,
      momoName: dto.momoName,
      vndAmount,
    });

    // Create withdrawal_request record for admin tracking & user history
    const methodMap: Record<string, string> = {
      bank: 'bank_transfer',
      momo: 'ewallet',
      zalopay: 'ewallet',
    };
    const dbMethod = methodMap[dto.method] || 'bank_transfer';

    let withdrawalId: number | null = null;
    try {
      const insertResult = await this.coinsRepository['dataSource'].query(
        `INSERT INTO withdrawal_requests (user_id, amount, method, account_details, status, brand, source_app)
         VALUES ($1, $2, $3, $4, 'pending', $5, $6)
         RETURNING withdrawal_id`,
        [
          userId,
          vndAmount,
          dbMethod,
          JSON.stringify(accountDetails),
          this.brandContext.brandId,
          this.brandContext.sourceApp,
        ],
      );
      withdrawalId = insertResult?.[0]?.withdrawal_id ?? null;
    } catch (err) {
      this.logger.error(`Failed to create withdrawal_request: ${err.message}`);
      // Don't fail the whole operation — coins already deducted
    }

    this.logger.debug(
      `Withdrawal: userId=${userId}, coins=${dto.coins}, vnd=${vndAmount}, withdrawalId=${withdrawalId}`,
    );

    return {
      coinsDeducted: dto.coins,
      vndAmount,
      withdrawalId,
      transaction: result.transaction,
    };
  }

  /**
   * Add coins to user (bonus/referral/admin)
   */
  async addCoins(
    userId: number,
    dto: AddCoinsDto,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    const config = await this.getConfig();
    const vndEquivalent = dto.coins * Number(config.cashbackRate);

    const result = await this.coinsRepository.addCoins(
      userId,
      dto.coins,
      dto.type as CoinTransactionType,
      {
        rateApplied: Number(config.cashbackRate),
        vndEquivalent,
        referenceType: dto.referenceType,
        referenceId: dto.referenceId,
        description: dto.description || `+${dto.coins} hạt gạo (${dto.type})`,
      },
    );

    this.logger.debug(
      `Added coins: userId=${userId}, coins=${dto.coins}, type=${dto.type}`,
    );

    return result;
  }

  /**
   * Deduct coins (admin adjustment)
   */
  async deductCoins(
    userId: number,
    dto: DeductCoinsDto,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    const balance = await this.getBalance(userId);

    if (dto.coins > balance) {
      throw new BadRequestException(
        `Insufficient balance. User has ${balance} coins`,
      );
    }

    const result = await this.coinsRepository.deductCoins(
      userId,
      dto.coins,
      CoinTransactionType.ADJUSTMENT,
      {
        description: `Admin điều chỉnh: -${dto.coins} hạt gạo. Lý do: ${dto.reason}`,
      },
    );

    this.logger.debug(
      `Deducted coins: userId=${userId}, coins=${dto.coins}, reason=${dto.reason}`,
    );

    return result;
  }

  async createWithdrawalTransaction(
    userId: number,
    dto: Pick<
      WithdrawCoinsDto,
      'coins' | 'method' | 'bankAccountId' | 'momoPhone' | 'momoName'
    > & {
      vndAmount?: number;
      requestId?: string;
    },
    manager?: EntityManager,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    const config = await this.getConfig();
    const vndAmount = dto.vndAmount ?? dto.coins * Number(config.withdrawRate);

    const result = await this.coinsRepository.deductCoins(
      userId,
      dto.coins,
      CoinTransactionType.WITHDRAW,
      {
        rateApplied: Number(config.withdrawRate),
        vndEquivalent: vndAmount,
        referenceType: 'withdrawal',
        description: `Rút ${dto.coins} hạt gạo → ${vndAmount.toLocaleString()}đ (${dto.method})`,
        respectReserved: true,
        metadata: {
          method: dto.method,
          bankAccountId: dto.bankAccountId,
          momoPhone: dto.momoPhone,
          momoName: dto.momoName,
          requestId: dto.requestId || null,
        },
      },
      manager,
    );

    if (dto.requestId) {
      this.logger.debug(
        `[${dto.requestId}] withdrawal step=deduct_xu userId=${userId} coins=${dto.coins} vnd=${vndAmount} balanceAfter=${result.newBalance}`,
      );
    }

    return result;
  }

  private async buildWithdrawalAccountDetails(
    userId: number,
    dto: Pick<
      WithdrawCoinsDto,
      'method' | 'bankAccountId' | 'momoPhone' | 'momoName'
    >,
  ): Promise<Record<string, any>> {
    if (dto.method === 'bank' && dto.bankAccountId) {
      const bankRows = await this.coinsRepository['dataSource'].query(
        `SELECT bank_name, bank_short_name, account_number, account_holder_name 
         FROM bank_accounts WHERE bank_account_id = $1 AND user_id = $2`,
        [dto.bankAccountId, userId],
      );
      if (bankRows.length > 0) {
        const bank = bankRows[0];
        return {
          bankName: bank.bank_short_name || bank.bank_name,
          bankAccount: bank.account_number,
          accountHolder: bank.account_holder_name,
        };
      }
    }

    if (dto.method === 'momo') {
      return {
        bankName: 'MoMo',
        bankAccount: dto.momoPhone || '',
        accountHolder: dto.momoName || '',
        ewalletType: 'MoMo',
        ewalletNumber: dto.momoPhone || '',
      };
    }

    return {};
  }

  /**
   * Remove cashback conversion record (for revoke/undo)
   * Allows re-approve after revoke
   */
  async removeCashbackConversion(transactionId: string): Promise<void> {
    await this.coinsRepository.removeByReference('cashback', transactionId);
  }

  /**
   * Get user's transaction history
   */
  async getTransactions(
    userId: number,
    query: CoinTransactionQueryDto,
  ): Promise<{
    transactions: CoinTransaction[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { transactions, total } = await this.coinsRepository.getTransactions(
      userId,
      {
        type: query.type,
        page: query.page,
        limit: query.limit,
      },
    );

    return {
      transactions,
      total,
      page: query.page || 1,
      limit: query.limit || 20,
      totalPages: Math.ceil(total / (query.limit || 20)),
    };
  }

  /**
   * Get system stats (admin)
   */
  async getStats() {
    return this.coinsRepository.getStats();
  }

  /**
   * Add referral bonus coins
   */
  async addReferralBonus(referrerId: number, refereeId: number): Promise<void> {
    const config = await this.getConfig();

    // Bonus for referrer
    if (config.referralBonusCoins > 0) {
      await this.coinsRepository.addCoins(
        referrerId,
        Number(config.referralBonusCoins),
        CoinTransactionType.REFERRAL,
        {
          rateApplied: Number(config.cashbackRate),
          vndEquivalent:
            Number(config.referralBonusCoins) * Number(config.cashbackRate),
          referenceType: 'referral',
          referenceId: String(refereeId),
          description: `Thưởng giới thiệu bạn bè: +${config.referralBonusCoins} hạt gạo`,
        },
      );
    }

    // Bonus for referee
    if (config.refereeBonusCoins > 0) {
      await this.coinsRepository.addCoins(
        refereeId,
        Number(config.refereeBonusCoins),
        CoinTransactionType.REFEREE,
        {
          rateApplied: Number(config.cashbackRate),
          vndEquivalent:
            Number(config.refereeBonusCoins) * Number(config.cashbackRate),
          referenceType: 'referee',
          referenceId: String(referrerId),
          description: `Thưởng đăng ký qua giới thiệu: +${config.refereeBonusCoins} hạt gạo`,
        },
      );
    }

    this.logger.debug(
      `Referral bonus added: referrer=${referrerId} (+${config.referralBonusCoins}), referee=${refereeId} (+${config.refereeBonusCoins})`,
    );
  }

  /**
   * Deduct coins for reward redemption
   */
  async deductCoinsForRedemption(
    userId: number,
    coins: number,
    rewardInfo: {
      rewardId: number;
      rewardName: string;
      vndValue: number;
      voucherRate: number;
    },
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    const balance = await this.getAvailableBalance(userId);

    if (coins > balance.availableBalance) {
      throw new BadRequestException(
        `Insufficient available balance. User has ${balance.availableBalance} coins available`,
      );
    }

    const result = await this.coinsRepository.deductCoins(
      userId,
      coins,
      CoinTransactionType.REDEEM,
      {
        rateApplied: rewardInfo.voucherRate,
        vndEquivalent: coins * rewardInfo.voucherRate,
        referenceType: 'reward',
        referenceId: String(rewardInfo.rewardId),
        description: `Đổi ${coins} hạt gạo → ${rewardInfo.rewardName}`,
        respectReserved: true,
        metadata: {
          rewardId: rewardInfo.rewardId,
          rewardName: rewardInfo.rewardName,
          vndValue: rewardInfo.vndValue,
        },
      },
    );

    this.logger.log(
      `Redemption: userId=${userId}, coins=${coins}, reward=${rewardInfo.rewardName}`,
    );

    return result;
  }

  /**
   * Migrate user's old balance to coins
   */
  async migrateBalance(
    userId: number,
  ): Promise<{ oldBalance: number; newCoins: number }> {
    const config = await this.getConfig();
    return this.coinsRepository.migrateUserBalance(
      userId,
      Number(config.cashbackRate),
    );
  }
}
