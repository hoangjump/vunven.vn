import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

/**
 * Partner Profile Entity
 * Represents a partner in the cashback platform
 */
@Entity('partner_profiles')
export class PartnerProfile {
  @PrimaryGeneratedColumn({ name: 'partner_id' })
  partnerId: number;

  @Column({ name: 'user_id', type: 'int', unique: true })
  @Index()
  userId: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  @Index()
  nickname: string;

  @Column({ name: 'display_name', type: 'varchar', length: 100 })
  displayName: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  @Index()
  status: string;

  @Column({ type: 'varchar', length: 10, default: 'free' })
  @Index()
  tier: string;

  @Column({
    name: 'subscription_starts_at',
    type: 'timestamptz',
    nullable: true,
  })
  subscriptionStartsAt: Date | null;

  @Column({
    name: 'subscription_expires_at',
    type: 'timestamptz',
    nullable: true,
  })
  subscriptionExpiresAt: Date | null;

  @Column({ name: 'auto_renew', type: 'boolean', default: true })
  autoRenew: boolean;

  // Affiliate IDs
  @Column({
    name: 'shopee_affiliate_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  shopeeAffiliateId: string | null;

  @Column({
    name: 'lazada_affiliate_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  lazadaAffiliateId: string | null;

  @Column({
    name: 'tiktok_affiliate_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  tiktokAffiliateId: string | null;

  @Column({
    name: 'accesstrade_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accesstradeId: string | null;

  // Theme & branding
  @Column({
    name: 'theme_config',
    type: 'jsonb',
    default: () =>
      `'{"primaryColor":"#FF6B35","secondaryColor":"#1e40af","fontFamily":"Inter","borderRadius":8}'`,
  })
  themeConfig: Record<string, unknown>;

  @Column({ name: 'logo_url', type: 'varchar', length: 500, nullable: true })
  logoUrl: string | null;

  @Column({ name: 'favicon_url', type: 'varchar', length: 500, nullable: true })
  faviconUrl: string | null;

  // SEO
  @Column({ name: 'seo_title', type: 'varchar', length: 200, nullable: true })
  seoTitle: string | null;

  @Column({
    name: 'seo_description',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  seoDescription: string | null;

  @Column({
    name: 'og_image_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  ogImageUrl: string | null;

  // Floating icons & fanpage
  @Column({ name: 'floating_icons', type: 'jsonb', default: () => "'[]'" })
  floatingIcons: unknown[];

  @Column({ name: 'fanpage_url', type: 'varchar', length: 500, nullable: true })
  fanpageUrl: string | null;

  // API key
  @Column({ name: 'api_key_hash', type: 'varchar', length: 64, nullable: true })
  apiKeyHash: string | null;

  @Column({
    name: 'api_key_prefix',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  apiKeyPrefix: string | null;

  @Column({ name: 'api_key_created_at', type: 'timestamptz', nullable: true })
  apiKeyCreatedAt: Date | null;

  @Column({ name: 'api_key_last_used', type: 'timestamptz', nullable: true })
  apiKeyLastUsed: Date | null;

  // Relations
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * Hide sensitive fields when converting to JSON
   */
  toJSON() {
    const { apiKeyHash, ...rest } = this;
    return rest;
  }
}
