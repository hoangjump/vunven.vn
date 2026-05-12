import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('tiki_affiliate_links')
@Index(['referralCode', 'sequence'], { unique: true })
export class TikiAffiliateLink {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @Column({ name: 'referral_code', type: 'varchar', length: 100 })
  @Index()
  referralCode: string;

  @Column({ name: 'sequence', type: 'int' })
  sequence: number;

  @Column({ name: 'campaign_code', type: 'varchar', length: 150, unique: true })
  @Index()
  campaignCode: string;

  @Column({ name: 'campaign_name', type: 'varchar', length: 100 })
  campaignName: string;

  @Column({ name: 'original_link', type: 'text' })
  originalLink: string;

  @Column({ name: 'tracking_link', type: 'text', nullable: true })
  trackingLink: string | null;

  @Column({ name: 'short_url_id', type: 'int', nullable: true })
  shortUrlId: number | null;

  @Column({ name: 'short_code', type: 'varchar', length: 50, nullable: true })
  @Index()
  shortCode: string | null;

  @Column({ name: 'raw_response', type: 'jsonb', nullable: true })
  rawResponse: Record<string, unknown> | null;

  @Column({ name: 'status', type: 'varchar', length: 30, default: 'success' })
  status: 'success' | 'failed';

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
