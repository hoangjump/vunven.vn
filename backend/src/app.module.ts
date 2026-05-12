import 'dotenv/config';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { RedisModule } from '@nestjs-modules/ioredis';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

// Common interceptors
import { IdempotencyInterceptor } from '@common/interceptors';
import { AuditInterceptor } from '@modules/security/interceptors/audit.interceptor';
import { SecurityInterceptor } from '@modules/security/interceptors/security.interceptor';

// Global Cache Service
import { CacheModule } from '@common/services/cache.module';

// Global Email Service
import { EmailModule } from '@modules/email/email.module';

// Global Event Bus
import { EventBusModule } from '@common/events/event-bus.module';
import { BrandContextMiddleware, BrandContextModule } from '@common/brand';

// Core Modules
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';
import { MerchantsModule } from '@modules/merchants/merchants.module';
import { CategoriesModule } from '@modules/categories/categories.module';

// Feature Modules
import { TrackingModule } from '@modules/tracking/tracking.module';
import { CashbackModule } from '@modules/cashback/cashback.module';
import { WithdrawalModule } from '@modules/withdrawal/withdrawal.module';
import { ReferralModule } from '@modules/referral/referral.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { BankAccountsModule } from '@modules/bank-accounts/bank-accounts.module';

// Hạt gạo System Modules
import { CoinsModule } from '@modules/coins/coins.module';
import { RewardsModule } from '@modules/rewards/rewards.module';
import { GoalJarsModule } from '@modules/goal-jars/goal-jars.module';

// Chatbot Modules
import { FacebookAuthModule } from '@modules/facebook-auth/facebook-auth.module';
import { ChatbotModule } from '@modules/chatbot/chatbot.module';
import { MessengerBotModule } from '@modules/messenger-bot/messenger-bot.module';
import { TelegramBotModule } from '@modules/telegram-bot/telegram-bot.module';

// Social & Chat Modules
import { SocialFeedModule } from '@modules/social-feed/social-feed.module';
import { ChatZonesModule } from '@modules/chat-zones/chat-zones.module';

// Admin Module
import { AdminModule } from '@modules/admin/admin.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { CmsModule } from '@modules/cms/cms.module';

// Media Module (R2 + Sharp)
import { MediaModule } from '@modules/media/media.module';

// Platform-specific Modules
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';
import { LazadaModule } from '@modules/lazada/lazada.module';
import { TikiModule } from '@modules/tiki/tiki.module';

// External API (Shortcuts)
import { ShortcutModule } from '@modules/shortcut/shortcut.module';

// Chrome Extension API
import { ExtensionModule } from '@modules/extension/extension.module';

// Wrapped (Year in Review) Module
import { WrappedModule } from '@modules/wrapped/wrapped.module';

// Flash Deals Module (Piggi API proxy)
import { FlashDealsModule } from '@modules/flash-deals/flash-deals.module';

// Addon Webhook (Telegram monitor → VunVen)
import { AddonWebhookModule } from '@modules/addon-webhook/addon-webhook.module';

// Banners (carousel banners for iOS/web dashboard)
import { BannersModule } from '@modules/banners/banners.module';

// Events & Minigames Module (events.vunven.vn)
import { EventsModule } from '@modules/events/events.module';

// Daily Check-in (nhiệm vụ hàng ngày)
import { DailyCheckinModule } from '@modules/daily-checkin/daily-checkin.module';
import { MissionsModule } from '@modules/missions/missions.module';

// Order Claims (nhập đơn hạt gạo thưởng)
import { OrderClaimsModule } from '@modules/order-claims/order-claims.module';

// Collections (saved products + bộ sưu tập)
import { CollectionsModule } from '@modules/collections/collections.module';

// Announcements (thông báo admin)
import { AnnouncementsModule } from '@modules/announcements/announcements.module';

// Price Bot (Telegram Bot #4 — price history)
import { PriceBotModule } from '@modules/price-bot/price-bot.module';

// Converter Bot (Telegram Bot #3 — staff link converter)
import { ConverterBotModule } from '@modules/converter-bot/converter-bot.module';

// Video Bot (Telegram Bot #5 — video downloader)
import { VideoBotModule } from '@modules/video-bot/video-bot.module';

// Social Channels (quản lý kênh thông tin hệ sinh thái)
import { SocialChannelsModule } from '@modules/social-channels/social-channels.module';

// Support Tickets (hệ thống hỗ trợ)
import { SupportTicketsModule } from '@modules/support-tickets/support-tickets.module';

// User Devices (quản lý thiết bị + push token)
import { UserDevicesModule } from '@modules/user-devices/user-devices.module';

// Platform Coupons (mã giảm giá do admin quản lý)
import { CouponsModule } from '@modules/coupons/coupons.module';

// Security & MFA Modules
import { SecurityModule } from '@modules/security/security.module';
import { MfaModule } from '@modules/mfa/mfa.module';

// Payment Module (PayOS)
import { PaymentModule } from '@modules/payment/payment.module';

// Partner Module (tool.vunven.vn)
import { PartnerModule } from '@modules/partner/partner.module';

// Shopee Leaderboard (admin research)
import { ShopeeLeaderboardModule } from '@modules/shopee-leaderboard/shopee-leaderboard.module';

// Google Sheets Integration
import { GsheetsModule } from '@modules/gsheets/gsheets.module';
import { MobileExtensionsModule } from '@modules/mobile-extensions/mobile-extensions.module';
import { ModerationModule } from '@modules/moderation/moderation.module';
import { OpsModule } from '@modules/ops/ops.module';
import { isFeatureEnabled } from '@common/utils/runtime-flags';

// Health Check Controller
import { HealthController } from './health.controller';

// Database configuration
import { getDatabaseConfig } from './config/database.config';

const socialFeaturesEnabled = isFeatureEnabled('FEATURE_SOCIAL', true);
const wrappedFeatureEnabled = isFeatureEnabled('FEATURE_WRAPPED', true);
const eventsFeatureEnabled = isFeatureEnabled('FEATURE_EVENTS', true);

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    BrandContextModule,

    // Scheduler for auto sync
    ScheduleModule.forRoot(),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),

    // Redis for WebSocket and real-time features
    RedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
        const redisPort = configService.get<number>('REDIS_PORT', 6379);
        const redisPassword = configService.get<string>('REDIS_PASSWORD', '');
        const url = redisPassword
          ? `redis://:${redisPassword}@${redisHost}:${redisPort}`
          : `redis://${redisHost}:${redisPort}`;
        return { type: 'single' as const, url };
      },
    }),

    // Global Cache Service (wraps Redis — available in all modules)
    CacheModule,

    // Global Email Service (SMTP — works with any provider)
    EmailModule,

    // Global Event Bus (domain events — available in all modules)
    EventBusModule,

    // Core Modules
    AuthModule,
    UsersModule,
    ModerationModule,
    OpsModule,
    MerchantsModule,
    CategoriesModule,

    // Feature Modules
    TrackingModule,
    CashbackModule,
    WithdrawalModule,
    ReferralModule,
    NotificationsModule,
    UrlShortenerModule,
    BankAccountsModule,

    // Hạt gạo System Modules
    CoinsModule,
    RewardsModule,
    GoalJarsModule,

    // Chatbot Modules
    FacebookAuthModule,
    ChatbotModule,
    MessengerBotModule,
    TelegramBotModule,

    // Social & Chat Modules
    ...(socialFeaturesEnabled ? [SocialFeedModule, ChatZonesModule] : []),

    // Admin Module
    AdminModule,
    PlatformConfigModule,
    CmsModule,

    // Media Module
    MediaModule,

    // Platform-specific Modules
    ShopeeModule,
    AccessTradeModule,
    LazadaModule,
    TikiModule,

    // External API (Shortcuts)
    ShortcutModule,

    // Chrome Extension API
    ExtensionModule,

    // Wrapped (Year in Review) Module
    ...(wrappedFeatureEnabled ? [WrappedModule] : []),

    // Flash Deals Module
    FlashDealsModule,

    // Addon Webhook (Telegram monitor)
    AddonWebhookModule,

    // Banners (carousel)
    BannersModule,
    MobileExtensionsModule,

    // Events & Minigames Module
    ...(eventsFeatureEnabled ? [EventsModule] : []),
    DailyCheckinModule,
    MissionsModule,
    OrderClaimsModule,
    CollectionsModule,
    AnnouncementsModule,

    // Price Bot (Telegram Bot #4)
    PriceBotModule,

    // Converter Bot (Telegram Bot #3)
    ConverterBotModule,

    // Video Bot (Telegram Bot #5)
    VideoBotModule,

    // Social Channels (hệ sinh thái)
    ...(socialFeaturesEnabled ? [SocialChannelsModule] : []),

    // Support Tickets
    SupportTicketsModule,

    // User Devices
    UserDevicesModule,

    // Platform Coupons
    CouponsModule,

    // Security & MFA
    SecurityModule,
    MfaModule,

    // Payment (PayOS)
    PaymentModule,

    // Partner (tool.vunven.vn)
    PartnerModule,

    // Shopee Leaderboard (admin research)
    ShopeeLeaderboardModule,

    // Google Sheets Integration
    GsheetsModule,
  ],
  controllers: [HealthController],
  providers: [
    // SECURITY (H1): Apply rate limiting globally
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // SECURITY: Idempotency for financial operations
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
    // SECURITY: Detect clear suspicious request patterns
    {
      provide: APP_INTERCEPTOR,
      useExisting: SecurityInterceptor,
    },
    // SECURITY: Audit logging for admin actions
    {
      provide: APP_INTERCEPTOR,
      useExisting: AuditInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(BrandContextMiddleware).forRoutes('*');
  }
}
