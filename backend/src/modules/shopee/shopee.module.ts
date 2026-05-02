import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShopeeService } from './shopee.service';
import { ShopeeController } from './shopee.controller';
import { ShopeeUserController } from './shopee-user.controller';
import { PublicShopeeController } from './public-shopee.controller';
import { FacebookRedirectController } from './facebook-redirect.controller';
import { ShopeeConfig } from './entities/shopee-config.entity';
import { ShopeeOrder } from './entities/shopee-order.entity';
import { User } from '../users/entities/user.entity';
import { CashbackTransaction } from '../cashback/entities/cashback-transaction.entity';
import { Collection } from '../collections/entities/collection.entity';
import { UrlClickLog } from '../url-shortener/entities/url-click-log.entity';
import { ProductPriceHistory } from '../price-bot/entities/product-price-history.entity';
import { ProductPriceHistoryService } from '../price-bot/product-price-history.service';
import { PlatformConfigModule } from '../platform-config/platform-config.module';
import { UrlShortenerModule } from '../url-shortener/url-shortener.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CoinsModule } from '../coins/coins.module';
import {
  ShopeeAlertService,
  ShopeeConfigService,
  ShopeeHealthService,
  ShopeeLinkService,
  ShopeeOrderSyncService,
  ShopeePriceService,
  ShopeeQueryService,
  ShopeeTestService,
} from './services';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShopeeConfig,
      ShopeeOrder,
      User,
      CashbackTransaction,
      Collection,
      UrlClickLog,
      ProductPriceHistory,
    ]),
    forwardRef(() => PlatformConfigModule),
    UrlShortenerModule,
    NotificationsModule,
    CoinsModule,
  ],
  controllers: [
    ShopeeController,
    ShopeeUserController,
    PublicShopeeController,
    FacebookRedirectController,
  ],
  providers: [
    ShopeeService,
    ShopeeAlertService,
    ShopeeConfigService,
    ShopeeHealthService,
    ShopeeLinkService,
    ShopeeOrderSyncService,
    ShopeePriceService,
    ShopeeQueryService,
    ShopeeTestService,
    ProductPriceHistoryService,
  ],
  exports: [ShopeeService],
})
export class ShopeeModule {}
