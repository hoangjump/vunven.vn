import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformConfigController } from './platform-config.controller';
import { PlatformConfigService } from './platform-config.service';
import { PlatformConfig } from './entities/platform-config.entity';
import { RankConfig } from './entities/rank-config.entity';
import { RankConfigService } from './rank-config.service';
import { RankConfigController } from './rank-config.controller';
import { SyncSchedulerService } from './sync-scheduler.service';
import { ShopeeModule } from '../shopee/shopee.module';
import { AccessTradeModule } from '../accesstrade/accesstrade.module';
import { ShopeeConfig } from '../shopee/entities/shopee-config.entity';
import { AccessTradeConfig } from '../accesstrade/entities/accesstrade-config.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlatformConfig,
      RankConfig,
      ShopeeConfig,
      AccessTradeConfig,
    ]),
    forwardRef(() => ShopeeModule),
    forwardRef(() => AccessTradeModule),
  ],
  controllers: [PlatformConfigController, RankConfigController],
  providers: [PlatformConfigService, RankConfigService, SyncSchedulerService],
  exports: [PlatformConfigService, RankConfigService, SyncSchedulerService],
})
export class PlatformConfigModule {}
