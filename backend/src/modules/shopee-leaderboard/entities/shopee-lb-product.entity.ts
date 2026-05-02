import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ShopeeLbSnapshot } from './shopee-lb-snapshot.entity';

@Entity('shopee_lb_products')
export class ShopeeLbProduct {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'snapshot_id', type: 'uuid' })
  @Index()
  snapshotId: string;

  @Column({ name: 'item_id', type: 'varchar', length: 30 })
  @Index()
  itemId: string;

  @Column({ name: 'shop_id', type: 'varchar', length: 30 })
  @Index()
  shopId: string;

  @Column({ name: 'rank_position', type: 'int' })
  rankPosition: number;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  brand: string | null;

  @Column({ name: 'category_id', type: 'varchar', length: 20, nullable: true })
  categoryId: string | null;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ name: 'product_link', type: 'text', nullable: true })
  productLink: string | null;

  @Column({ name: 'affiliate_link', type: 'text', nullable: true })
  affiliateLink: string | null;

  @Column({ type: 'bigint', nullable: true })
  price: number | null;

  @Column({ name: 'price_min', type: 'bigint', nullable: true })
  priceMin: number | null;

  @Column({ name: 'price_max', type: 'bigint', nullable: true })
  priceMax: number | null;

  @Column({ name: 'price_original', type: 'bigint', nullable: true })
  priceOriginal: number | null;

  @Column({ name: 'discount_percent', type: 'int', default: 0 })
  discountPercent: number;

  @Column({ name: 'sold_period', type: 'int', default: 0 })
  soldPeriod: number;

  @Column({ name: 'sold_historical', type: 'int', default: 0 })
  soldHistorical: number;

  @Column({
    name: 'sold_historical_text',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  soldHistoricalText: string | null;

  @Column({
    name: 'commission_seller',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  commissionSeller: string | null;

  @Column({
    name: 'commission_seller_pct',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  commissionSellerPct: number | null;

  @Column({
    name: 'commission_default',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  commissionDefault: string | null;

  @Column({
    name: 'commission_default_pct',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  commissionDefaultPct: number | null;

  @Column({
    name: 'commission_max',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  commissionMax: string | null;

  @Column({
    name: 'commission_campaign_rate',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  commissionCampaignRate: string | null;

  @Column({
    name: 'commission_campaign_higher',
    type: 'boolean',
    default: false,
  })
  commissionCampaignHigher: boolean;

  @Column({ name: 'commission_protected', type: 'boolean', default: false })
  commissionProtected: boolean;

  @Column({
    name: 'commission_protected_until',
    type: 'bigint',
    nullable: true,
  })
  commissionProtectedUntil: number | null;

  @Column({ name: 'commission_decreasing', type: 'boolean', default: false })
  commissionDecreasing: boolean;

  @Column({
    name: 'commission_decreasing_to',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  commissionDecreasingTo: string | null;

  @Column({
    name: 'rating_star',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  ratingStar: number | null;

  @Column({ name: 'rating_total', type: 'int', default: 0 })
  ratingTotal: number;

  @Column({ name: 'stock', type: 'int', default: 0 })
  stock: number;

  @Column({ name: 'variant_count', type: 'int', default: 0 })
  variantCount: number;

  @Column({ name: 'shop_name', type: 'varchar', length: 200, nullable: true })
  shopName: string | null;

  @Column({
    name: 'shop_rating',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  shopRating: number | null;

  @Column({
    name: 'shop_location',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  shopLocation: string | null;

  @Column({ name: 'shop_is_official', type: 'boolean', default: false })
  shopIsOfficial: boolean;

  @Column({ name: 'shop_is_verified', type: 'boolean', default: false })
  shopIsVerified: boolean;

  @Column({ name: 'is_free_sample', type: 'boolean', default: false })
  isFreeSample: boolean;

  @Column({ name: 'is_flash_sale', type: 'boolean', default: false })
  isFlashSale: boolean;

  @Column({ name: 'has_free_shipping', type: 'boolean', default: false })
  hasFreeShipping: boolean;

  @Column({ name: 'has_video', type: 'boolean', default: false })
  hasVideo: boolean;

  @Column({ name: 'has_voucher', type: 'boolean', default: false })
  hasVoucher: boolean;

  @Column({ name: 'voucher_code', type: 'varchar', length: 50, nullable: true })
  voucherCode: string | null;

  @Column({ name: 'has_bundle_deal', type: 'boolean', default: false })
  hasBundleDeal: boolean;

  @Column({ name: 'has_addon_deal', type: 'boolean', default: false })
  hasAddonDeal: boolean;

  @Column({ name: 'product_created_at', type: 'bigint', nullable: true })
  productCreatedAt: number | null;

  @Column({ name: 'product_age_days', type: 'int', nullable: true })
  productAgeDays: number | null;

  @Column({ name: 'liked_count', type: 'int', default: 0 })
  likedCount: number;

  @Column({ name: 'comment_count', type: 'int', default: 0 })
  commentCount: number;

  @Column({ name: 'est_revenue', type: 'bigint', default: 0 })
  estRevenue: number;

  @Column({ name: 'raw_offer', type: 'jsonb', nullable: true })
  rawOffer: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => ShopeeLbSnapshot, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'snapshot_id' })
  snapshot: ShopeeLbSnapshot;
}
