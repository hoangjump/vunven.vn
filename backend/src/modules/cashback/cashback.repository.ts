import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, MoreThan, LessThan, And } from 'typeorm';
import { CashbackOffer } from './entities/cashback-offer.entity';
import { CashbackTransaction } from './entities/cashback-transaction.entity';
import { TransactionStatus } from '@common/interfaces';

/**
 * Cashback Repository
 * Database operations for cashback offers and transactions
 */
@Injectable()
export class CashbackRepository {
  constructor(
    @InjectRepository(CashbackOffer)
    private readonly offerRepository: Repository<CashbackOffer>,
    @InjectRepository(CashbackTransaction)
    private readonly transactionRepository: Repository<CashbackTransaction>,
  ) {}

  // ========== OFFERS ==========

  /**
   * Find all active offers
   */
  async findActiveOffers(
    page: number,
    limit: number,
    merchantId?: number,
  ): Promise<{ offers: CashbackOffer[]; total: number }> {
    const now = new Date();
    const where: FindOptionsWhere<CashbackOffer> = {
      isActive: true,
      startDate: LessThan(now),
      endDate: MoreThan(now),
    };

    if (merchantId) {
      where.merchantId = merchantId;
    }

    const [offers, total] = await this.offerRepository.findAndCount({
      where,
      relations: ['merchant'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { offers, total };
  }

  /**
   * Find offer by ID
   */
  async findOfferById(offerId: number): Promise<CashbackOffer | null> {
    return this.offerRepository.findOne({
      where: { offerId },
      relations: ['merchant'],
    });
  }

  /**
   * Find offers by merchant
   */
  async findOffersByMerchant(merchantId: number): Promise<CashbackOffer[]> {
    const now = new Date();
    return this.offerRepository.find({
      where: {
        merchantId,
        isActive: true,
        startDate: LessThan(now),
        endDate: MoreThan(now),
      },
      order: { cashbackRate: 'DESC' },
    });
  }

  // ========== TRANSACTIONS ==========

  /**
   * Create transaction
   */
  async createTransaction(
    transactionData: Partial<CashbackTransaction>,
  ): Promise<CashbackTransaction> {
    const transaction = this.transactionRepository.create(transactionData);
    return this.transactionRepository.save(transaction);
  }

  /**
   * Find transaction by ID
   */
  async findTransactionById(
    transactionId: number,
  ): Promise<CashbackTransaction | null> {
    return this.transactionRepository.findOne({
      where: { transactionId },
      relations: ['user', 'merchant', 'click'],
    });
  }

  /**
   * Find user transactions
   */
  async findUserTransactions(
    userId: number,
    page: number,
    limit: number,
    status?: TransactionStatus,
  ): Promise<{ transactions: CashbackTransaction[]; total: number }> {
    const where: FindOptionsWhere<CashbackTransaction> = { userId };
    if (status) {
      where.status = status;
    }

    const [transactions, total] = await this.transactionRepository.findAndCount(
      {
        where,
        relations: ['merchant'],
        skip: (page - 1) * limit,
        take: limit,
        order: { purchaseDate: 'DESC', createdAt: 'DESC' },
      },
    );

    return { transactions, total };
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(
    transactionId: number,
    status: TransactionStatus,
    additionalData?: Partial<CashbackTransaction>,
  ): Promise<CashbackTransaction | null> {
    await this.transactionRepository.update(transactionId, {
      status,
      ...additionalData,
    });
    return this.findTransactionById(transactionId);
  }

  /**
   * Get user's total cashback by status
   */
  async getUserCashbackSummary(userId: number): Promise<{
    pending: number;
    confirmed: number;
    approved: number;
    total: number;
  }> {
    const result = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('SUM(t.cashback_amount)', 'total')
      .where('t.user_id = :userId', { userId })
      .groupBy('t.status')
      .getRawMany();

    const summary = {
      pending: 0,
      confirmed: 0,
      approved: 0,
      total: 0,
    };

    result.forEach((row) => {
      const amount = parseFloat(row.total) || 0;
      switch (row.status) {
        case TransactionStatus.PENDING:
          summary.pending = amount;
          break;
        case TransactionStatus.CONFIRMED:
          summary.confirmed = amount;
          break;
        case TransactionStatus.APPROVED:
        case TransactionStatus.PAID:
          summary.approved += amount;
          break;
      }
      summary.total += amount;
    });

    return summary;
  }
}
