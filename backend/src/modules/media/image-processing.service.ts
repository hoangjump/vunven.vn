import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';

export interface ProcessOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'jpeg' | 'webp' | 'avif' | 'png';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

export interface ProcessResult {
  buffer: Buffer;
  width: number;
  height: number;
  size: number;
  format: string;
}

export interface ImageVariants {
  original: ProcessResult;
  thumbnail?: ProcessResult;
  small?: ProcessResult;
  medium?: ProcessResult;
  large?: ProcessResult;
  webp?: ProcessResult;
  avif?: ProcessResult;
}

// Preset configurations for different use cases
const PRESETS = {
  avatar: {
    sizes: [
      { name: 'thumbnail', width: 48, height: 48 },
      { name: 'small', width: 96, height: 96 },
      { name: 'medium', width: 200, height: 200 },
    ],
    formats: ['webp', 'avif'],
    fit: 'cover' as const,
    quality: 85,
  },
  blog: {
    sizes: [
      { name: 'thumbnail', width: 300, height: 200 },
      { name: 'small', width: 600, height: 400 },
      { name: 'medium', width: 900, height: 600 },
      { name: 'large', width: 1200, height: 800 },
    ],
    formats: ['webp', 'avif'],
    fit: 'cover' as const,
    quality: 85,
  },
  banner: {
    sizes: [
      { name: 'small', width: 768, height: 400 },
      { name: 'medium', width: 1200, height: 600 },
      { name: 'large', width: 1920, height: 800 },
    ],
    formats: ['webp', 'avif'],
    fit: 'cover' as const,
    quality: 80,
  },
  merchant: {
    sizes: [
      { name: 'thumbnail', width: 100, height: 100 },
      { name: 'small', width: 200, height: 200 },
      { name: 'medium', width: 400, height: 400 },
    ],
    formats: ['webp', 'avif'],
    fit: 'contain' as const,
    quality: 90,
  },
  general: {
    sizes: [
      { name: 'thumbnail', width: 200, height: 200 },
      { name: 'small', width: 400, height: 400 },
      { name: 'medium', width: 800, height: 800 },
      { name: 'large', width: 1200, height: 1200 },
    ],
    formats: ['webp'],
    fit: 'inside' as const,
    quality: 85,
  },
};

/**
 * Image Processing Service
 * Uses Sharp for high-performance image optimization
 */
@Injectable()
export class ImageProcessingService {
  private readonly logger = new Logger(ImageProcessingService.name);

  /**
   * Process a single image with given options
   */
  async process(
    input: Buffer,
    options: ProcessOptions = {},
  ): Promise<ProcessResult> {
    const {
      width,
      height,
      quality = 85,
      format = 'webp',
      fit = 'cover',
    } = options;

    try {
      let pipeline = sharp(input);

      // Get original metadata
      const metadata = await pipeline.metadata();

      // Resize if dimensions are specified
      if (width || height) {
        pipeline = pipeline.resize(width, height, {
          fit,
          withoutEnlargement: true, // Don't upscale
        });
      }

      // Convert to target format
      switch (format) {
        case 'webp':
          pipeline = pipeline.webp({ quality });
          break;
        case 'avif':
          pipeline = pipeline.avif({ quality });
          break;
        case 'jpeg':
          pipeline = pipeline.jpeg({ quality, mozjpeg: true });
          break;
        case 'png':
          pipeline = pipeline.png({ compressionLevel: 9 });
          break;
      }

      const buffer = await pipeline.toBuffer();
      const outputMetadata = await sharp(buffer).metadata();

      return {
        buffer,
        width: outputMetadata.width || width || metadata.width || 0,
        height: outputMetadata.height || height || metadata.height || 0,
        size: buffer.length,
        format,
      };
    } catch (error) {
      this.logger.error('Failed to process image', error);
      throw error;
    }
  }

  /**
   * Generate all variants for a given type
   */
  async generateVariants(
    input: Buffer,
    type: 'avatar' | 'blog' | 'banner' | 'merchant' | 'general' = 'general',
  ): Promise<Map<string, ProcessResult>> {
    const preset = PRESETS[type];
    const variants = new Map<string, ProcessResult>();

    try {
      // Get original metadata
      const metadata = await sharp(input).metadata();

      // Store original as WebP (optimized)
      const originalWebp = await this.process(input, {
        format: 'webp',
        quality: 90,
      });
      variants.set('original', originalWebp);

      this.logger.log(
        `Processing ${type} image: ${metadata.width}x${metadata.height}`,
      );

      // Generate size variants (in parallel)
      const sizePromises = preset.sizes.map(async (size) => {
        const result = await this.process(input, {
          width: size.width,
          height: size.height,
          format: 'webp',
          quality: preset.quality,
          fit: preset.fit,
        });
        return { name: size.name, result };
      });

      const sizeResults = await Promise.all(sizePromises);
      sizeResults.forEach(({ name, result }) => {
        variants.set(name, result);
      });

      // Generate AVIF variant for best compression (medium size)
      if (preset.formats.includes('avif')) {
        const avifResult = await this.process(input, {
          width: preset.sizes.find((s) => s.name === 'medium')?.width,
          height: preset.sizes.find((s) => s.name === 'medium')?.height,
          format: 'avif',
          quality: preset.quality,
          fit: preset.fit,
        });
        variants.set('avif', avifResult);
      }

      // Log compression stats
      const originalSize = input.length;
      const webpSize = originalWebp.size;
      const savings = Math.round((1 - webpSize / originalSize) * 100);
      this.logger.log(
        `Image optimized: ${originalSize} -> ${webpSize} bytes (${savings}% savings)`,
      );

      return variants;
    } catch (error) {
      this.logger.error('Failed to generate variants', error);
      throw error;
    }
  }

  /**
   * Get image metadata
   */
  async getMetadata(input: Buffer): Promise<sharp.Metadata> {
    return sharp(input).metadata();
  }

  /**
   * Validate if buffer is a valid image
   */
  async isValidImage(input: Buffer): Promise<boolean> {
    try {
      const metadata = await sharp(input).metadata();
      return !!metadata.format;
    } catch {
      return false;
    }
  }

  /**
   * Create a placeholder/blur hash for lazy loading
   */
  async createPlaceholder(input: Buffer): Promise<string> {
    const placeholder = await sharp(input)
      .resize(20, 20, { fit: 'inside' })
      .blur(10)
      .webp({ quality: 20 })
      .toBuffer();

    return `data:image/webp;base64,${placeholder.toString('base64')}`;
  }
}
