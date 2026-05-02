import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TelegramBotController } from './telegram-bot.controller';
import { TelegramBotService } from './telegram-bot.service';
import { TelegramOpsService } from './telegram-ops.service';
import { ApnsPushService } from './apns-push.service';
import { TelegramBotRepository } from './telegram-bot.repository';
import {
  TelegramLinkCode,
  TelegramOpsDraft,
  TelegramOpsDraftMedia,
  TelegramOpsStaffLink,
} from './entities';
import { StaffPermission } from '@modules/users/entities/staff-permission.entity';
import { User } from '@modules/users/entities/user.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { ChatbotModule } from '@modules/chatbot/chatbot.module';
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { SocialFeedModule } from '@modules/social-feed/social-feed.module';
import { AnnouncementsModule } from '@modules/announcements/announcements.module';
import { AdminModule } from '@modules/admin/admin.module';

/**
 * Telegram Bot Module
 * Handles Telegram bot integration and link codes
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelegramLinkCode,
      TelegramOpsStaffLink,
      TelegramOpsDraft,
      TelegramOpsDraftMedia,
      StaffPermission,
      User,
      UserDevice,
      UserNotification,
    ]),
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '1h'),
        },
      }),
    }),
    forwardRef(() => ChatbotModule),
    forwardRef(() => AuthModule),
    forwardRef(() => UsersModule),
    forwardRef(() => ShopeeModule),
    forwardRef(() => UrlShortenerModule),
    SocialFeedModule,
    AnnouncementsModule,
    AdminModule,
  ],
  controllers: [TelegramBotController],
  providers: [TelegramBotService, TelegramOpsService, ApnsPushService, TelegramBotRepository],
  exports: [TelegramBotService, TelegramOpsService, TelegramBotRepository],
})
export class TelegramBotModule {}
