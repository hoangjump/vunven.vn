import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VideoBotController } from './video-bot.controller';
import { VideoBotService } from './video-bot.service';

/**
 * Video Bot Module
 * Telegram Bot #5 — Video Downloader (Shopee & TikTok)
 *
 * No DB entities needed — stateless video download service
 */
@Module({
  imports: [ConfigModule],
  controllers: [VideoBotController],
  providers: [VideoBotService],
  exports: [VideoBotService],
})
export class VideoBotModule {}
