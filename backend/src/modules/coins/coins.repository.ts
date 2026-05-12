import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { CoinConfig, CoinTransaction, CoinTransactionType } from './entities';
import { BrandContextService } from '@common/brand';

type CoinMutationOptions = {
  rateApplied?: number;
  vndEquivalent?: number;
  referenceType?: string;
  referenceId?: string;
  description?: string;
  metadata?: Record<string, any>;
  brand?: string;
  sourceApp?: string;
  respectReserved?: boolean;
};

/**
 * Coins Repository
 * Database operations for coin system
 */
@Injectable()
export class CoinsRepository {
  private readonly logger = new Logger(CoinsRepository.name);

  constructor(
    @InjectRepository(CoinConfig)
    private readonly configRepo: Repository<CoinConfig>,
    @InjectRepository(CoinTransaction)
    private readonly transactionRepo: Repository<CoinTransaction>,
    private readonly dataSource: DataSource,
    private readonly brandContext: BrandContextService,
  ) {}

  /**
   * Get active coin config
   */
  async getConfig(): Promise<CoinConfig | null> {
    return this.configRepo.findOne({
      where: { isActive: true },
      order: { id: 'DESC' },
    });
  }

  /**
   * Update coin config
   */
  async updateConfig(
    configId: number,
    data: Partial<CoinConfig>,
  ): Promise<CoinConfig> {
    await this.configRepo.update(configId, data);
    return this.configRepo.findOneOrFail({ where: { id: configId } });
  }

  /**
   * Add coins to user balance (atomic operation)
   */
  async addCoins(
    userId: number,
    amount: number,
    type: CoinTransactionType,
    options: CoinMutationOptions = {},
    manager?: EntityManager,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    if (manager) {
      return this.applyCoinChange(manager, userId, amount, type, options);
    }

    return this.dataSource.transaction((txManager) =>
      this.applyCoinChange(txManager, userId, amount, type, options),
    );
  }

  /**
   * Deduct coins from user balance (atomic operation)
   */
  async deductCoins(
    userId: number,
    amount: number,
    type: CoinTransactionType,
    options: CoinMutationOptions = {},
    manager?: EntityManager,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    // Deduct is just adding a negative amount
    return this.addCoins(userId, -Math.abs(amount), type, options, manager);
  }

  private async applyCoinChange(
    txManager: EntityManager,
    userId: number,
    amount: number,
    type: CoinTransactionType,
    options: CoinMutationOptions,
  ): Promise<{ newBalance: number; transaction: CoinTransaction }> {
    const brand = options.brand || this.brandContext.brandId;
    const sourceApp = options.sourceApp || this.brandContext.sourceApp;

    const result = await txManager.query(
      `SELECT coin_balance FROM users WHERE user_id = $1 FOR UPDATE`,
      [userId],
    );

    if (!result || result.length === 0) {
      throw new Error(`User not found: ${userId}`);
    }

    const currentBalance = Number(result[0].coin_balance) || 0;
    const newBalance = currentBalance + amount;

    if (newBalance < 0) {
      throw new Error(
        `Insufficient coin balance. Current: ${currentBalance}, Requested: ${Math.abs(amount)}`,
      );
    }

    if (amount < 0 && options.respectReserved) {
      const reservedRows = await txManager.query(
        `SELECT COALESCE(SUM(current_amount), 0) AS reserved
         FROM goal_jars
         WHERE user_id = $1 AND brand = $2 AND status IN ('active', 'completed')`,
        [userId, brand],
      );
      const reservedInJars = Number(reservedRows?.[0]?.reserved) || 0;
      const availableBalance = currentBalance - reservedInJars;
      if (availableBalance < Math.abs(amount)) {
        throw new Error(
          `Insufficient available coin balance. Current: ${availableBalance}, Requested: ${Math.abs(amount)}`,
        );
      }
    }

    await txManager.query(
      `UPDATE users SET coin_balance = $1 WHERE user_id = $2`,
      [newBalance, userId],
    );

    const transaction = this.transactionRepo.create({
      userId,
      brand,
      sourceApp,
      amount,
      balanceAfter: newBalance,
      type,
      rateApplied: options.rateApplied || null,
      vndEquivalent: options.vndEquivalent || null,
      referenceType: options.referenceType || null,
      referenceId: options.referenceId || null,
      description: options.description || null,
      metadata: options.metadata || {},
    });

    const savedTransaction = await txManager.save(CoinTransaction, transaction);

    this.logger.log(
      `Coins updated: userId=${userId}, amount=${amount}, type=${type}, newBalance=${newBalance}`,
    );

    return { newBalance, transaction: savedTransaction };
  }

  /**
   * Get user's coin balance
   */
  async getUserBalance(userId: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT coin_balance FROM users WHERE user_id = $1`,
      [userId],
    );
    return Number(result?.[0]?.coin_balance) || 0;
  }

  async getAvailableBalance(userId: number): Promise<{
    totalBalance: number;
    reservedInJars: number;
    availableBalance: number;
  }> {
    const [balanceRows, reservedRows] = await Promise.all([
      this.dataSource.query(`SELECT coin_balance FROM users WHERE user_id = $1`, [
        userId,
      ]),
      this.dataSource.query(
        `SELECT COALESCE(SUM(current_amount), 0) AS reserved
         FROM goal_jars
         WHERE user_id = $1 AND brand = $2 AND status IN ('active', 'completed')`,
        [userId, this.brandContext.brandId],
      ),
    ]);

    const totalBalance = Number(balanceRows?.[0]?.coin_balance) || 0;
    const reservedInJars = Number(reservedRows?.[0]?.reserved) || 0;

    return {
      totalBalance,
      reservedInJars,
      availableBalance: Math.max(0, totalBalance - reservedInJars),
    };
  }

  /**
   * Get user's pending coins (from pending cashback + daily checkin)
   */
  async getPendingCoins(userId: number): Promise<number> {
    // Pending reward points
    const cashbackResult = await this.dataSource.query(
      `SELECT COALESCE(SUM(
        FLOOR(t.cashback_amount / (SELECT cashback_rate FROM coin_config LIMIT 1))
      ), 0) as pending_coins
      FROM cashback_transactions t
      WHERE t.user_id = $1 AND t.status = 'pending'`,
      [userId],
    );
    const cashbackPending = Number(cashbackResult?.[0]?.pending_coins) || 0;

    // Pending daily checkin hạt gạo (status = pending_approval)
    const checkinResult = await this.dataSource.query(
      `SELECT COUNT(*) as mission_count
      FROM daily_checkin_clicks
      WHERE user_id = $1 AND status = 'pending_approval'`,
      [userId],
    );
    const checkinMissions = Number(checkinResult?.[0]?.mission_count) || 0;
    const checkinPending = checkinMissions * 5; // MISSION_XU = 5

    // Pending order claims hạt gạo
    let claimPending = 0;
    try {
      const claimResult = await this.dataSource.query(
        `SELECT COALESCE(SUM(xu_earned), 0) as pending_xu
        FROM order_claims
        WHERE user_id = $1 AND status = 'pending' AND brand = $2`,
        [userId, this.brandContext.brandId],
      );
      claimPending = Number(claimResult?.[0]?.pending_xu) || 0;
    } catch {
      // Table may not exist yet — ignore
    }

    return cashbackPending + checkinPending + claimPending;
  }

  /**
   * Get user's total earned coins
   */
  async getTotalEarnedCoins(userId: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(amount), 0) as total_earned
      FROM coin_transactions
      WHERE user_id = $1 AND brand = $2 AND amount > 0 AND type IN ('cashback', 'bonus', 'referral')`,
      [userId, this.brandContext.brandId],
    );
    return Number(result?.[0]?.total_earned) || 0;
  }

  /**
   * Get user's coin transactions
   */
  async getTransactions(
    userId: number,
    options: { type?: string; page?: number; limit?: number } = {},
  ): Promise<{ transactions: CoinTransaction[]; total: number }> {
    const { type, page = 1, limit = 20 } = options;

    const queryBuilder = this.transactionRepo
      .createQueryBuilder('ct')
      .where('ct.user_id = :userId', { userId })
      .andWhere('ct.brand = :brand', { brand: this.brandContext.brandId })
      .orderBy('ct.created_at', 'DESC');

    if (type) {
      queryBuilder.andWhere('ct.type = :type', { type });
    }

    const total = await queryBuilder.getCount();

    const transactions = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { transactions, total };
  }

  /**
   * Get transaction by reference
   */
  async getTransactionByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<CoinTransaction | null> {
    return this.transactionRepo.findOne({
      where: { referenceType, referenceId, brand: this.brandContext.brandId },
    });
  }

  /**
   * Remove transaction by reference (for revoke/undo)
   */
  async removeByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<boolean> {
    const result = await this.transactionRepo.delete({
      referenceType,
      referenceId,
      brand: this.brandContext.brandId,
    });
    return (result.affected || 0) > 0;
  }

  /**
   * Get total coins stats
   */
  async getStats(): Promise<{
    totalCoinsIssued: number;
    totalCoinsWithdrawn: number;
    totalCoinsRedeemed: number;
    activeCoins: number;
    activeUsers: number;
  }> {
    const brand = this.brandContext.brandId;
    const result = await this.dataSource.query(
      `
      SELECT
        COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) as total_issued,
        COALESCE(SUM(CASE WHEN type = 'withdraw' THEN ABS(amount) ELSE 0 END), 0) as total_withdrawn,
        COALESCE(SUM(CASE WHEN type = 'redeem' THEN ABS(amount) ELSE 0 END), 0) as total_redeemed,
        COALESCE(SUM(amount), 0) as active_coins
      FROM coin_transactions
      WHERE brand = $1
    `,
      [brand],
    );

    const usersResult = await this.dataSource.query(`
      SELECT COUNT(*) as active_users FROM users WHERE coin_balance > 0
    `);

    return {
      totalCoinsIssued: Number(result[0]?.total_issued) || 0,
      totalCoinsWithdrawn: Number(result[0]?.total_withdrawn) || 0,
      totalCoinsRedeemed: Number(result[0]?.total_redeemed) || 0,
      activeCoins: Number(result[0]?.active_coins) || 0,
      activeUsers: Number(usersResult[0]?.active_users) || 0,
    };
  }

  /**
   * Migrate user balance to coins
   */
  async migrateUserBalance(
    userId: number,
    cashbackRate: number,
  ): Promise<{ oldBalance: number; newCoins: number }> {
    return this.dataSource.transaction(async (manager) => {
      const result = await manager.query(
        `SELECT balance FROM users WHERE user_id = $1 FOR UPDATE`,
        [userId],
      );

      if (!result || result.length === 0) {
        throw new Error(`User not found: ${userId}`);
      }

      const oldBalance = Number(result[0].balance) || 0;
      if (oldBalance <= 0) {
        return { oldBalance: 0, newCoins: 0 };
      }

      const newCoins = Math.floor(oldBalance / cashbackRate);

      // Update coin_balance
      await manager.query(
        `UPDATE users SET coin_balance = coin_balance + $1 WHERE user_id = $2`,
        [newCoins, userId],
      );

      // Create migration transaction
      await this.addCoins(
        userId,
        newCoins,
        CoinTransactionType.MIGRATION,
        {
          rateApplied: cashbackRate,
          vndEquivalent: oldBalance,
          description: `Chuyển đổi số dư cũ ${oldBalance.toLocaleString()}đ sang ${newCoins} hạt gạo`,
        },
        manager,
      );

      // Optionally reset old balance to 0
      // await manager.query(`UPDATE users SET balance = 0 WHERE user_id = $1`, [userId]);

      return { oldBalance, newCoins };
    });
  }

  /**
   * Get user's completed order count (for rank calculation)
   */
  async getUserCompletedOrderCount(userId: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT total_orders FROM users WHERE user_id = $1`,
      [userId],
    );
    return result?.[0]?.total_orders || 0;
  }
}
