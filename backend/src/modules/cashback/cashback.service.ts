import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CashbackRepository } from './cashback.repository';
import { CashbackOffer, CashbackTransaction } from './entities';
import { TrackingService } from '@modules/tracking/tracking.service';
import { UsersService } from '@modules/users/users.service';
import { ReferralService } from '@modules/referral/referral.service';
import { CoinsService } from '@modules/coins/coins.service';
import { RankConfigService } from '../platform-config/rank-config.service';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { WebhookOrderDto, QueryTransactionsDto } from './dto';
import { TransactionStatus, CashbackType } from '@common/interfaces';
import { PaginatedResponseDto } from '@common/dto';

/**
 * Cashback Service
 * Business logic for cashback offers and transactions
 */
@Injectable()
export class CashbackService {
  private readonly logger = new Logger(CashbackService.name);

  constructor(
    private readonly cashbackRepository: CashbackRepository,
    @Inject(forwardRef(() => TrackingService))
    private readonly trackingService: TrackingService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => ReferralService))
    private readonly referralService: ReferralService,
    private readonly coinsService: CoinsService,
    @Inject(forwardRef(() => RankConfigService))
    private readonly rankConfigService: RankConfigService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ========== OFFERS ==========

  /**
   * Get active offers
   */
  async getActiveOffers(
    page: number,
    limit: number,
    merchantId?: number,
  ): Promise<PaginatedResponseDto<CashbackOffer>> {
    const { offers, total } = await this.cashbackRepository.findActiveOffers(
      page,
      limit,
      merchantId,
    );
    return PaginatedResponseDto.create(offers, total, page, limit);
  }

  /**
   * Find offer by ID
   */
  async findOfferById(offerId: number): Promise<CashbackOffer | null> {
    return this.cashbackRepository.findOfferById(offerId);
  }

  /**
   * Get offers by merchant
   */
  async getOffersByMerchant(merchantId: number): Promise<CashbackOffer[]> {
    return this.cashbackRepository.findOffersByMerchant(merchantId);
  }

  // ========== TRANSACTIONS ==========

  /**
   * Process merchant webhook (order confirmation)
   */
  async processWebhook(
    webhookData: WebhookOrderDto,
  ): Promise<CashbackTransaction> {
    const { trackingToken, orderId, orderAmount, purchaseDate } = webhookData;

    // Find valid tracking
    const tracking = await this.trackingService.findValidByToken(trackingToken);
    if (!tracking) {
      throw new BadRequestException('Invalid or expired tracking token');
    }

    // Get offer details
    const offer = tracking.offer;
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    // Calculate cashback amount (sử dụng rank-based % từ user)
    const cashbackAmount = await this.calculateCashback(
      tracking.userId,
      orderAmount,
      offer.cashbackRate,
      offer.cashbackType,
      offer.maxCashback,
    );

    // Create transaction
    const transaction = await this.cashbackRepository.createTransaction({
      userId: tracking.userId,
      merchantId: offer.merchantId,
      clickId: tracking.clickId,
      orderId,
      orderAmount,
      cashbackAmount,
      status: TransactionStatus.PENDING,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
    });

    // Mark tracking as converted
    await this.trackingService.markAsConverted(tracking.clickId);

    return transaction;
  }

  /**
   * Get user transactions
   */
  async getUserTransactions(
    userId: number,
    query: QueryTransactionsDto,
  ): Promise<PaginatedResponseDto<CashbackTransaction>> {
    const { transactions, total } =
      await this.cashbackRepository.findUserTransactions(
        userId,
        query.page,
        query.limit,
        query.status,
      );
    return PaginatedResponseDto.create(
      transactions,
      total,
      query.page,
      query.limit,
    );
  }

  /**
   * Get user cashback summary
   */
  async getUserCashbackSummary(userId: number): Promise<{
    pending: number;
    confirmed: number;
    approved: number;
    total: number;
    balance: number;
  }> {
    const summary =
      await this.cashbackRepository.getUserCashbackSummary(userId);
    const balance = await this.usersService.getBalance(userId);

    return {
      ...summary,
      balance,
    };
  }

  /**
   * Confirm transaction (admin)
   */
  async confirmTransaction(
    transactionId: number,
  ): Promise<CashbackTransaction> {
    const transaction =
      await this.cashbackRepository.findTransactionById(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.status !== TransactionStatus.PENDING) {
      throw new BadRequestException('Transaction is not pending');
    }

    const updated = await this.cashbackRepository.updateTransactionStatus(
      transactionId,
      TransactionStatus.CONFIRMED,
      { confirmedDate: new Date() },
    );

    return updated!;
  }

  /**
   * Approve transaction and convert to coins (admin)
   * ATOMIC: Update status FIRST → convert coins → if coin fails, rollback status
   */
  async approveTransaction(
    transactionId: number,
  ): Promise<CashbackTransaction> {
    const transaction =
      await this.cashbackRepository.findTransactionById(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const previousStatus = transaction.status;

    if (
      previousStatus !== TransactionStatus.CONFIRMED &&
      previousStatus !== TransactionStatus.PENDING
    ) {
      throw new BadRequestException(
        'Transaction must be pending or confirmed to approve',
      );
    }

    // Step 1: Update status to APPROVED FIRST (prevents double-approve race condition)
    await this.cashbackRepository.updateTransactionStatus(
      transactionId,
      TransactionStatus.APPROVED,
      { approvedDate: new Date() },
    );

    // Step 2: Convert cashback VND to coins
    let coins = 0;
    try {
      const result = await this.coinsService.convertCashbackToCoins(
        transaction.userId,
        {
          transactionId: transactionId.toString(),
          vndAmount: transaction.cashbackAmount,
          description: `Hạt gạo thưởng từ đơn hàng ${transaction.orderId}`,
        },
      );
      coins = result.coins;
    } catch (err) {
      // Coin conversion failed → rollback status to previous state
      this.logger.error(
        `Coin conversion failed for tx ${transactionId}, rolling back status: ${err.message}`,
      );
      await this.cashbackRepository.updateTransactionStatus(
        transactionId,
        previousStatus,
        { approvedDate: null as unknown as Date },
      );
      throw err;
    }

    this.logger.log(
      `Approved transaction ${transactionId}: ${transaction.cashbackAmount}đ → ${coins} hạt gạo`,
    );

    // Step 3: Notifications (fire-and-forget, non-critical)
    const notifMessage = [
      `✅ Đơn hàng #${transaction.orderId} đã được duyệt!`,
      ``,
      `💰 Cashback: ${Math.round(transaction.cashbackAmount).toLocaleString('vi-VN')}đ`,
      `🪙 +${coins} hạt gạo đã cộng vào tài khoản`,
      ``,
      `👉 Xem tại vunven.vn/dashboard/orders`,
    ].join('\n');
    this.notificationsService
      .sendPushNotification(transaction.userId, notifMessage, 'Markdown')
      .catch(() => {});
    this.notificationsService
      .sendCashbackNotification(
        transaction.userId,
        transaction.cashbackAmount,
        'approved',
      )
      .catch(() => {});

    // Step 4: Referral commission (non-critical)
    this.referralService
      .processReferralCommission(
        transaction.userId,
        transactionId,
        transaction.cashbackAmount,
      )
      .catch((err) =>
        this.logger.warn(
          `Referral commission failed for tx ${transactionId}: ${err.message}`,
        ),
      );

    // Return updated transaction
    const updated =
      await this.cashbackRepository.findTransactionById(transactionId);
    return updated!;
  }

  /**
   * Reject transaction (admin)
   */
  async rejectTransaction(
    transactionId: number,
    reason: string,
  ): Promise<CashbackTransaction> {
    const transaction =
      await this.cashbackRepository.findTransactionById(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (
      transaction.status === TransactionStatus.APPROVED ||
      transaction.status === TransactionStatus.PAID
    ) {
      throw new BadRequestException('Cannot reject approved/paid transaction');
    }

    const updated = await this.cashbackRepository.updateTransactionStatus(
      transactionId,
      TransactionStatus.REJECTED,
      { rejectedDate: new Date(), rejectionReason: reason },
    );

    return updated!;
  }

  /**
   * Revoke approved transaction (admin)
   * Deducts hạt gạo back from user and sets status to rejected
   */
  async revokeTransaction(
    transactionId: number,
    reason: string,
  ): Promise<CashbackTransaction> {
    const transaction =
      await this.cashbackRepository.findTransactionById(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.status !== TransactionStatus.APPROVED) {
      throw new BadRequestException('Chỉ có thể thu hồi giao dịch đã duyệt');
    }

    // Calculate hạt gạo to deduct (reverse of convertCashbackToCoins)
    const config = await this.coinsService.getConfig();
    const coinsToDeduct = Math.floor(
      transaction.cashbackAmount / Number(config.cashbackRate),
    );

    if (coinsToDeduct > 0) {
      try {
        await this.coinsService.deductCoins(transaction.userId, {
          coins: coinsToDeduct,
          reason: `Thu hồi hạt gạo từ giao dịch #${transaction.orderId || transactionId}: ${reason}`,
        });
        this.logger.log(
          `Revoked ${coinsToDeduct} hạt gạo from user ${transaction.userId} for transaction ${transactionId}`,
        );
      } catch (err) {
        this.logger.warn(
          `Could not deduct coins for revoke (user may have spent): ${err.message}`,
        );
        // Still proceed with status change even if deduction fails (insufficient balance)
      }
    }

    // Remove cashback conversion record so re-approve is possible
    try {
      await this.coinsService.removeCashbackConversion(
        transactionId.toString(),
      );
    } catch (err) {
      this.logger.warn(
        `Could not remove cashback conversion record: ${err.message}`,
      );
    }

    const updated = await this.cashbackRepository.updateTransactionStatus(
      transactionId,
      TransactionStatus.REJECTED,
      { rejectedDate: new Date(), rejectionReason: `[Thu hồi] ${reason}` },
    );

    return updated!;
  }

  /**
   * Calculate cashback amount using rank-based weighted random %
   */
  private async calculateCashback(
    userId: number,
    orderAmount: number,
    rate: number,
    type: CashbackType,
    maxCashback: number | null,
  ): Promise<number> {
    // Calculate base cashback from offer rate
    let baseCashback: number;
    if (type === CashbackType.PERCENTAGE) {
      baseCashback = (orderAmount * rate) / 100;
    } else {
      baseCashback = rate; // Fixed amount
    }

    // Get user's rank và tính cashback % theo rank (giống Shopee/AccessTrade)
    let userRankPercent = 25; // Default 25% nếu không có userId
    try {
      const user = await this.usersService.findById(userId);
      if (user) {
        const rankConfig = await this.rankConfigService.getRankByOrders(
          user.totalOrders || 0,
        );
        userRankPercent =
          this.rankConfigService.calculateWeightedCashback(rankConfig);
        this.logger.log(
          `[Cashback] User ${userId} rank ${rankConfig.code}: ${userRankPercent}%`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Failed to get user rank for ${userId}, using default 25%`,
      );
    }

    // Apply rank-based user rate
    let cashback = baseCashback * (userRankPercent / 100);

    // Apply max cashback limit if set
    if (maxCashback && cashback > maxCashback) {
      cashback = maxCashback;
    }

    return Math.round(cashback * 100) / 100; // Round to 2 decimal places
  }
}
