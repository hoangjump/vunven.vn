import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User } from '@modules/users/entities/user.entity';
import { AuthService } from '@modules/auth/auth.service';
import { CashbackTransaction } from '@modules/cashback/entities/cashback-transaction.entity';
import { WithdrawalRequest } from '@modules/withdrawal/entities/withdrawal-request.entity';
import { Merchant } from '@modules/merchants/entities/merchant.entity';
import { ShopeeOrder } from '@modules/shopee/entities/shopee-order.entity';
import { TransactionStatus, WithdrawalStatus } from '@common/interfaces';

import { AdminAuditService } from './admin-audit.service';

/**
 * Admin Service
 * Business logic for admin operations
 */
@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly auditService: AdminAuditService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(CashbackTransaction)
    private readonly transactionRepository: Repository<CashbackTransaction>,
    @InjectRepository(WithdrawalRequest)
    private readonly withdrawalRepository: Repository<WithdrawalRequest>,
    @InjectRepository(Merchant)
    private readonly merchantRepository: Repository<Merchant>,
    @InjectRepository(ShopeeOrder)
    private readonly shopeeOrderRepository: Repository<ShopeeOrder>,
    private readonly authService: AuthService,
  ) {}

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(): Promise<{
    totalUsers: number;
    totalMerchants: number;
    totalTransactions: number;
    pendingTransactions: number;
    pendingWithdrawals: number;
    totalCashbackPaid: number;
    totalWithdrawalsPaid: number;
  }> {
    const [
      totalUsers,
      totalMerchants,
      totalTransactions,
      pendingTransactions,
      pendingWithdrawals,
      cashbackStats,
      withdrawalStats,
    ] = await Promise.all([
      this.userRepository.count(),
      this.merchantRepository.count({ where: { isActive: true } }),
      this.transactionRepository.count(),
      this.transactionRepository.count({
        where: { status: TransactionStatus.PENDING },
      }),
      this.withdrawalRepository.count({
        where: { status: WithdrawalStatus.PENDING },
      }),
      this.transactionRepository
        .createQueryBuilder('t')
        .select('SUM(t.cashback_amount)', 'total')
        .where('t.status IN (:...statuses)', {
          statuses: [TransactionStatus.APPROVED, TransactionStatus.PAID],
        })
        .getRawOne(),
      this.withdrawalRepository
        .createQueryBuilder('w')
        .select('SUM(w.amount)', 'total')
        .where('w.status = :status', { status: WithdrawalStatus.COMPLETED })
        .getRawOne(),
    ]);

    return {
      totalUsers,
      totalMerchants,
      totalTransactions,
      pendingTransactions,
      pendingWithdrawals,
      totalCashbackPaid: parseFloat(cashbackStats?.total || '0'),
      totalWithdrawalsPaid: parseFloat(withdrawalStats?.total || '0'),
    };
  }

  /**
   * Get transaction detail with Shopee order data + related transactions
   */
  async getTransactionDetail(transactionId: number): Promise<{
    transaction: CashbackTransaction;
    shopeeOrders: ShopeeOrder[];
    relatedTransactions: CashbackTransaction[];
  }> {
    const transaction = await this.transactionRepository.findOne({
      where: { transactionId },
      relations: ['user', 'merchant'],
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction #${transactionId} not found`);
    }

    // Find Shopee orders matching this transaction
    let shopeeOrders: ShopeeOrder[] = [];
    if (transaction.orderId) {
      // Try exact match on transaction_id FK first
      shopeeOrders = await this.shopeeOrderRepository.find({
        where: { transactionId },
        order: { createdAt: 'DESC' },
      });

      // If no match, try by orderSn (+ itemId/modelId from orderId format: {order_sn}_{item_id}_{model_id})
      if (shopeeOrders.length === 0) {
        const parts = transaction.orderId.split('_');
        const orderSn = parts[0];
        const itemId = parts[1];
        const modelId = parts[2];

        if (orderSn && itemId && modelId) {
          // Exact match: same order_sn + item_id + model_id
          shopeeOrders = await this.shopeeOrderRepository.find({
            where: {
              orderSn,
              itemId: Number(itemId),
              modelId,
              userId: transaction.userId,
            },
            order: { createdAt: 'DESC' },
          });
        }

        // Fallback: all items in same order_sn (for đơn gộp view)
        if (shopeeOrders.length === 0) {
          shopeeOrders = await this.shopeeOrderRepository.find({
            where: { orderSn, userId: transaction.userId },
            order: { createdAt: 'DESC' },
            take: 10,
          });
        }
      }
    }

    // Find related transactions = đơn gộp (same order_sn = same Shopee order, multiple items)
    let relatedTransactions: CashbackTransaction[] = [];
    if (transaction.orderId) {
      const orderSn = transaction.orderId.split('_')[0]; // e.g. "251215DW1V7D0T"
      if (orderSn.length >= 10) {
        // Exact order_sn match only — different items in same order
        relatedTransactions = await this.transactionRepository
          .createQueryBuilder('t')
          .leftJoinAndSelect('t.merchant', 'merchant')
          .where('t.orderId LIKE :prefix', { prefix: `${orderSn}\_%` })
          .andWhere('t.userId = :userId', { userId: transaction.userId })
          .andWhere('t.transactionId != :txId', { txId: transactionId })
          .orderBy('t.createdAt', 'DESC')
          .take(20)
          .getMany();
      }
    }

    return { transaction, shopeeOrders, relatedTransactions };
  }

  /**
   * Get all users
   */
  async getUsers(
    page: number,
    limit: number,
  ): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { users, total };
  }

  /**
   * Get all transactions
   */
  async getTransactions(
    page: number,
    limit: number,
    status?: TransactionStatus,
  ): Promise<{ transactions: CashbackTransaction[]; total: number }> {
    const where = status ? { status } : {};
    const [transactions, total] = await this.transactionRepository.findAndCount(
      {
        where,
        relations: ['user', 'merchant'],
        skip: (page - 1) * limit,
        take: limit,
        order: { purchaseDate: 'DESC', createdAt: 'DESC' },
      },
    );
    return { transactions, total };
  }

  /**
   * Get all withdrawals
   */
  async getWithdrawals(
    page: number,
    limit: number,
    status?: WithdrawalStatus,
  ): Promise<{ withdrawals: WithdrawalRequest[]; total: number }> {
    const where = status ? { status } : {};
    const [withdrawals, total] = await this.withdrawalRepository.findAndCount({
      where,
      relations: ['user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { requestedAt: 'DESC' },
    });
    return { withdrawals, total };
  }

  // ═══════════════════════════════════════════════
  // USER MANAGEMENT
  // ═══════════════════════════════════════════════

  /**
   * Get user by ID with full details
   */
  async getUserById(userId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['referrer'],
    });
    if (!user) {
      throw new NotFoundException(`User #${userId} not found`);
    }
    return user;
  }

  /**
   * Update user profile info
   */
  async updateUserInfo(
    userId: number,
    data: {
      fullName?: string;
      email?: string;
      phone?: string;
      isVerified?: boolean;
      avatar?: string;
    },
  ): Promise<User> {
    const user = await this.getUserById(userId);

    if (data.email && data.email !== user.email) {
      const existing = await this.userRepository.findOne({
        where: { email: data.email },
      });
      if (existing) {
        throw new BadRequestException(
          'Email đã được sử dụng bởi tài khoản khác',
        );
      }
      user.email = data.email;
    }

    if (data.fullName !== undefined) user.fullName = data.fullName;
    if (data.phone !== undefined) user.phone = data.phone || null;
    if (data.isVerified !== undefined) user.isVerified = data.isVerified;
    if (data.avatar !== undefined) user.avatar = data.avatar || null;

    return this.userRepository.save(user);
  }

  /**
   * Update user avatar URL
   */
  async updateUserAvatar(
    userId: number,
    avatarUrl: string | null,
  ): Promise<User> {
    const user = await this.getUserById(userId);
    user.avatar = avatarUrl;
    return this.userRepository.save(user);
  }

  /**
   * Change user role (user, admin, super_admin, staff, bot)
   */
  async changeUserRole(userId: number, role: string): Promise<User> {
    const validRoles = ['user', 'super_admin', 'staff', 'bot'];
    if (!validRoles.includes(role)) {
      throw new BadRequestException(
        `Role không hợp lệ. Chấp nhận: ${validRoles.join(', ')}`,
      );
    }

    const user = await this.getUserById(userId);
    user.role = role;
    return this.userRepository.save(user);
  }

  /**
   * Change user rank (trainee, expert, elite, champion, master)
   */
  async changeUserRank(userId: number, rankCode: string): Promise<User> {
    const validRanks = ['trainee', 'expert', 'elite', 'champion', 'master'];
    if (!validRanks.includes(rankCode)) {
      throw new BadRequestException(
        `Rank không hợp lệ. Chấp nhận: ${validRanks.join(', ')}`,
      );
    }

    const user = await this.getUserById(userId);
    user.rankCode = rankCode;
    user.rankUpdatedAt = new Date();
    return this.userRepository.save(user);
  }

  async updateUserAccountStatus(
    userId: number,
    status: 'active' | 'deletion_scheduled' | 'deleted',
    reason?: string,
    adminUserId?: number,
  ): Promise<User> {
    const user = await this.getUserById(userId);
    if (user.role === 'super_admin' && status !== 'active') {
      throw new BadRequestException('Không thể vô hiệu hoá Super Admin');
    }

    user.accountStatus = status;

    if (status === 'active') {
      user.deletionRequestedAt = null;
      user.scheduledDeletionAt = null;
    } else if (status === 'deletion_scheduled') {
      const scheduledDeletionAt = new Date();
      scheduledDeletionAt.setDate(scheduledDeletionAt.getDate() + 30);
      user.deletionRequestedAt = new Date();
      user.scheduledDeletionAt = scheduledDeletionAt;
      user.apiToken = null;
      await this.authService.revokeAllUserTokens(userId);
    } else if (status === 'deleted') {
      user.deletionRequestedAt = user.deletionRequestedAt || new Date();
      user.scheduledDeletionAt = new Date();
      user.apiToken = null;
      user.isVerified = false;
      await this.authService.revokeAllUserTokens(userId);
    }

    const saved = await this.userRepository.save(user);
    await this.auditService.log({
      adminUserId: adminUserId || 0,
      action: 'update_account_status',
      targetType: 'user',
      targetId: userId.toString(),
      details: { status, reason: reason || null },
    });

    return saved;
  }

  async cancelUserDeletion(
    userId: number,
    adminUserId?: number,
  ): Promise<User> {
    const saved = await this.updateUserAccountStatus(
      userId,
      'active',
      'Admin cancelled scheduled deletion',
      adminUserId,
    );
    saved.isVerified = true;
    return this.userRepository.save(saved);
  }

  /**
   * Adjust user balance (add/subtract)
   */
  async adjustBalance(
    userId: number,
    amount: number,
    reason: string,
    adminUserId?: number,
  ): Promise<User> {
    // SECURITY (M6): Require reason and cap adjustment amount
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Lý do điều chỉnh phải có ít nhất 3 ký tự');
    }
    const maxAdjustment = 10000000; // 10M VND max per adjustment
    if (Math.abs(amount) > maxAdjustment) {
      throw new BadRequestException(
        `Số tiền điều chỉnh tối đa là ${maxAdjustment.toLocaleString()}đ`,
      );
    }

    const user = await this.getUserById(userId);
    const currentBalance = parseFloat(String(user.balance)) || 0;
    const newBalance = currentBalance + amount;

    if (newBalance < 0) {
      throw new BadRequestException(
        `Số dư không đủ. Hiện tại: ${currentBalance}đ, điều chỉnh: ${amount}đ`,
      );
    }

    user.balance = newBalance;
    const saved = await this.userRepository.save(user);

    // H6: Audit trail
    await this.auditService.log({
      adminUserId: 0, // Will be set by controller
      action: 'adjust_balance',
      targetType: 'user',
      targetId: userId.toString(),
      details: { previousBalance: currentBalance, newBalance, amount, reason },
    });

    return saved;
  }

  /**
   * Reset user password
   */
  async resetPassword(
    userId: number,
    newPassword: string,
    adminUserId?: number,
  ): Promise<void> {
    // SECURITY (L4): Enforce strong password requirements
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Mật khẩu phải có ít nhất 8 ký tự');
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
      throw new BadRequestException(
        'Mật khẩu phải có chữ hoa, chữ thường và số',
      );
    }

    const user = await this.getUserById(userId);
    const salt = await bcrypt.genSalt(12);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await this.userRepository.save(user);

    // H6: Audit trail
    await this.auditService.log({
      adminUserId: adminUserId || 0,
      action: 'reset_password',
      targetType: 'user',
      targetId: userId.toString(),
    });
  }

  /**
   * Delete user (soft: deactivate, or hard: remove)
   */
  async deleteUser(userId: number): Promise<void> {
    const user = await this.getUserById(userId);

    if (user.role === 'super_admin') {
      throw new BadRequestException('Không thể xoá tài khoản Super Admin');
    }

    await this.userRepository.remove(user);
  }

  /**
   * Get user's transaction history
   */
  async getUserTransactions(
    userId: number,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ transactions: CashbackTransaction[]; total: number }> {
    const [transactions, total] = await this.transactionRepository.findAndCount(
      {
        where: { user: { userId } },
        relations: ['merchant'],
        skip: (page - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      },
    );
    return { transactions, total };
  }

  /**
   * Update a transaction's status and/or cashback amount
   */
  async updateTransaction(
    transactionId: number,
    data: {
      status?: string;
      cashbackAmount?: number;
      orderAmount?: number;
      note?: string;
    },
  ): Promise<CashbackTransaction> {
    const tx = await this.transactionRepository.findOne({
      where: { transactionId },
      relations: ['user'],
    });

    if (!tx) {
      throw new NotFoundException(`Transaction #${transactionId} not found`);
    }

    if (data.status) tx.status = data.status as TransactionStatus;
    if (data.cashbackAmount !== undefined)
      tx.cashbackAmount = data.cashbackAmount;
    if (data.orderAmount !== undefined) tx.orderAmount = data.orderAmount;

    return this.transactionRepository.save(tx);
  }

  // ===== SYSTEM STATUS (for Settings page) =====

  /**
   * Get real-time system status for admin settings page
   */
  async getSystemStatus(): Promise<{
    coinConfig: Record<string, unknown>;
    rankConfigs: Array<Record<string, unknown>>;
    telegramBots: Array<{ name: string; hasToken: boolean; webhook: unknown }>;
    shopeeSyncStatus: Record<string, unknown>;
    systemInfo: Record<string, unknown>;
  }> {
    const [coinConfig, telegramBots, shopeeSyncStatus, rankConfigs] =
      await Promise.all([
        this.getCoinConfigFromDB(),
        this.getTelegramBotsStatus(),
        this.getShopeeSyncStatus(),
        this.getRankConfigs(),
      ]);

    return {
      coinConfig,
      rankConfigs,
      telegramBots,
      shopeeSyncStatus,
      systemInfo: {
        nodeEnv: this.configService.get('NODE_ENV', 'production'),
        minWithdrawalAmount: this.configService.get(
          'MIN_WITHDRAWAL_AMOUNT',
          '10000',
        ),
        frontendUrl: this.configService.get('FRONTEND_URL', ''),
        apiUrl: this.configService.get('API_URL', ''),
      },
    };
  }

  private async getCoinConfigFromDB(): Promise<Record<string, unknown>> {
    try {
      const result = await this.userRepository.query(
        `SELECT * FROM coin_config WHERE is_active = true LIMIT 1`,
      );
      if (result?.[0]) {
        const c = result[0];
        return {
          cashbackRate: Number(c.cashback_rate),
          withdrawRate: Number(c.withdraw_rate),
          minWithdrawCoins: Number(c.min_withdraw_coins),
          maxWithdrawCoins: c.max_withdraw_coins
            ? Number(c.max_withdraw_coins)
            : null,
          referralBonusCoins: Number(c.referral_bonus_coins),
          refereeBonusCoins: Number(c.referee_bonus_coins),
        };
      }
      return {};
    } catch (err) {
      this.logger.error('Error getting coin config:', err);
      return {};
    }
  }

  private async getTelegramBotsStatus(): Promise<
    Array<{ name: string; hasToken: boolean; webhook: unknown }>
  > {
    const bots = [
      { name: 'Notification Bot', envKey: 'TELEGRAM_BOT_TOKEN' },
      { name: 'Admin Bot', envKey: 'ADMIN_TELEGRAM_BOT_TOKEN' },
      { name: 'Converter Bot', envKey: 'CONVERTER_BOT_TOKEN' },
      { name: 'Price Bot', envKey: 'PRICE_BOT_TOKEN' },
    ];

    const results = await Promise.all(
      bots.map(async (bot) => {
        const token = this.configService.get<string>(bot.envKey, '');
        if (!token) {
          return { name: bot.name, hasToken: false, webhook: null };
        }
        try {
          const res = await fetch(
            `https://api.telegram.org/bot${token}/getWebhookInfo`,
          );
          const data = (await res.json()) as {
            result?: Record<string, unknown>;
          };
          const info = data?.result || {};
          const lastErrorTimestamp = info.last_error_date
            ? (info.last_error_date as number) * 1000
            : 0;
          // Suppress stale errors — if error is older than 2 hours, bot is considered healthy
          const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
          const isStaleError =
            lastErrorTimestamp > 0 && lastErrorTimestamp < twoHoursAgo;
          return {
            name: bot.name,
            hasToken: true,
            webhook: {
              url: (info.url as string) || '',
              hasCustomCertificate:
                (info.has_custom_certificate as boolean) || false,
              pendingUpdateCount: (info.pending_update_count as number) || 0,
              lastErrorDate: isStaleError
                ? null
                : lastErrorTimestamp > 0
                  ? new Date(lastErrorTimestamp).toISOString()
                  : null,
              lastErrorMessage: isStaleError
                ? null
                : (info.last_error_message as string) || null,
            },
          };
        } catch (err) {
          return {
            name: bot.name,
            hasToken: true,
            webhook: { error: 'Failed to fetch' },
          };
        }
      }),
    );

    return results;
  }

  async reRegisterWebhooks(): Promise<
    Array<{ name: string; success: boolean; message: string }>
  > {
    const apiUrl = this.configService.get<string>(
      'API_URL',
      'https://api.vunven.vn',
    );
    const bots = [
      {
        name: 'Notification Bot',
        envKey: 'TELEGRAM_BOT_TOKEN',
        path: '/api/v1/telegram-bot/webhook',
      },
      {
        name: 'Price Bot',
        envKey: 'PRICE_BOT_TOKEN',
        path: '/api/v1/price-bot/webhook',
      },
      {
        name: 'Converter Bot',
        envKey: 'CONVERTER_BOT_TOKEN',
        path: '/api/v1/converter-bot/webhook',
      },
    ];

    const results = await Promise.all(
      bots.map(async (bot) => {
        const token = this.configService.get<string>(bot.envKey, '');
        if (!token) {
          return {
            name: bot.name,
            success: false,
            message: 'Token not configured',
          };
        }
        try {
          const webhookUrl = `${apiUrl}${bot.path}`;
          const res = await fetch(
            `https://api.telegram.org/bot${token}/setWebhook`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: webhookUrl }),
            },
          );
          const data = (await res.json()) as {
            ok: boolean;
            description?: string;
          };
          if (data.ok) {
            return {
              name: bot.name,
              success: true,
              message: `Registered: ${webhookUrl}`,
            };
          }
          return {
            name: bot.name,
            success: false,
            message: data.description || 'Failed',
          };
        } catch {
          return { name: bot.name, success: false, message: 'Network error' };
        }
      }),
    );

    this.logger.log(`Re-registered webhooks: ${JSON.stringify(results)}`);
    return results;
  }

  private async getRankConfigs(): Promise<Array<Record<string, unknown>>> {
    try {
      const rows = await this.userRepository.query(
        `SELECT name, name_vi, cashback_min_percent, cashback_max_percent, avg_cashback, company_retention, sort_order
         FROM rank_configs WHERE is_active = true ORDER BY sort_order`,
      );
      return rows.map((r: Record<string, unknown>) => ({
        name: r.name,
        nameVi: r.name_vi,
        cashbackMin: Number(r.cashback_min_percent),
        cashbackMax: Number(r.cashback_max_percent),
        avgCashback: Number(r.avg_cashback),
        companyRetention: Number(r.company_retention),
      }));
    } catch (err) {
      this.logger.error('Error getting rank configs:', err);
      return [];
    }
  }

  private async getShopeeSyncStatus(): Promise<Record<string, unknown>> {
    try {
      // Get last sync info from shopee_configs
      const syncResult = await this.userRepository.query(
        `SELECT region, "lastSyncAt", "lastSyncStatus", "lastSyncError", 
                "autoSyncEnabled", "syncIntervalMinutes"
         FROM shopee_configs ORDER BY "lastSyncAt" DESC NULLS LAST LIMIT 1`,
      );

      // Get order stats
      const orderStats = await this.shopeeOrderRepository
        .createQueryBuilder('o')
        .select([
          `COUNT(*) as total_orders`,
          `COUNT(CASE WHEN o.shopee_status = 'pending' THEN 1 END) as pending_orders`,
          `COUNT(CASE WHEN o.shopee_status = 'approved' THEN 1 END) as approved_orders`,
          `COUNT(CASE WHEN o.shopee_status = 'completed' THEN 1 END) as completed_orders`,
          `COUNT(CASE WHEN o.shopee_status = 'rejected' THEN 1 END) as rejected_orders`,
        ])
        .getRawOne();

      const sync = syncResult?.[0] || {};
      return {
        lastSyncAt: sync.lastSyncAt || null,
        lastSyncStatus: sync.lastSyncStatus || 'never',
        lastSyncError: sync.lastSyncError || null,
        autoSyncEnabled: sync.autoSyncEnabled ?? false,
        syncIntervalMinutes: sync.syncIntervalMinutes || 0,
        orders: {
          total: parseInt(orderStats?.total_orders) || 0,
          pending: parseInt(orderStats?.pending_orders) || 0,
          approved: parseInt(orderStats?.approved_orders) || 0,
          completed: parseInt(orderStats?.completed_orders) || 0,
          rejected: parseInt(orderStats?.rejected_orders) || 0,
        },
      };
    } catch (err) {
      this.logger.error('Error getting shopee sync status:', err);
      return { lastSyncStatus: 'error', error: 'Failed to query' };
    }
  }
}
