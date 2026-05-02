import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { WrappedController } from './wrapped.controller';
import { WrappedService } from './wrapped.service';

/**
 * Wrapped Module
 *
 * Tạo "Year in Review" card cho user - giống Spotify Wrapped
 * API: /api/v1/wrapped/*
 *
 * Features:
 * - GET /wrapped/shopee-stats - Lấy thống kê Shopee của user
 * - GET /wrapped/card/:theme - Generate wrapped card image
 * - POST /wrapped/generate - Tạo wrapped card từ data custom
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [WrappedController],
  providers: [WrappedService],
  exports: [WrappedService],
})
export class WrappedModule {}
