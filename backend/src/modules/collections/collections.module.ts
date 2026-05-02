import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SavedProduct, Collection, CollectionItem } from './entities';
import { SavedProductsService } from './saved-products.service';
import { CollectionsService } from './collections.service';
import { SavedProductsController } from './saved-products.controller';
import { CollectionsController } from './collections.controller';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { AccessTradeModule } from '@modules/accesstrade/accesstrade.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SavedProduct, Collection, CollectionItem]),
    forwardRef(() => ShopeeModule),
    AccessTradeModule,
    UrlShortenerModule,
  ],
  controllers: [SavedProductsController, CollectionsController],
  providers: [SavedProductsService, CollectionsService],
  exports: [SavedProductsService, CollectionsService],
})
export class CollectionsModule {}
