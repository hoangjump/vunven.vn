import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { R2StorageService } from './r2-storage.service';
import { ImageProcessingService } from './image-processing.service';
import { Media } from './entities/media.entity';

/**
 * Media Module
 * Handles file uploads, image processing, and CDN storage
 * Uses Cloudflare R2 for storage and Sharp for image optimization
 */
@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([Media])],
  controllers: [MediaController],
  providers: [MediaService, R2StorageService, ImageProcessingService],
  exports: [MediaService, R2StorageService],
})
export class MediaModule {}
