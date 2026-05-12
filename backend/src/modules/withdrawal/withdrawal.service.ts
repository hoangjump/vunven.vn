import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { randomInt, randomUUID } from 'crypto';
import { WithdrawalRepository } from './withdrawal.repository';
import { WithdrawalRequest } from './entities/withdrawal-request.entity';
import { UsersService } from '@modules/users/users.service';
import { CoinsService } from '@modules/coins/coins.service';
import { BankAccountsService } from '@modules/bank-accounts/bank-accounts.service';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { CreateWithdrawalDto, QueryWithdrawalDto } from './dto';
import { WithdrawalStatus, WithdrawalMethod } from '@common/interfaces';
import { PaginatedResponseDto } from '@common/dto';
import { RankConfigService } from '@modules/platform-config/rank-config.service';
import { DataSource } from 'typeorm';
import { BrandContextService } from '@common/brand';

// OTP config
const WITHDRAWAL_OTP_PREFIX = 'withdrawal_otp:';
const WITHDRAWAL_OTP_TTL = 300; // 5 minutes
const WITHDRAWAL_OTP_RATE_PREFIX = 'withdrawal_otp_rate:';
const WITHDRAWAL_OTP_MAX_REQUESTS = 5; // Max 5 OTP requests per hour

/**
 * Withdrawal Service
 * Business logic for withdrawal requests
 * Uses CoinsService for hạt gạo-based balance operations
 */
@Injectable()
export class WithdrawalService {
  private readonly logger = new Logger(WithdrawalService.name);

  constructor(
    private readonly withdrawalRepository: WithdrawalRepository,
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => CoinsService))
    private readonly coinsService: CoinsService,
    private readonly configService: ConfigService,
    private readonly bankAccountsService: BankAccountsService,
    private readonly rankConfigService: RankConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
    private readonly brandContext: BrandContextService,
  ) {}

  /**
   * Create withdrawal request
   * Now uses CoinsService for hạt gạo-based operations
   */
  async createRequest(
    userId: number,
    createDto: CreateWithdrawalDto,
    trace?: { requestId?: string; idempotencyKey?: string },
  ): Promise<WithdrawalRequest> {
    const requestId = trace?.requestId || randomUUID();
    const { amount, method, accountDetails } = createDto;
    const otpCode = createDto.otp || createDto.otpCode;

    this.logTrace(requestId, 'request_received', {
      userId,
      amount,
      method,
      accountDetails,
      otpIncluded: Boolean(otpCode),
      clientRequestId: createDto.clientRequestId || null,
      idempotencyKey: trace?.idempotencyKey || null,
      brand: this.brandContext.brandId,
    });

    // ===== RACE CONDITION LOCK =====
    const lockKey = `withdrawal_lock:${this.brandContext.brandId}:${userId}`;
    const acquired = await this.redis.set(lockKey, '1', 'EX', 30, 'NX');
    if (!acquired) {
      this.logTrace(requestId, 'lock_rejected', { userId, lockKey });
      throw new BadRequestException('Yêu cầu đang được xử lý, vui lòng chờ.');
    }

    try {
      this.logTrace(requestId, 'lock_acquired', { userId, lockKey });
      return await this._createRequestInternal(
        requestId,
        userId,
        amount,
        method,
        accountDetails,
        otpCode,
      );
    } finally {
      await this.redis.del(lockKey);
      this.logTrace(requestId, 'lock_released', { userId, lockKey });
    }
  }

  private async _createRequestInternal(
    requestId: string,
    userId: number,
    amount: number,
    method: WithdrawalMethod,
    accountDetails: CreateWithdrawalDto['accountDetails'],
    otpCode?: string,
  ): Promise<WithdrawalRequest> {
    this.logTrace(requestId, 'validate_request_start', {
      userId,
      amount,
      method,
      accountDetails,
    });

    // Get coin config for conversion rate
    const coinConfig = await this.coinsService.getConfig();
    const withdrawRate = Number(coinConfig.withdrawRate);

    // Calculate required hạt gạo for this VND amount
    const requiredXu = Math.ceil(amount / withdrawRate);

    // Check minimum withdrawal amount (in VND)
    const minAmount = this.configService.get<number>(
      'MIN_WITHDRAWAL_AMOUNT',
      10000,
    );
    if (amount < minAmount) {
      throw new BadRequestException(
        `Số tiền rút tối thiểu là ${minAmount.toLocaleString()}đ`,
      );
    }

    // SECURITY (H8): Check maximum withdrawal amount per request
    const maxAmount = this.configService.get<number>(
      'MAX_WITHDRAWAL_AMOUNT',
      50000000,
    ); // 50M VND
    if (amount > maxAmount) {
      throw new BadRequestException(
        `Số tiền rút tối đa mỗi lần là ${maxAmount.toLocaleString()}đ`,
      );
    }

    // ===== RANK-BASED WITHDRAWAL LIMITS =====
    const user = await this.usersService.findById(userId);
    if (user?.withdrawalOtpEnabled && !otpCode) {
      throw new BadRequestException(
        'Vui lòng nhập mã OTP để tiếp tục đổi thưởng.',
      );
    }
    if (user) {
      const rankConfig = await this.rankConfigService.getRankByCode(
        user.rankCode || 'trainee',
      );
      if (rankConfig) {
        // Per-request limit (rank-specific override)
        const rankMaxPerRequest = Number(rankConfig.maxWithdrawalPerRequest);
        if (rankMaxPerRequest > 0 && amount > rankMaxPerRequest) {
          throw new BadRequestException(
            `Hạng ${rankConfig.nameVi}: tối đa ${rankMaxPerRequest.toLocaleString()}đ mỗi lần rút. Nâng hạng để tăng giới hạn.`,
          );
        }

        // Daily limit
        const dailyLimit = Number(rankConfig.dailyWithdrawalLimit);
        if (dailyLimit > 0) {
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          const todayTotal =
            await this.withdrawalRepository.getTotalWithdrawnSince(
              userId,
              todayStart,
            );
          if (todayTotal + amount > dailyLimit) {
            const remaining = Math.max(0, dailyLimit - todayTotal);
            throw new BadRequestException(
              `Hạng ${rankConfig.nameVi}: giới hạn rút ${dailyLimit.toLocaleString()}đ/ngày. Đã rút ${todayTotal.toLocaleString()}đ, còn lại ${remaining.toLocaleString()}đ.`,
            );
          }
        }

        // Monthly limit
        const monthlyLimit = Number(rankConfig.monthlyWithdrawalLimit);
        if (monthlyLimit > 0) {
          const monthStart = new Date();
          monthStart.setDate(1);
          monthStart.setHours(0, 0, 0, 0);
          const monthTotal =
            await this.withdrawalRepository.getTotalWithdrawnSince(
              userId,
              monthStart,
            );
          if (monthTotal + amount > monthlyLimit) {
            const remaining = Math.max(0, monthlyLimit - monthTotal);
            throw new BadRequestException(
              `Hạng ${rankConfig.nameVi}: giới hạn rút ${monthlyLimit.toLocaleString()}đ/tháng. Đã rút ${monthTotal.toLocaleString()}đ, còn lại ${remaining.toLocaleString()}đ.`,
            );
          }
        }
      }
    }

    // ===== CHECK BANK ACCOUNT =====
    const bankAccounts = await this.bankAccountsService.getByUserId(userId);
    if (!bankAccounts || bankAccounts.length === 0) {
      throw new BadRequestException(
        'Bạn cần thêm ít nhất 1 tài khoản ngân hàng trước khi đổi thưởng.',
      );
    }
    this.logTrace(requestId, 'validate_request_bank_accounts_ok', {
      userId,
      bankAccountCount: bankAccounts.length,
    });

    // ===== OTP VERIFICATION (optional) =====
    if (otpCode) {
      const otpKey = `${WITHDRAWAL_OTP_PREFIX}${userId}`;
      const storedOtp = await this.redis.get(otpKey);

      if (!storedOtp || storedOtp !== otpCode) {
        throw new BadRequestException(
          'Mã OTP không đúng hoặc đã hết hạn. Vui lòng gửi lại mã mới.',
        );
      }

      // OTP is valid — delete it (one-time use)
      await this.redis.del(otpKey);
      this.logTrace(requestId, 'validate_request_otp_ok', { userId });
    }

    // Map withdrawal method
    const coinMethod =
      method === WithdrawalMethod.BANK_TRANSFER ? 'bank' : 'momo';
    this.logTrace(requestId, 'validate_request_complete', {
      userId,
      requiredXu,
      withdrawRate,
      method,
      coinMethod,
    });

    const withdrawal = await this.dataSource.transaction(async (manager) => {
      this.logTrace(requestId, 'transaction_begin', {
        userId,
        requiredXu,
        amount,
      });

      const balanceRows = await manager.query(
        `SELECT coin_balance FROM users WHERE user_id = $1 FOR UPDATE`,
        [userId],
      );
      const lockedXuBalance = Number(balanceRows?.[0]?.coin_balance) || 0;
      const reservedRows = await manager.query(
        `SELECT COALESCE(SUM(current_amount), 0) AS reserved
         FROM goal_jars
         WHERE user_id = $1 AND brand = $2 AND status IN ('active', 'completed')`,
        [userId, this.brandContext.brandId],
      );
      const reservedInJars = Number(reservedRows?.[0]?.reserved) || 0;
      const availableXuBalance = lockedXuBalance - reservedInJars;
      this.logTrace(requestId, 'transaction_locked_balance', {
        userId,
        lockedXuBalance,
        reservedInJars,
        availableXuBalance,
        requiredXu,
      });

      if (availableXuBalance < requiredXu) {
        throw new BadRequestException(
          `Số dư khả dụng không đủ. Bạn có ${availableXuBalance} hạt gạo có thể dùng (≈${(availableXuBalance * withdrawRate).toLocaleString()}đ), cần ${requiredXu} hạt gạo để rút ${amount.toLocaleString()}đ`,
        );
      }

      const existingWithdrawals = await manager.query(
        `SELECT withdrawal_id, status
         FROM withdrawal_requests
         WHERE user_id = $1
           AND brand = $2
           AND status IN ('pending', 'processing')
         ORDER BY requested_at DESC
         LIMIT 1`,
        [userId, this.brandContext.brandId],
      );
      this.logTrace(requestId, 'transaction_pending_check', {
        userId,
        pendingMatches: existingWithdrawals.length,
      });

      if (existingWithdrawals.length > 0) {
        throw new BadRequestException('Bạn đang có yêu cầu đổi thưởng chờ xử lý');
      }

      const deduction = await this.coinsService.createWithdrawalTransaction(
        userId,
        {
          coins: requiredXu,
          method: coinMethod,
          vndAmount: amount,
          requestId,
        },
        manager,
      );
      this.logTrace(requestId, 'transaction_deduct_complete', {
        userId,
        requiredXu,
        balanceAfter: deduction.newBalance,
        coinTransactionId: deduction.transaction.id,
      });

      const entity = manager.create(WithdrawalRequest, {
        userId,
        brand: this.brandContext.brandId,
        sourceApp: this.brandContext.sourceApp,
        amount,
        method,
        accountDetails,
        status: WithdrawalStatus.PENDING,
      });
      const savedWithdrawal = await manager.save(WithdrawalRequest, entity);
      this.logTrace(requestId, 'transaction_insert_withdrawal', {
        userId,
        withdrawalId: savedWithdrawal.withdrawalId,
        amount,
        method,
        accountDetails,
      });

      return savedWithdrawal;
    });

    this.logTrace(requestId, 'request_completed', {
      userId,
      withdrawalId: withdrawal.withdrawalId,
      amount,
      method,
    });

    return withdrawal;
  }

  /**
   * Request OTP for withdrawal verification
   * Generates 6-digit code, stores in Redis (5min TTL), sends via Telegram
   */
  async requestOtp(
    userId: number,
  ): Promise<{ sent: boolean; message: string }> {
    // Rate limiting: max 5 OTP requests per hour
    const rateKey = `${WITHDRAWAL_OTP_RATE_PREFIX}${userId}`;
    const rateCount = await this.redis.incr(rateKey);
    if (rateCount === 1) {
      await this.redis.expire(rateKey, 3600); // 1 hour window
    }
    if (rateCount > WITHDRAWAL_OTP_MAX_REQUESTS) {
      throw new BadRequestException(
        'Bạn đã yêu cầu quá nhiều mã OTP. Vui lòng thử lại sau 1 giờ.',
      );
    }

    // Generate 6-digit numeric OTP
    let otp = '';
    for (let i = 0; i < 6; i++) {
      otp += randomInt(10).toString();
    }

    // Store in Redis with 5-minute TTL
    const otpKey = `${WITHDRAWAL_OTP_PREFIX}${userId}`;
    await this.redis.setex(otpKey, WITHDRAWAL_OTP_TTL, otp);

    // Send via Telegram push notification
    const message = `🔐 Mã OTP đổi thưởng ${this.brandContext.displayName}\n\nMã xác nhận: ${otp}\n\n⏰ Có hiệu lực trong 5 phút.\n⚠️ Không chia sẻ mã này cho bất kỳ ai.`;

    try {
      const result = await this.notificationsService.sendPushNotification(
        userId,
        message,
      );
      if (result.telegram || result.messenger) {
        this.logger.log(`Withdrawal OTP sent to user ${userId}`);
        return {
          sent: true,
          message:
            'Mã OTP đã được gửi qua Telegram. Vui lòng kiểm tra tin nhắn.',
        };
      }
    } catch (err) {
      this.logger.error(`Failed to send withdrawal OTP: ${err.message}`);
    }

    // Fallback: OTP is still stored in Redis, user just can't receive it
    throw new BadRequestException(
      `Không thể gửi mã OTP. Vui lòng liên kết tài khoản Telegram với ${this.brandContext.displayName} Bot trước.`,
    );
  }

  /**
   * Get user withdrawal history
   */
  async getUserWithdrawals(
    userId: number,
    query: QueryWithdrawalDto,
  ): Promise<PaginatedResponseDto<WithdrawalRequest>> {
    const { withdrawals, total } = await this.withdrawalRepository.findByUserId(
      userId,
      query.page,
      query.limit,
      query.status,
    );
    return PaginatedResponseDto.create(
      withdrawals,
      total,
      query.page,
      query.limit,
    );
  }

  /**
   * Get withdrawal by ID
   */
  async getById(withdrawalId: number): Promise<WithdrawalRequest> {
    const withdrawal = await this.withdrawalRepository.findById(withdrawalId);
    if (!withdrawal) {
      throw new NotFoundException('Withdrawal request not found');
    }
    return withdrawal;
  }

  /**
   * Get available withdrawal methods
   */
  getAvailableMethods(): { method: WithdrawalMethod; name: string }[] {
    return [
      { method: WithdrawalMethod.BANK_TRANSFER, name: 'Bank Transfer' },
      { method: WithdrawalMethod.PAYPAL, name: 'PayPal' },
      { method: WithdrawalMethod.EWALLET, name: 'E-Wallet (MoMo, ZaloPay)' },
    ];
  }

  // ========== ADMIN METHODS ==========

  /**
   * Get all withdrawals (admin)
   */
  async getAllWithdrawals(
    query: QueryWithdrawalDto,
  ): Promise<PaginatedResponseDto<WithdrawalRequest>> {
    const { withdrawals, total } = await this.withdrawalRepository.findAll(
      query.page,
      query.limit,
      query.status,
    );
    return PaginatedResponseDto.create(
      withdrawals,
      total,
      query.page,
      query.limit,
    );
  }

  /**
   * Process withdrawal (admin)
   */
  async processWithdrawal(withdrawalId: number): Promise<WithdrawalRequest> {
    const withdrawal = await this.getById(withdrawalId);

    if (withdrawal.status !== WithdrawalStatus.PENDING) {
      throw new BadRequestException('Withdrawal is not pending');
    }

    const updated = await this.withdrawalRepository.updateStatus(
      withdrawalId,
      WithdrawalStatus.PROCESSING,
      { processedAt: new Date() },
    );

    return updated!;
  }

  /**
   * Complete withdrawal (admin)
   */
  async completeWithdrawal(
    withdrawalId: number,
    adminNote?: string,
  ): Promise<WithdrawalRequest> {
    const withdrawal = await this.getById(withdrawalId);

    if (withdrawal.status !== WithdrawalStatus.PROCESSING) {
      throw new BadRequestException('Withdrawal must be in processing status');
    }

    const updated = await this.withdrawalRepository.updateStatus(
      withdrawalId,
      WithdrawalStatus.COMPLETED,
      { completedAt: new Date(), adminNote: adminNote || null },
    );

    // Notify user via Telegram
    const amountFormatted = withdrawal.amount.toLocaleString('vi-VN');
    this.brandContext
      .runForBrand(withdrawal.brand, withdrawal.sourceApp, () =>
        this.notificationsService.sendPushNotification(
          withdrawal.userId,
          `✅ Đổi thưởng thành công!\n\nGiá trị: ${amountFormatted}đ\nYêu cầu #${withdrawalId} đã được xử lý thành công.`,
        ),
      )
      .catch((err: Error) =>
        this.logger.error(
          `Failed to send withdrawal complete notification: ${err.message}`,
        ),
      );

    return updated!;
  }

  /**
   * Reject withdrawal (admin)
   * Refunds hạt gạo to user using CoinsService
   */
  async rejectWithdrawal(
    withdrawalId: number,
    reason: string,
  ): Promise<WithdrawalRequest> {
    const withdrawal = await this.getById(withdrawalId);

    if (
      withdrawal.status === WithdrawalStatus.COMPLETED ||
      withdrawal.status === WithdrawalStatus.REJECTED
    ) {
      throw new BadRequestException('Không thể từ chối yêu cầu này');
    }

    // Calculate hạt gạo to refund (VND / withdrawRate)
    const coinConfig = await this.coinsService.getConfig();
    const withdrawRate = Number(coinConfig.withdrawRate);
    const refundXu = Math.ceil(withdrawal.amount / withdrawRate);

    // Refund points to user using CoinsService
    await this.brandContext.runForBrand(
      withdrawal.brand,
      withdrawal.sourceApp,
      () =>
        this.coinsService.addCoins(withdrawal.userId, {
          coins: refundXu,
          type: 'adjustment',
          description: `Hoàn ${this.brandContext.pointUnit} từ yêu cầu đổi thưởng #${withdrawalId} bị từ chối: ${reason}`,
          referenceType: 'withdrawal_refund',
          referenceId: withdrawalId.toString(),
        }),
    );

    const updated = await this.withdrawalRepository.updateStatus(
      withdrawalId,
      WithdrawalStatus.REJECTED,
      { adminNote: reason },
    );

    // Notify user via Telegram
    const amountFormatted = withdrawal.amount.toLocaleString('vi-VN');
    this.brandContext
      .runForBrand(withdrawal.brand, withdrawal.sourceApp, () =>
        this.notificationsService.sendPushNotification(
          withdrawal.userId,
          `❌ Yêu cầu đổi thưởng bị từ chối\n\nGiá trị: ${amountFormatted}đ\nLý do: ${reason}\n\nSố ${this.brandContext.pointUnit} tương đương đã được hoàn trả vào tài khoản.`,
        ),
      )
      .catch((err: Error) =>
        this.logger.error(
          `Failed to send withdrawal reject notification: ${err.message}`,
        ),
      );

    return updated!;
  }

  /**
   * Verify OTP code without consuming it
   * Used by frontend to validate before submitting withdrawal
   */
  async verifyOtp(userId: number, otp: string): Promise<{ valid: boolean }> {
    const otpKey = `${WITHDRAWAL_OTP_PREFIX}${userId}`;
    const storedOtp = await this.redis.get(otpKey);

    if (!storedOtp || storedOtp !== otp) {
      throw new BadRequestException('Mã OTP không đúng hoặc đã hết hạn.');
    }

    return { valid: true };
  }

  /**
   * Get user's rank-based withdrawal limits
   */
  async getMyLimits(userId: number): Promise<Record<string, unknown>> {
    const user = await this.usersService.findById(userId);
    const rankConfig = await this.rankConfigService.getRankByCode(
      user?.rankCode || 'trainee',
    );

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const todayTotal = await this.withdrawalRepository.getTotalWithdrawnSince(
      userId,
      todayStart,
    );
    const monthTotal = await this.withdrawalRepository.getTotalWithdrawnSince(
      userId,
      monthStart,
    );

    const dailyLimit = Number(rankConfig?.dailyWithdrawalLimit) || 0;
    const monthlyLimit = Number(rankConfig?.monthlyWithdrawalLimit) || 0;
    const maxPerRequest = Number(rankConfig?.maxWithdrawalPerRequest) || 0;

    return {
      rank: rankConfig?.nameVi || 'Thành viên',
      rankCode: user?.rankCode || 'trainee',
      maxPerRequest,
      dailyLimit,
      monthlyLimit,
      todayWithdrawn: todayTotal,
      monthWithdrawn: monthTotal,
      dailyRemaining:
        dailyLimit > 0 ? Math.max(0, dailyLimit - todayTotal) : null,
      monthlyRemaining:
        monthlyLimit > 0 ? Math.max(0, monthlyLimit - monthTotal) : null,
    };
  }

  private logTrace(
    requestId: string,
    step: string,
    payload: Record<string, unknown>,
  ): void {
    this.logger.log(
      `[${requestId}] withdrawal_trace step=${step} at=${new Date().toISOString()} ${this.stringifyPayload(payload)}`,
    );
  }

  private stringifyPayload(payload: Record<string, unknown>): string {
    try {
      return JSON.stringify(payload);
    } catch {
      return '[unserializable-payload]';
    }
  }
}
