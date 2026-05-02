import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { UrlShortenerController } from './url-shortener.controller';
import { ShortRedirectController } from './short-redirect.controller';
import { PublicUrlShortenerController } from './public-url-shortener.controller';
import { UrlShortenerService } from './url-shortener.service';
import { UrlShortenerRepository } from './url-shortener.repository';
import { ApiKeyGuard } from './guards/api-key.guard';
import { ShortenedUrl, UrlClickLog } from './entities';
import { AuthModule } from '@modules/auth/auth.module';

/**
 * URL Shortener Module
 * Provides URL shortening functionality with click tracking and analytics
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ShortenedUrl, UrlClickLog]),
    ConfigModule,
    forwardRef(() => AuthModule),
  ],
  controllers: [
    UrlShortenerController,
    ShortRedirectController,
    PublicUrlShortenerController,
  ],
  providers: [UrlShortenerService, UrlShortenerRepository, ApiKeyGuard],
  exports: [UrlShortenerService],
})
export class UrlShortenerModule {}
