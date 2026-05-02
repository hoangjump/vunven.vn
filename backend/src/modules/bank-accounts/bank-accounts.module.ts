import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BankAccount } from './entities/bank-account.entity';
import { BankAccountsController } from './bank-accounts.controller';
import { BankAccountsService } from './bank-accounts.service';
import { BankAccountRepository } from './bank-accounts.repository';

/**
 * Bank Accounts Module
 * Handles user bank accounts for withdrawal
 */
@Module({
  imports: [TypeOrmModule.forFeature([BankAccount])],
  controllers: [BankAccountsController],
  providers: [BankAccountsService, BankAccountRepository],
  exports: [BankAccountsService, BankAccountRepository],
})
export class BankAccountsModule {}
