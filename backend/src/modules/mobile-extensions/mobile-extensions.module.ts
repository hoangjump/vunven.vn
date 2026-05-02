import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MobileExtension } from './entities/mobile-extension.entity';
import { MobileExtensionsController } from './mobile-extensions.controller';
import { MobileExtensionsService } from './mobile-extensions.service';
import { ShopeeModule } from '@modules/shopee/shopee.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MobileExtension]),
    ShopeeModule,
    UrlShortenerModule,
  ],
  controllers: [MobileExtensionsController],
  providers: [MobileExtensionsService],
  exports: [MobileExtensionsService],
})
export class MobileExtensionsModule {}
