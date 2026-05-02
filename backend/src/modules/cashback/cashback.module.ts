import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashbackService } from './cashback.service';
import { CashbackController } from './cashback.controller';
import { CashbackRepository } from './cashback.repository';
import { CashbackOffer, CashbackTransaction } from './entities';
import { TrackingModule } from '@modules/tracking/tracking.module';
import { UsersModule } from '@modules/users/users.module';
import { ReferralModule } from '@modules/referral/referral.module';
import { CoinsModule } from '@modules/coins/coins.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';

/**
 * Cashback Module
 * Provides cashback offers and transaction services
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([CashbackOffer, CashbackTransaction]),
    forwardRef(() => TrackingModule),
    forwardRef(() => ReferralModule),
    UsersModule,
    CoinsModule,
    NotificationsModule,
    forwardRef(() => PlatformConfigModule),
  ],
  controllers: [CashbackController],
  providers: [CashbackService, CashbackRepository],
  exports: [CashbackService, CashbackRepository],
})
export class CashbackModule {}
