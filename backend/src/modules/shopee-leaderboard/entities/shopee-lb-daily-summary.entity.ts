import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  Unique,
} from 'typeorm';

@Entity('shopee_lb_daily_summary')
@Unique([
  'summaryDate',
  'leaderboardType',
  'timeWindow',
  'channel',
  'categoryId',
])
export class ShopeeLbDailySummary {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'summary_date', type: 'date' })
  @Index()
  summaryDate: string;

  @Column({ name: 'leaderboard_type', type: 'varchar', length: 50 })
  leaderboardType: string;

  @Column({ name: 'time_window', type: 'varchar', length: 50 })
  timeWindow: string;

  @Column({ type: 'varchar', length: 50, default: 'All' })
  channel: string;

  @Column({ name: 'category_id', type: 'varchar', length: 20, nullable: true })
  categoryId: string | null;

  @Column({ name: 'total_products', type: 'int', nullable: true })
  totalProducts: number | null;

  @Column({ name: 'total_sold', type: 'bigint', nullable: true })
  totalSold: number | null;

  @Column({ name: 'avg_price', type: 'bigint', nullable: true })
  avgPrice: number | null;

  @Column({
    name: 'avg_rating',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  avgRating: number | null;

  @Column({
    name: 'avg_commission_seller',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  avgCommissionSeller: number | null;

  @Column({
    name: 'avg_commission_default',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  avgCommissionDefault: number | null;

  @Column({
    name: 'avg_discount',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  avgDiscount: number | null;

  @Column({ name: 'official_shop_count', type: 'int', default: 0 })
  officialShopCount: number;

  @Column({ name: 'flash_sale_count', type: 'int', default: 0 })
  flashSaleCount: number;

  @Column({ name: 'free_shipping_count', type: 'int', default: 0 })
  freeShippingCount: number;

  @Column({ name: 'top_item_id', type: 'varchar', length: 30, nullable: true })
  topItemId: string | null;

  @Column({ name: 'top_item_name', type: 'text', nullable: true })
  topItemName: string | null;

  @Column({ name: 'top_item_sold', type: 'int', nullable: true })
  topItemSold: number | null;

  @Column({ name: 'commission_distribution', type: 'jsonb', nullable: true })
  commissionDistribution: Record<string, number> | null;

  @Column({ name: 'price_distribution', type: 'jsonb', nullable: true })
  priceDistribution: Record<string, number> | null;

  @Column({ name: 'location_distribution', type: 'jsonb', nullable: true })
  locationDistribution: Record<string, number> | null;

  @Column({ name: 'new_products_count', type: 'int', default: 0 })
  newProductsCount: number;

  @Column({ name: 'removed_products_count', type: 'int', default: 0 })
  removedProductsCount: number;

  @Column({ name: 'snapshot_id', type: 'uuid', nullable: true })
  snapshotId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
