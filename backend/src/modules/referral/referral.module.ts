import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReferralService } from './referral.service';
import { ReferralTierService } from './referral-tier.service';
import { ReferralController } from './referral.controller';
import { ReferralEarning } from './entities/referral-earning.entity';
import {
  ReferralTier,
  UserReferralTier,
} from './entities/referral-tier.entity';
import { UsersModule } from '@modules/users/users.module';
import { CoinsModule } from '@modules/coins/coins.module';

/**
 * Referral Module
 * Provides referral system services + tier management
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ReferralEarning, ReferralTier, UserReferralTier]),
    UsersModule,
    CoinsModule,
  ],
  controllers: [ReferralController],
  providers: [ReferralService, ReferralTierService],
  exports: [ReferralService, ReferralTierService],
})
export class ReferralModule {}
