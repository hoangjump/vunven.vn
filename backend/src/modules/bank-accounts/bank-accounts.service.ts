import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { BankAccountRepository } from './bank-accounts.repository';
import { BankAccount } from './entities/bank-account.entity';
import { CreateBankAccountDto, UpdateBankAccountDto } from './dto';

/**
 * Bank Account Service
 * Handles business logic for bank accounts
 */
@Injectable()
export class BankAccountsService {
  private readonly MAX_ACCOUNTS_PER_USER = 5;

  constructor(private readonly bankAccountRepository: BankAccountRepository) {}

  /**
   * Get all bank accounts for a user
   */
  async getByUserId(userId: number): Promise<BankAccount[]> {
    return this.bankAccountRepository.findByUserId(userId);
  }

  /**
   * Get a specific bank account by ID
   */
  async getById(bankAccountId: number, userId: number): Promise<BankAccount> {
    const account = await this.bankAccountRepository.findByIdAndUserId(
      bankAccountId,
      userId,
    );
    if (!account) {
      throw new NotFoundException('Bank account not found');
    }
    return account;
  }

  /**
   * Get default bank account for a user
   */
  async getDefaultByUserId(userId: number): Promise<BankAccount | null> {
    return this.bankAccountRepository.findDefaultByUserId(userId);
  }

  /**
   * Create a new bank account
   */
  async create(
    userId: number,
    dto: CreateBankAccountDto,
  ): Promise<BankAccount> {
    // Check max accounts limit
    const count = await this.bankAccountRepository.countByUserId(userId);
    if (count >= this.MAX_ACCOUNTS_PER_USER) {
      throw new BadRequestException(
        `Maximum ${this.MAX_ACCOUNTS_PER_USER} bank accounts allowed per user`,
      );
    }

    // Check for duplicate
    const exists = await this.bankAccountRepository.existsByUserAndAccount(
      userId,
      dto.bankCode,
      dto.accountNumber,
    );
    if (exists) {
      throw new BadRequestException('This bank account already exists');
    }

    // If this is the first account, make it default
    const isFirstAccount = count === 0;
    const isDefault = dto.isDefault ?? isFirstAccount;

    const account = await this.bankAccountRepository.create({
      userId,
      bankCode: dto.bankCode,
      bankName: dto.bankName,
      bankShortName: dto.bankShortName,
      bankLogo: dto.bankLogo || null,
      accountNumber: dto.accountNumber,
      accountHolderName: dto.accountHolderName.toUpperCase(),
      isDefault,
      isVerified: false,
    });

    // If set as default, update others
    if (isDefault && !isFirstAccount) {
      await this.bankAccountRepository.setDefault(
        account.bankAccountId,
        userId,
      );
    }

    return account;
  }

  /**
   * Update a bank account
   */
  async update(
    bankAccountId: number,
    userId: number,
    dto: UpdateBankAccountDto,
  ): Promise<BankAccount> {
    const account = await this.getById(bankAccountId, userId);

    // If changing account number or bank, check for duplicates
    if (dto.accountNumber || dto.bankCode) {
      const newBankCode = dto.bankCode || account.bankCode;
      const newAccountNumber = dto.accountNumber || account.accountNumber;

      if (
        newBankCode !== account.bankCode ||
        newAccountNumber !== account.accountNumber
      ) {
        const exists = await this.bankAccountRepository.existsByUserAndAccount(
          userId,
          newBankCode,
          newAccountNumber,
        );
        if (exists) {
          throw new BadRequestException('This bank account already exists');
        }
      }
    }

    // Build update data
    const updateData: Partial<BankAccount> = {};
    if (dto.bankCode) updateData.bankCode = dto.bankCode;
    if (dto.bankName) updateData.bankName = dto.bankName;
    if (dto.bankShortName) updateData.bankShortName = dto.bankShortName;
    if (dto.bankLogo !== undefined) updateData.bankLogo = dto.bankLogo || null;
    if (dto.accountNumber) updateData.accountNumber = dto.accountNumber;
    if (dto.accountHolderName)
      updateData.accountHolderName = dto.accountHolderName.toUpperCase();

    const updated = await this.bankAccountRepository.update(
      bankAccountId,
      updateData,
    );

    // Handle default flag separately
    if (dto.isDefault === true) {
      await this.bankAccountRepository.setDefault(bankAccountId, userId);
      updated.isDefault = true;
    }

    return updated;
  }

  /**
   * Delete a bank account
   */
  async delete(bankAccountId: number, userId: number): Promise<void> {
    const account = await this.getById(bankAccountId, userId);

    // If deleting default account, set another one as default
    if (account.isDefault) {
      const accounts = await this.bankAccountRepository.findByUserId(userId);
      const otherAccount = accounts.find(
        (a) => a.bankAccountId !== bankAccountId,
      );
      if (otherAccount) {
        await this.bankAccountRepository.setDefault(
          otherAccount.bankAccountId,
          userId,
        );
      }
    }

    await this.bankAccountRepository.delete(bankAccountId);
  }

  /**
   * Set a bank account as default
   */
  async setDefault(
    bankAccountId: number,
    userId: number,
  ): Promise<BankAccount> {
    await this.getById(bankAccountId, userId); // Verify ownership
    await this.bankAccountRepository.setDefault(bankAccountId, userId);
    return this.getById(bankAccountId, userId);
  }
}
