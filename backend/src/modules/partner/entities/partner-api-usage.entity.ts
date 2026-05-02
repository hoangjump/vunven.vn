import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { PartnerProfile } from './partner-profile.entity';

/**
 * Partner API Usage Entity
 * Tracks monthly API usage metrics per partner
 */
@Entity('partner_api_usage')
@Unique(['partnerId', 'period'])
export class PartnerApiUsage {
  @PrimaryGeneratedColumn({ name: 'usage_id' })
  usageId: number;

  @Column({ name: 'partner_id', type: 'int' })
  @Index()
  partnerId: number;

  @Column({ type: 'varchar', length: 7 })
  @Index()
  period: string;

  @Column({ name: 'request_count', type: 'bigint', default: 0 })
  requestCount: number;

  @Column({ name: 'link_converts', type: 'bigint', default: 0 })
  linkConverts: number;

  @Column({ name: 'page_views', type: 'bigint', default: 0 })
  pageViews: number;

  @Column({ name: 'unique_clicks', type: 'bigint', default: 0 })
  uniqueClicks: number;

  // Relations
  @ManyToOne(() => PartnerProfile, { nullable: false })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerProfile;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
