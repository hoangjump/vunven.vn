import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WithdrawalService } from './withdrawal.service';
import { WithdrawalController } from './withdrawal.controller';
import { WithdrawalRepository } from './withdrawal.repository';
import { WithdrawalRequest } from './entities/withdrawal-request.entity';
import { UsersModule } from '@modules/users/users.module';
import { CoinsModule } from '@modules/coins/coins.module';
import { BankAccountsModule } from '@modules/bank-accounts/bank-accounts.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';

/**
 * Withdrawal Module
 * Provides withdrawal request services
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([WithdrawalRequest]),
    UsersModule,
    forwardRef(() => CoinsModule),
    BankAccountsModule,
    PlatformConfigModule,
    NotificationsModule,
  ],
  controllers: [WithdrawalController],
  providers: [WithdrawalService, WithdrawalRepository],
  exports: [WithdrawalService, WithdrawalRepository],
})
export class WithdrawalModule {}
