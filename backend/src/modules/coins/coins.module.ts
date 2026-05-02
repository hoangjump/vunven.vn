import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoinsController } from './coins.controller';
import { CoinsService } from './coins.service';
import { CoinsRepository } from './coins.repository';
import { CoinConfig, CoinTransaction } from './entities';
import { PlatformConfigModule } from '../platform-config/platform-config.module';

/**
 * Coins Module
 * Handles coin (hạt gạo) system functionality
 *
 * Features:
 * - Coin balance management
 * - Cashback to coins conversion
 * - Coin withdrawal
 * - Transaction history
 * - Admin configuration
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([CoinConfig, CoinTransaction]),
    forwardRef(() => PlatformConfigModule),
  ],
  controllers: [CoinsController],
  providers: [CoinsService, CoinsRepository],
  exports: [CoinsService, CoinsRepository],
})
export class CoinsModule {}
