import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { UrlShortenerModule } from '@modules/url-shortener/url-shortener.module';
import { TikiAffiliateLink } from './entities/tiki-affiliate-link.entity';
import { TikiRefSequence } from './entities/tiki-ref-sequence.entity';
import { TikiController } from './tiki.controller';
import { TikiService } from './tiki.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TikiAffiliateLink, TikiRefSequence]),
    ConfigModule,
    PlatformConfigModule,
    UrlShortenerModule,
  ],
  controllers: [TikiController],
  providers: [TikiService],
  exports: [TikiService],
})
export class TikiModule {}
