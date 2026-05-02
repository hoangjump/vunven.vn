import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrackingService } from './tracking.service';
import { TrackingController } from './tracking.controller';
import { TrackingRepository } from './tracking.repository';
import { ClickTracking } from './entities/click-tracking.entity';
import { CashbackModule } from '@modules/cashback/cashback.module';
import { MerchantsModule } from '@modules/merchants/merchants.module';

/**
 * Tracking Module
 * Provides click tracking services
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ClickTracking]),
    forwardRef(() => CashbackModule),
    forwardRef(() => MerchantsModule),
  ],
  controllers: [TrackingController],
  providers: [TrackingService, TrackingRepository],
  exports: [TrackingService, TrackingRepository],
})
export class TrackingModule {}
