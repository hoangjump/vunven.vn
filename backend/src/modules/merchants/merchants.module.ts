import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantsService } from './merchants.service';
import { MerchantsController } from './merchants.controller';
import { MerchantsRepository } from './merchants.repository';
import { Merchant } from './entities/merchant.entity';
import { CashbackModule } from '@modules/cashback/cashback.module';

/**
 * Merchants Module
 * Provides merchant management services
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Merchant]),
    forwardRef(() => CashbackModule),
  ],
  controllers: [MerchantsController],
  providers: [MerchantsService, MerchantsRepository],
  exports: [MerchantsService, MerchantsRepository],
})
export class MerchantsModule {}
