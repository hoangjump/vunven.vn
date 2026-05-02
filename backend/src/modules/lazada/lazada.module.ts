import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LazadaConfig } from './entities/lazada-config.entity';
import { LazadaProduct } from './entities/lazada-product.entity';
import { LazadaService } from './lazada.service';
import {
  LazadaAdminController,
  LazadaPublicController,
} from './lazada.controller';
import { SecurityModule } from '../security/security.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LazadaConfig, LazadaProduct]),
    SecurityModule,
  ],
  controllers: [LazadaAdminController, LazadaPublicController],
  providers: [LazadaService],
  exports: [LazadaService],
})
export class LazadaModule {}
