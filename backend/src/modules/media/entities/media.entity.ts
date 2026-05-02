import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Media Entity
 * Stores metadata for uploaded files and their optimized versions
 */
@Entity('media')
export class Media {
  @PrimaryGeneratedColumn({ name: 'media_id' })
  mediaId: number;

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName: string;

  @Column({ name: 'file_name', type: 'varchar', length: 255, unique: true })
  @Index()
  fileName: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType: string;

  @Column({ name: 'file_size', type: 'int' })
  fileSize: number;

  @Column({ type: 'varchar', length: 50 })
  @Index()
  type: 'avatar' | 'blog' | 'merchant' | 'banner' | 'general';

  @Column({ type: 'int', nullable: true })
  width: number;

  @Column({ type: 'int', nullable: true })
  height: number;

  // Original URL
  @Column({ name: 'original_url', type: 'varchar', length: 500 })
  originalUrl: string;

  // Optimized versions URLs (JSON object)
  @Column({ type: 'jsonb', nullable: true })
  variants: {
    thumbnail?: { url: string; width: number; height: number; size: number };
    small?: { url: string; width: number; height: number; size: number };
    medium?: { url: string; width: number; height: number; size: number };
    large?: { url: string; width: number; height: number; size: number };
    webp?: { url: string; width: number; height: number; size: number };
    avif?: { url: string; width: number; height: number; size: number };
  };

  @Column({ name: 'user_id', type: 'int', nullable: true })
  @Index()
  userId: number;

  @Column({ name: 'entity_type', type: 'varchar', length: 50, nullable: true })
  @Index()
  entityType: string; // 'user', 'post', 'merchant', etc.

  @Column({ name: 'entity_id', type: 'int', nullable: true })
  @Index()
  entityId: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  alt: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  caption: string;

  @Column({ name: 'is_public', type: 'boolean', default: true })
  isPublic: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * Get the best URL for a given width
   */
  getOptimalUrl(targetWidth?: number): string {
    if (!targetWidth || !this.variants) {
      return this.originalUrl;
    }

    // Choose the best variant based on target width
    if (targetWidth <= 150 && this.variants.thumbnail) {
      return this.variants.thumbnail.url;
    }
    if (targetWidth <= 400 && this.variants.small) {
      return this.variants.small.url;
    }
    if (targetWidth <= 800 && this.variants.medium) {
      return this.variants.medium.url;
    }
    if (targetWidth <= 1200 && this.variants.large) {
      return this.variants.large.url;
    }

    return this.originalUrl;
  }
}
