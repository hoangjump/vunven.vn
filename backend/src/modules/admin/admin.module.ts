import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AdminService } from './admin.service';
import { AdminAuditService } from './admin-audit.service';
import { AdminController } from './admin.controller';
import { Admin } from './entities/admin.entity';
import { AdminAuditLog } from './entities/admin-audit-log.entity';
import { User } from '@modules/users/entities/user.entity';
import { CashbackTransaction } from '@modules/cashback/entities/cashback-transaction.entity';
import { WithdrawalRequest } from '@modules/withdrawal/entities/withdrawal-request.entity';
import { Merchant } from '@modules/merchants/entities/merchant.entity';
import { ShopeeOrder } from '@modules/shopee/entities/shopee-order.entity';
import { CashbackModule } from '@modules/cashback/cashback.module';
import { WithdrawalModule } from '@modules/withdrawal/withdrawal.module';
import { BankAccountsModule } from '@modules/bank-accounts/bank-accounts.module';
import { MediaModule } from '@modules/media/media.module';
import { AuthModule } from '@modules/auth/auth.module';

/**
 * Admin Module
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Admin,
      AdminAuditLog,
      User,
      CashbackTransaction,
      WithdrawalRequest,
      Merchant,
      ShopeeOrder,
    ]),
    ConfigModule,
    CashbackModule,
    WithdrawalModule,
    BankAccountsModule,
    MediaModule,
    AuthModule,
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminAuditService],
  exports: [AdminService, AdminAuditService],
})
export class AdminModule {}
