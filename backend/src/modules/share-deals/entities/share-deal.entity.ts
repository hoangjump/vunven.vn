import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { ShortenedUrl } from '@modules/url-shortener/entities/shortened-url.entity';
import { ShareDealConversion } from './share-deal-conversion.entity';

/**
 * ShareDeal Entity
 * Stores share links created by users for earning bonus
 */
@Entity('share_deals')
export class ShareDeal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'sharer_user_id', type: 'int' })
  @Index()
  sharerUserId: number;

  @Column({ name: 'share_code', type: 'varchar', length: 20, unique: true })
  @Index()
  shareCode: string;

  // Link to URL shortener
  @Column({ name: 'short_url_id', type: 'int', nullable: true })
  shortUrlId: number | null;

  @Column({ name: 'short_code', type: 'varchar', length: 10, nullable: true })
  @Index()
  shortCode: string | null;

  // Product info
  @Column({ name: 'original_url', type: 'text' })
  originalUrl: string;

  @Column({ type: 'varchar', length: 20, default: 'shopee' })
  platform: string;

  @Column({ name: 'shop_id', type: 'bigint', nullable: true })
  shopId: number | null;

  @Column({ name: 'item_id', type: 'bigint', nullable: true })
  @Index()
  itemId: number | null;

  @Column({ name: 'model_id', type: 'bigint', nullable: true })
  modelId: number | null;

  // Sharer info for fraud detection
  @Column({ name: 'sharer_ip', type: 'varchar', length: 45, nullable: true })
  sharerIp: string | null;

  @Column({
    name: 'sharer_country',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  sharerCountry: string | null;

  @Column({ name: 'sharer_city', type: 'varchar', length: 100, nullable: true })
  sharerCity: string | null;

  @Column({ name: 'sharer_ua', type: 'text', nullable: true })
  sharerUa: string | null;

  @Column({
    name: 'sharer_fingerprint',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  @Index()
  sharerFingerprint: string | null;

  @Column({ name: 'sharer_fp_confidence', type: 'int', default: 0 })
  sharerFpConfidence: number;

  // Stats
  @Column({ name: 'click_count', type: 'int', default: 0 })
  clickCount: number;

  @Column({ name: 'conversion_count', type: 'int', default: 0 })
  conversionCount: number;

  @Column({
    name: 'total_bonus_vnd',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalBonusVnd: number;

  @Column({ name: 'total_bonus_xu', type: 'int', default: 0 })
  totalBonusXu: number;

  // Status
  @Column({ type: 'varchar', length: 20, default: 'active' })
  @Index()
  status: 'active' | 'expired' | 'disabled';

  @Column({ name: 'expires_at', type: 'timestamp' })
  @Index()
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sharer_user_id' })
  sharer: User;

  @ManyToOne(() => ShortenedUrl, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'short_url_id' })
  shortenedUrl: ShortenedUrl;

  @OneToMany(() => ShareDealConversion, (conversion) => conversion.shareDeal)
  conversions: ShareDealConversion[];
}
