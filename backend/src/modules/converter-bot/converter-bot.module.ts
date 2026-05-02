import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConverterBotController } from './converter-bot.controller';
import { ConverterBotService } from './converter-bot.service';
import { AuthModule } from '@modules/auth/auth.module';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { User } from '@modules/users/entities/user.entity';
import { StaffPermission } from '@modules/users/entities/staff-permission.entity';
import { ApiKeyGuard } from '@modules/url-shortener/guards/api-key.guard';

/**
 * Converter Bot Module
 * Telegram Bot #3 — Staff Link Converter Bot
 * Token: CONVERTER_BOT_TOKEN
 *
 * Cho phép staff chuyển đổi link Shopee → affiliate link trong group Telegram.
 * Admin (Telegram ID: 8057263706) cấp quyền qua /grant command.
 * Staff tự liên kết bằng /register email.
 */
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([User, StaffPermission]),
    forwardRef(() => AuthModule),
    forwardRef(() => ShopeeModule),
    forwardRef(() => AccessTradeModule),
    forwardRef(() => UrlShortenerModule),
  ],
  controllers: [ConverterBotController],
  providers: [ConverterBotService, ApiKeyGuard],
  exports: [ConverterBotService],
})
export class ConverterBotModule {}
