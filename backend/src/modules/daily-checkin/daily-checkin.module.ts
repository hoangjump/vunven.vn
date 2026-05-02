import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyCheckinController } from './daily-checkin.controller';
import { DailyCheckinService } from './daily-checkin.service';
import { DailyCheckin, DailyCheckinClick } from './entities';
import { CoinsModule } from '../coins/coins.module';
import { ShopeeModule } from '../shopee/shopee.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { User } from '@modules/users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyCheckin, DailyCheckinClick, User]),
    CoinsModule,
    forwardRef(() => ShopeeModule),
    NotificationsModule,
  ],
  controllers: [DailyCheckinController],
  providers: [DailyCheckinService],
  exports: [DailyCheckinService],
})
export class DailyCheckinModule {}
