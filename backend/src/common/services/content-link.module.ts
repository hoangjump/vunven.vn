import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ContentLinkService } from './content-link.service';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';

/**
 * Content Link Module
 * Provides link processing for social feed & chat content
 * - Shopee links → affiliate + rút gọn vunven.vn/s/xxx
 * - TikTok/Lazada links → AccessTrade affiliate + rút gọn vunven.vn/s/xxx
 * - Other links → blocked
 */
@Module({
  imports: [UrlShortenerModule, ConfigModule, AccessTradeModule],
  providers: [ContentLinkService],
  exports: [ContentLinkService],
})
export class ContentLinkModule {}
