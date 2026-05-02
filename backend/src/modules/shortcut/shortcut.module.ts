import { Module } from '@nestjs/common';
import { ShortcutController } from './shortcut.controller';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UsersModule } from '@modules/users/users.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';

/**
 * Shortcut Module
 *
 * Cung cấp API đơn giản cho iPhone Shortcuts và các ứng dụng bên ngoài.
 * Hỗ trợ cả 2 cách xác thực:
 * - API Token (cho iPhone Shortcuts)
 * - JWT (cho user đăng nhập web)
 *
 * Endpoints:
 * - POST /shortcut/generate-link - Tạo affiliate link
 * - POST /shortcut/generate-links - Tạo nhiều affiliate links
 * - GET /shortcut/ping - Kiểm tra token
 * - GET /shortcut/hat-gao?url= - Quick hạt gạo link (iOS Shortcuts)
 */
@Module({
  imports: [
    ShopeeModule,
    UsersModule,
    AuthModule,
    AccessTradeModule,
    NotificationsModule,
  ],
  controllers: [ShortcutController],
})
export class ShortcutModule {}
