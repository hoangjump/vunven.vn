import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { PartnerProfile } from './partner-profile.entity';

/**
 * Partner Creative Entity
 * Stores media assets (banners, images) for partner marketing
 */
@Entity('partner_creatives')
export class PartnerCreative {
  @PrimaryGeneratedColumn({ name: 'creative_id' })
  creativeId: number;

  @Column({ name: 'partner_id', type: 'int' })
  @Index()
  partnerId: number;

  @Column({ type: 'varchar', length: 200, nullable: true })
  title: string | null;

  @Column({ name: 'media_url', type: 'varchar', length: 500 })
  mediaUrl: string;

  @Column({ name: 'media_type', type: 'varchar', length: 20, default: 'image' })
  mediaType: string;

  @Column({
    name: 'thumbnail_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  thumbnailUrl: string | null;

  @Column({
    name: 'affiliate_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  affiliateUrl: string | null;

  @Column({ name: 'product_url', type: 'varchar', length: 500, nullable: true })
  productUrl: string | null;

  @Column({ name: 'download_count', type: 'int', default: 0 })
  downloadCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  // Relations
  @ManyToOne(() => PartnerProfile, { nullable: false })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerProfile;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
