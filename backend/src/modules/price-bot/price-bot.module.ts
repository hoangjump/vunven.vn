import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PriceBotController } from './price-bot.controller';
import { PriceBotService } from './price-bot.service';
import { ProductPriceHistoryController } from './product-price-history.controller';
import { ProductPriceHistoryService } from './product-price-history.service';
import { PriceAlertController } from './price-alert.controller';
import { PriceAlertService } from './price-alert.service';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import { PriceAlert } from './entities/price-alert.entity';
import { AuthModule } from '@modules/auth/auth.module';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';

/**
 * Price Bot Module
 * Telegram Bot #4 — Price History + Affiliate Link Bot
 * + Product Price History persistence
 * + Price Alerts
 * Token: PRICE_BOT_TOKEN
 */
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([ProductPriceHistory, PriceAlert]),
    forwardRef(() => AuthModule),
    forwardRef(() => ShopeeModule),
    forwardRef(() => UrlShortenerModule),
    NotificationsModule,
  ],
  controllers: [
    PriceBotController,
    ProductPriceHistoryController,
    PriceAlertController,
  ],
  providers: [PriceBotService, ProductPriceHistoryService, PriceAlertService],
  exports: [PriceBotService, ProductPriceHistoryService, PriceAlertService],
})
export class PriceBotModule {}
