import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ShopeeLeaderboardController } from './shopee-leaderboard.controller';
import { ShopeeLeaderboardService } from './shopee-leaderboard.service';
import { ShopeeLbSnapshot } from './entities/shopee-lb-snapshot.entity';
import { ShopeeLbProduct } from './entities/shopee-lb-product.entity';
import { ShopeeLbShop } from './entities/shopee-lb-shop.entity';
import { ShopeeLbProductTracking } from './entities/shopee-lb-product-tracking.entity';
import { ShopeeLbDailySummary } from './entities/shopee-lb-daily-summary.entity';
import { UsersModule } from '@modules/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShopeeLbSnapshot,
      ShopeeLbProduct,
      ShopeeLbShop,
      ShopeeLbProductTracking,
      ShopeeLbDailySummary,
    ]),
    UsersModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ShopeeLeaderboardController],
  providers: [ShopeeLeaderboardService],
  exports: [ShopeeLeaderboardService],
})
export class ShopeeLeaderboardModule {}
