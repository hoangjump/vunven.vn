import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlashDealsController } from './flash-deals.controller';
import { FlashDealsService } from './flash-deals.service';
import { ManagedFlashDealsController } from './managed-flash-deals.controller';
import { ManagedFlashDealsService } from './managed-flash-deals.service';
import { ManagedFlashDeal } from './entities/managed-flash-deal.entity';
import { ShopeeModule } from '../shopee/shopee.module';
import { SecurityModule } from '../security/security.module';

/**
 * Module xử lý Flash Deals
 * - FlashDealsService: Proxy Piggi API (1K, 9K, 29K deals)
 * - ManagedFlashDealsService: Admin-managed custom deals (DB-backed)
 * - ShopeeModule: Generate affiliate links for partner redirect
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ManagedFlashDeal]),
    ShopeeModule,
    SecurityModule,
  ],
  controllers: [FlashDealsController, ManagedFlashDealsController],
  providers: [FlashDealsService, ManagedFlashDealsService],
  exports: [FlashDealsService, ManagedFlashDealsService],
})
export class FlashDealsModule {}
