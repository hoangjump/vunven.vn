import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RewardsController } from './rewards.controller';
import { RewardsService } from './rewards.service';
import { RewardsRepository } from './rewards.repository';
import { Reward, RewardRedemption } from './entities';
import { CoinsModule } from '../coins/coins.module';

/**
 * Rewards Module
 * Handles voucher/gift redemption with coins
 *
 * Features:
 * - List available rewards
 * - Redeem rewards using coins
 * - Track redemption history
 * - Admin reward management
 */
@Module({
  imports: [TypeOrmModule.forFeature([Reward, RewardRedemption]), CoinsModule],
  controllers: [RewardsController],
  providers: [RewardsService, RewardsRepository],
  exports: [RewardsService],
})
export class RewardsModule {}
