import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  UpdateDateColumn,
} from 'typeorm';

@Entity('shopee_lb_product_tracking')
export class ShopeeLbProductTracking {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'item_id', type: 'varchar', length: 30, unique: true })
  @Index()
  itemId: string;

  @Column({ name: 'shop_id', type: 'varchar', length: 30 })
  @Index()
  shopId: string;

  @Column({ type: 'text', nullable: true })
  name: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  brand: string | null;

  @Column({ name: 'current_price', type: 'bigint', nullable: true })
  currentPrice: number | null;

  @Column({ name: 'lowest_price', type: 'bigint', nullable: true })
  lowestPrice: number | null;

  @Column({ name: 'highest_price', type: 'bigint', nullable: true })
  highestPrice: number | null;

  @Column({ name: 'price_history', type: 'jsonb', default: () => "'[]'" })
  priceHistory: unknown[];

  @Column({ name: 'current_sold_period', type: 'int', default: 0 })
  currentSoldPeriod: number;

  @Column({ name: 'max_sold_period', type: 'int', default: 0 })
  maxSoldPeriod: number;

  @Column({ name: 'sold_history', type: 'jsonb', default: () => "'[]'" })
  soldHistory: unknown[];

  @Column({
    name: 'current_commission',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  currentCommission: string | null;

  @Column({ name: 'commission_history', type: 'jsonb', default: () => "'[]'" })
  commissionHistory: unknown[];

  @Column({ name: 'best_rank', type: 'int', nullable: true })
  bestRank: number | null;

  @Column({ name: 'rank_history', type: 'jsonb', default: () => "'[]'" })
  rankHistory: unknown[];

  @Column({ name: 'total_appearances', type: 'int', default: 0 })
  totalAppearances: number;

  @Column({ name: 'appearances_best_selling', type: 'int', default: 0 })
  appearancesBestSelling: number;

  @Column({ name: 'appearances_trending', type: 'int', default: 0 })
  appearancesTrending: number;

  @Column({ name: 'streak_days', type: 'int', default: 0 })
  streakDays: number;

  @Column({
    name: 'first_seen_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  firstSeenAt: Date;

  @Column({ name: 'last_seen_at', type: 'timestamptz', default: () => 'NOW()' })
  lastSeenAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
