import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ExtensionController } from './extension.controller';
import { ExtensionService } from './extension.service';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';
import { UsersModule } from '@modules/users/users.module';

/**
 * Extension Module
 *
 * Cung cấp API cho Chrome Extension:
 * - GET /extension/me - Lấy thông tin user
 * - GET /extension/price-history - Lấy lịch sử giá
 * - POST /extension/create-link - Tạo affiliate link
 * - POST /extension/price-alert - Đặt thông báo giá
 * - GET /extension/ping - Health check
 */
@Module({
  imports: [
    ShopeeModule,
    AccessTradeModule,
    UsersModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ExtensionController],
  providers: [ExtensionService],
  exports: [ExtensionService],
})
export class ExtensionModule {}
