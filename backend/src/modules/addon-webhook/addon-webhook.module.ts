import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ContentLinkModule } from '@common/services/content-link.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { AddonWebhookController } from './addon-webhook.controller';
import { AddonWebhookService } from './addon-webhook.service';
import { AddonMessage } from './entities/addon-message.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AddonMessage]),
    ConfigModule,
    ContentLinkModule,
    AccessTradeModule,
    UrlShortenerModule,
  ],
  controllers: [AddonWebhookController],
  providers: [AddonWebhookService],
  exports: [AddonWebhookService],
})
export class AddonWebhookModule {}
