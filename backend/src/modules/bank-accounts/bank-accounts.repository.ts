import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BankAccount } from './entities/bank-account.entity';

/**
 * Bank Account Repository
 * Handles database operations for bank accounts
 */
@Injectable()
export class BankAccountRepository {
  constructor(
    @InjectRepository(BankAccount)
    private readonly repository: Repository<BankAccount>,
  ) {}

  /**
   * Find all bank accounts for a user
   */
  async findByUserId(userId: number): Promise<BankAccount[]> {
    return this.repository.find({
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'DESC' },
    });
  }

  /**
   * Find bank account by ID
   */
  async findById(bankAccountId: number): Promise<BankAccount | null> {
    return this.repository.findOne({ where: { bankAccountId } });
  }

  /**
   * Find bank account by ID and user ID (for security)
   */
  async findByIdAndUserId(
    bankAccountId: number,
    userId: number,
  ): Promise<BankAccount | null> {
    return this.repository.findOne({ where: { bankAccountId, userId } });
  }

  /**
   * Find default bank account for a user
   */
  async findDefaultByUserId(userId: number): Promise<BankAccount | null> {
    return this.repository.findOne({
      where: { userId, isDefault: true },
    });
  }

  /**
   * Create a new bank account
   */
  async create(data: Partial<BankAccount>): Promise<BankAccount> {
    const bankAccount = this.repository.create(data);
    return this.repository.save(bankAccount);
  }

  /**
   * Update a bank account
   */
  async update(
    bankAccountId: number,
    data: Partial<BankAccount>,
  ): Promise<BankAccount> {
    await this.repository.update(bankAccountId, data);
    return this.findById(bankAccountId);
  }

  /**
   * Delete a bank account
   */
  async delete(bankAccountId: number): Promise<void> {
    await this.repository.delete(bankAccountId);
  }

  /**
   * Set a bank account as default (and unset others)
   */
  async setDefault(bankAccountId: number, userId: number): Promise<void> {
    // First unset all defaults for this user
    await this.repository.update({ userId }, { isDefault: false });
    // Then set the specified one as default
    await this.repository.update(bankAccountId, { isDefault: true });
  }

  /**
   * Count bank accounts for a user
   */
  async countByUserId(userId: number): Promise<number> {
    return this.repository.count({ where: { userId } });
  }

  /**
   * Check if user has a specific bank account (by account number and bank code)
   */
  async existsByUserAndAccount(
    userId: number,
    bankCode: string,
    accountNumber: string,
  ): Promise<boolean> {
    const count = await this.repository.count({
      where: { userId, bankCode, accountNumber },
    });
    return count > 0;
  }
}
