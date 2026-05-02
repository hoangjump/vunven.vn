import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';

export interface UploadOptions {
  key: string;
  body: Buffer;
  contentType: string;
  metadata?: Record<string, string>;
  isPublic?: boolean;
}

export interface UploadResult {
  key: string;
  url: string;
  size: number;
}

/**
 * R2 Storage Service
 * Handles file uploads to Cloudflare R2
 */
@Injectable()
export class R2StorageService {
  private readonly logger = new Logger(R2StorageService.name);
  private readonly s3Client: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private readonly configService: ConfigService) {
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID');
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>(
      'R2_SECRET_ACCESS_KEY',
    );
    this.bucket = this.configService.get<string>(
      'R2_BUCKET_NAME',
      'vunven-media',
    );
    this.publicUrl = this.configService.get<string>(
      'R2_PUBLIC_URL',
      `https://cdn.vunven.vn`,
    );

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: accessKeyId || '',
        secretAccessKey: secretAccessKey || '',
      },
    });

    this.logger.log(`R2 Storage initialized with bucket: ${this.bucket}`);
  }

  /**
   * Upload a file to R2
   */
  async upload(options: UploadOptions): Promise<UploadResult> {
    const { key, body, contentType, metadata, isPublic = true } = options;

    try {
      // For large files, use multipart upload
      if (body.length > 5 * 1024 * 1024) {
        return this.multipartUpload(options);
      }

      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: metadata,
        CacheControl: 'public, max-age=31536000', // 1 year cache
      });

      await this.s3Client.send(command);

      const url = `${this.publicUrl}/${key}`;

      this.logger.log(`Uploaded file: ${key} (${body.length} bytes)`);

      return {
        key,
        url,
        size: body.length,
      };
    } catch (error) {
      this.logger.error(`Failed to upload file: ${key}`, error);
      throw error;
    }
  }

  /**
   * Multipart upload for large files
   */
  private async multipartUpload(options: UploadOptions): Promise<UploadResult> {
    const { key, body, contentType, metadata } = options;

    const upload = new Upload({
      client: this.s3Client,
      params: {
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: metadata,
        CacheControl: 'public, max-age=31536000',
      },
    });

    await upload.done();

    const url = `${this.publicUrl}/${key}`;

    this.logger.log(`Multipart uploaded file: ${key} (${body.length} bytes)`);

    return {
      key,
      url,
      size: body.length,
    };
  }

  /**
   * Delete a file from R2
   */
  async delete(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.s3Client.send(command);

      this.logger.log(`Deleted file: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to delete file: ${key}`, error);
      throw error;
    }
  }

  /**
   * Check if a file exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.s3Client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a unique key for a file
   */
  generateKey(type: string, fileName: string, userId?: number): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const ext = fileName.split('.').pop()?.toLowerCase() || 'jpg';
    const sanitizedName = fileName
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .toLowerCase()
      .substring(0, 50);

    // Structure: type/YYYY/MM/userId_timestamp_random_name.ext
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    const userPrefix = userId ? `${userId}_` : '';

    return `${type}/${year}/${month}/${userPrefix}${timestamp}_${random}_${sanitizedName}.${ext}`;
  }

  /**
   * Get the public URL for a key
   */
  getPublicUrl(key: string): string {
    return `${this.publicUrl}/${key}`;
  }
}
