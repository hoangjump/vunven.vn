import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderClaimsController } from './order-claims.controller';
import { OrderClaimsService } from './order-claims.service';
import { OrderClaim } from './entities';
import { CoinsModule } from '../coins/coins.module';
import { ShopeeModule } from '../shopee/shopee.module';
import { AccessTradeModule } from '../accesstrade/accesstrade.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrderClaim]),
    CoinsModule,
    forwardRef(() => ShopeeModule),
    forwardRef(() => AccessTradeModule),
    NotificationsModule,
  ],
  controllers: [OrderClaimsController],
  providers: [OrderClaimsService],
  exports: [OrderClaimsService],
})
export class OrderClaimsModule {}
