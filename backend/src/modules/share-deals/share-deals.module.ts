import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShareDealsController } from './share-deals.controller';
import { ShareDealsAdminController } from './share-deals-admin.controller';
import { ShareDealsPublicController } from './share-deals-public.controller';
import { ShareDealsService } from './share-deals.service';
import { ShareDealsRepository } from './share-deals.repository';
import { FraudCheckService } from './fraud-check.service';
import {
  ShareDeal,
  ShareDealConversion,
  ShareDealLeaderboard,
} from './entities';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UsersModule } from '@modules/users/users.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { CoinsModule } from '@modules/coins/coins.module';
import { UrlClickLog } from '@modules/url-shortener/entities/url-click-log.entity';
import { User } from '@modules/users/entities/user.entity';
import { PlatformConfig } from '@modules/platform-config/entities/platform-config.entity';

/**
 * Share Deals Module
 * Handles the Share Deal feature for earning bonus by sharing product links
 *
 * Features:
 * - Create share links with unique tracking code (subId3)
 * - Anti-cheating fraud detection
 * - Conversion tracking and bonus calculation
 * - Monthly leaderboard
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShareDeal,
      ShareDealConversion,
      ShareDealLeaderboard,
      UrlClickLog,
      User,
      PlatformConfig,
    ]),
    forwardRef(() => UrlShortenerModule),
    forwardRef(() => ShopeeModule),
    forwardRef(() => PlatformConfigModule),
    forwardRef(() => CoinsModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [
    ShareDealsPublicController,
    ShareDealsController,
    ShareDealsAdminController,
  ],
  providers: [ShareDealsService, ShareDealsRepository, FraudCheckService],
  exports: [ShareDealsService, ShareDealsRepository, FraudCheckService],
})
export class ShareDealsModule {}
