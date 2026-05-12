import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AccessTradeConfig } from './accesstrade-config.entity';
import { AccessTradePlatformCode } from './accesstrade-config-platform.entity';

@Entity('accesstrade_campaign_links')
export class AccessTradeCampaignLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'slug', type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'campaign_id', type: 'varchar', length: 100 })
  campaignId: string;

  @ManyToOne(() => AccessTradeConfig, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'config_id' })
  config: AccessTradeConfig | null;

  @Column({ name: 'config_id', type: 'int', nullable: true })
  configId: number | null;

  @Column({ name: 'platform_code', type: 'varchar', length: 50, default: 'lazada' })
  platformCode: AccessTradePlatformCode;

  @Column({ name: 'target_url', type: 'text' })
  targetUrl: string;

  @Column({ name: 'fallback_url', type: 'text', nullable: true })
  fallbackUrl: string | null;

  @Column({ name: 'cover_image_url', type: 'text' })
  coverImageUrl: string;

  @Column({
    name: 'category_slug',
    type: 'varchar',
    length: 100,
    default: 'uncategorized',
  })
  categorySlug: string;

  @Column({
    name: 'category_name',
    type: 'varchar',
    length: 255,
    default: 'Khac',
  })
  categoryName: string;

  @Column({
    name: 'category_emoji',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  categoryEmoji: string | null;

  @Column({ name: 'category_sort_order', type: 'int', default: 999 })
  categorySortOrder: number;

  @Column({ name: 'cashback_label', type: 'varchar', length: 100 })
  cashbackLabel: string;

  @Column({
    name: 'utm_campaign',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  utmCampaign: string | null;

  @Column({ name: 'utm_content', type: 'varchar', length: 100, nullable: true })
  utmContent: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'show_on_web_homepage', type: 'boolean', default: false })
  showOnWebHomepage: boolean;

  @Column({ name: 'show_on_ios_dashboard', type: 'boolean', default: false })
  showOnIosDashboard: boolean;

  @Column({ name: 'show_on_ios_page', type: 'boolean', default: false })
  showOnIosPage: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
