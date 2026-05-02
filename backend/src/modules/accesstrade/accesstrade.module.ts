import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessTradeService } from './accesstrade.service';
import {
  AccessTradeController,
  TikTokShopController,
  LazadaController,
  CoffeeBrandController,
  CouponController,
  UserAccessTradeController,
  AccessTradeCampaignLinksController,
} from './accesstrade.controller';
import { AccessTradeConfig } from './entities/accesstrade-config.entity';
import { AccessTradeConversion } from './entities/accesstrade-conversion.entity';
import { AccessTradeCampaignLink } from './entities/accesstrade-campaign-link.entity';
import { User } from '../users/entities/user.entity';
import { CashbackTransaction } from '../cashback/entities/cashback-transaction.entity';
import { PlatformConfigModule } from '../platform-config/platform-config.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CoinsModule } from '../coins/coins.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccessTradeConfig,
      AccessTradeConversion,
      AccessTradeCampaignLink,
      User,
      CashbackTransaction,
    ]),
    forwardRef(() => PlatformConfigModule),
    NotificationsModule,
    CoinsModule,
  ],
  controllers: [
    AccessTradeController,
    TikTokShopController,
    LazadaController,
    AccessTradeCampaignLinksController,
    CoffeeBrandController,
    CouponController,
    UserAccessTradeController,
  ],
  providers: [AccessTradeService],
  exports: [AccessTradeService],
})
export class AccessTradeModule {}
