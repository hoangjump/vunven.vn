import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from './entities/media.entity';
import { R2StorageService } from './r2-storage.service';
import {
  ImageProcessingService,
  ProcessResult,
} from './image-processing.service';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface UploadOptions {
  type: 'avatar' | 'blog' | 'merchant' | 'banner' | 'general';
  userId?: number;
  entityType?: string;
  entityId?: number;
  alt?: string;
  caption?: string;
}

/**
 * Media Service
 * Main service for handling media uploads and management
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly r2Storage: R2StorageService,
    private readonly imageProcessing: ImageProcessingService,
  ) {}

  /**
   * Upload and process an image
   */
  async uploadImage(
    file: Express.Multer.File,
    options: UploadOptions,
  ): Promise<Media> {
    const { type, userId, entityType, entityId, alt, caption } = options;

    // Validate file
    this.validateFile(file);

    // Validate it's a valid image
    const isValid = await this.imageProcessing.isValidImage(file.buffer);
    if (!isValid) {
      throw new BadRequestException('Invalid image file');
    }

    try {
      // Generate variants
      const variants = await this.imageProcessing.generateVariants(
        file.buffer,
        type,
      );

      // Upload all variants to R2
      const uploadedVariants: Media['variants'] = {};
      const baseKey = this.r2Storage.generateKey(
        type,
        file.originalname,
        userId,
      );
      const baseKeyWithoutExt = baseKey.replace(/\.[^/.]+$/, '');

      // Upload original
      const originalResult = variants.get('original');
      const originalKey = `${baseKeyWithoutExt}.webp`;
      const originalUpload = await this.r2Storage.upload({
        key: originalKey,
        body: originalResult!.buffer,
        contentType: 'image/webp',
        metadata: {
          originalName: file.originalname,
          type,
        },
      });

      // Upload size variants in parallel
      const variantPromises: Promise<void>[] = [];

      for (const [name, result] of variants.entries()) {
        if (name === 'original') continue;

        const variantKey = `${baseKeyWithoutExt}_${name}.webp`;
        const contentType = name === 'avif' ? 'image/avif' : 'image/webp';
        const ext = name === 'avif' ? 'avif' : 'webp';

        variantPromises.push(
          this.r2Storage
            .upload({
              key: variantKey.replace('.webp', `.${ext}`),
              body: result.buffer,
              contentType,
            })
            .then((upload) => {
              uploadedVariants[name] = {
                url: upload.url,
                width: result.width,
                height: result.height,
                size: result.size,
              };
            }),
        );
      }

      await Promise.all(variantPromises);

      // Get metadata
      const metadata = await this.imageProcessing.getMetadata(file.buffer);

      // Create media record
      const media = this.mediaRepository.create({
        originalName: file.originalname,
        fileName: originalKey,
        mimeType: 'image/webp',
        fileSize: originalResult!.size,
        type,
        width: originalResult!.width,
        height: originalResult!.height,
        originalUrl: originalUpload.url,
        variants: uploadedVariants,
        userId,
        entityType,
        entityId,
        alt,
        caption,
        isPublic: true,
      });

      const savedMedia = await this.mediaRepository.save(media);

      this.logger.log(
        `Uploaded media: ${savedMedia.mediaId} (${savedMedia.fileName})`,
      );

      return savedMedia;
    } catch (error) {
      this.logger.error('Failed to upload image', error);
      throw error;
    }
  }

  /**
   * Upload user avatar
   */
  async uploadAvatar(
    file: Express.Multer.File,
    userId: number,
  ): Promise<Media> {
    // Delete existing avatar if any
    const existingAvatar = await this.mediaRepository.findOne({
      where: { userId, type: 'avatar' },
    });

    if (existingAvatar) {
      await this.deleteMedia(existingAvatar.mediaId);
    }

    return this.uploadImage(file, {
      type: 'avatar',
      userId,
      entityType: 'user',
      entityId: userId,
    });
  }

  /**
   * Upload blog image
   */
  async uploadBlogImage(
    file: Express.Multer.File,
    options: {
      userId?: number;
      postId?: number;
      alt?: string;
      caption?: string;
    },
  ): Promise<Media> {
    return this.uploadImage(file, {
      type: 'blog',
      userId: options.userId,
      entityType: options.postId ? 'post' : undefined,
      entityId: options.postId,
      alt: options.alt,
      caption: options.caption,
    });
  }

  /**
   * Get media by ID
   */
  async getMediaById(mediaId: number): Promise<Media> {
    const media = await this.mediaRepository.findOne({
      where: { mediaId },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  /**
   * Get media by user
   */
  async getMediaByUser(
    userId: number,
    type?: string,
    page = 1,
    limit = 20,
  ): Promise<{ items: Media[]; total: number }> {
    const query = this.mediaRepository
      .createQueryBuilder('media')
      .where('media.userId = :userId', { userId })
      .orderBy('media.createdAt', 'DESC');

    if (type) {
      query.andWhere('media.type = :type', { type });
    }

    const [items, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total };
  }

  /**
   * Delete media (SECURITY C5: ownership check)
   */
  async deleteMedia(
    mediaId: number,
    requestUserId?: number,
    requestUserRole?: string,
  ): Promise<void> {
    const media = await this.getMediaById(mediaId);

    // SECURITY (C5): Only owner or admin can delete
    if (requestUserId && media.userId !== requestUserId) {
      const isAdmin = ['super_admin', 'staff'].includes(requestUserRole || '');
      if (!isAdmin) {
        throw new BadRequestException('You can only delete your own media');
      }
    }

    try {
      // Delete from R2
      await this.r2Storage.delete(media.fileName);

      // Delete variants
      if (media.variants) {
        for (const [name, variant] of Object.entries(media.variants)) {
          const variantKey = media.fileName.replace(
            '.webp',
            `_${name}.${name === 'avif' ? 'avif' : 'webp'}`,
          );
          await this.r2Storage.delete(variantKey).catch(() => {
            // Ignore errors for variant deletion
          });
        }
      }

      // Delete from database
      await this.mediaRepository.delete(mediaId);

      this.logger.log(`Deleted media: ${mediaId}`);
    } catch (error) {
      this.logger.error(`Failed to delete media: ${mediaId}`, error);
      throw error;
    }
  }

  /**
   * Validate file
   */
  private validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      );
    }
  }

  /**
   * Get user avatar URL
   */
  async getUserAvatarUrl(userId: number): Promise<string | null> {
    const avatar = await this.mediaRepository.findOne({
      where: { userId, type: 'avatar' },
    });

    if (!avatar) {
      return null;
    }

    // Return medium size for general use
    return avatar.variants?.medium?.url || avatar.originalUrl;
  }

  /**
   * Get blog featured image with optimal size
   */
  async getBlogImageUrl(
    mediaId: number,
    size?: 'thumbnail' | 'small' | 'medium' | 'large',
  ): Promise<string | null> {
    const media = await this.mediaRepository.findOne({
      where: { mediaId },
    });

    if (!media) {
      return null;
    }

    if (size && media.variants?.[size]) {
      return media.variants[size].url;
    }

    return media.originalUrl;
  }
}
