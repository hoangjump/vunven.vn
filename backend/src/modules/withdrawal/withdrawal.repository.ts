import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { WithdrawalRequest } from './entities/withdrawal-request.entity';
import { WithdrawalStatus } from '@common/interfaces';
import { BrandContextService } from '@common/brand';

/**
 * Withdrawal Repository
 * Database operations for withdrawal requests
 */
@Injectable()
export class WithdrawalRepository {
  constructor(
    @InjectRepository(WithdrawalRequest)
    private readonly withdrawalRepository: Repository<WithdrawalRequest>,
    private readonly brandContext: BrandContextService,
  ) {}

  /**
   * Create withdrawal request
   */
  async create(
    withdrawalData: Partial<WithdrawalRequest>,
  ): Promise<WithdrawalRequest> {
    const withdrawal = this.withdrawalRepository.create(withdrawalData);
    return this.withdrawalRepository.save(withdrawal);
  }

  /**
   * Find by ID
   */
  async findById(withdrawalId: number): Promise<WithdrawalRequest | null> {
    return this.withdrawalRepository.findOne({
      where: { withdrawalId },
      relations: ['user'],
    });
  }

  /**
   * Find user withdrawals
   */
  async findByUserId(
    userId: number,
    page: number,
    limit: number,
    status?: WithdrawalStatus,
  ): Promise<{ withdrawals: WithdrawalRequest[]; total: number }> {
    const where: FindOptionsWhere<WithdrawalRequest> = {
      userId,
      brand: this.brandContext.brandId,
    };
    if (status) {
      where.status = status;
    }

    const [withdrawals, total] = await this.withdrawalRepository.findAndCount({
      where,
      skip: (page - 1) * limit,
      take: limit,
      order: { requestedAt: 'DESC' },
    });

    return { withdrawals, total };
  }

  /**
   * Find all withdrawals (admin)
   */
  async findAll(
    page: number,
    limit: number,
    status?: WithdrawalStatus,
  ): Promise<{ withdrawals: WithdrawalRequest[]; total: number }> {
    const where: FindOptionsWhere<WithdrawalRequest> = {};
    if (status) {
      where.status = status;
    }

    const [withdrawals, total] = await this.withdrawalRepository.findAndCount({
      where,
      relations: ['user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { requestedAt: 'DESC' },
    });

    return { withdrawals, total };
  }

  /**
   * Update withdrawal status
   */
  async updateStatus(
    withdrawalId: number,
    status: WithdrawalStatus,
    additionalData?: Partial<WithdrawalRequest>,
  ): Promise<WithdrawalRequest | null> {
    await this.withdrawalRepository.update(withdrawalId, {
      status,
      ...additionalData,
    });
    return this.findById(withdrawalId);
  }

  /**
   * Check if user has pending withdrawal
   */
  async hasPendingWithdrawal(userId: number): Promise<boolean> {
    const count = await this.withdrawalRepository.count({
      where: {
        userId,
        brand: this.brandContext.brandId,
        status: WithdrawalStatus.PENDING,
      },
    });
    return count > 0;
  }

  /**
   * Get total withdrawn amount (VNĐ) since a given date
   * Counts PENDING + PROCESSING + COMPLETED (not REJECTED)
   */
  async getTotalWithdrawnSince(userId: number, since: Date): Promise<number> {
    const result = await this.withdrawalRepository
      .createQueryBuilder('w')
      .select('COALESCE(SUM(w.amount), 0)', 'total')
      .where('w.user_id = :userId', { userId })
      .andWhere('w.brand = :brand', { brand: this.brandContext.brandId })
      .andWhere('w.requested_at >= :since', { since })
      .andWhere('w.status != :rejected', {
        rejected: WithdrawalStatus.REJECTED,
      })
      .getRawOne();
    return Number(result?.total || 0);
  }
}
