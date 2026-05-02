import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';

/**
 * Product Price History Entity
 * Caches product price data from external APIs (giarevn.com)
 * Used by price bot, price alerts, and user price tracking
 */
@Entity({ name: 'product_price_history' })
@Unique(['platform', 'shopId', 'itemId'])
export class ProductPriceHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'platform', type: 'varchar', length: 50, default: 'shopee' })
  @Index()
  platform: string;

  @Column({ name: 'shop_id', type: 'bigint', nullable: true })
  shopId: number | null;

  @Column({ name: 'item_id', type: 'bigint', nullable: true })
  itemId: number | null;

  @Column({
    name: 'product_name',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  productName: string | null;

  @Column({ name: 'product_url', type: 'text', nullable: true })
  @Index()
  productUrl: string | null;

  @Column({ name: 'product_image', type: 'text', nullable: true })
  productImage: string | null;

  @Column({
    name: 'current_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  currentPrice: number;

  @Column({
    name: 'original_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  originalPrice: number | null;

  @Column({
    name: 'lowest_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  lowestPrice: number | null;

  @Column({
    name: 'highest_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  highestPrice: number | null;

  @Column({ name: 'price_data', type: 'jsonb', default: '[]' })
  priceData: Array<{ ts: number; price: number }>;

  @Column({
    name: 'shop_location',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  shopLocation: string | null;

  @Column({
    name: 'rating',
    type: 'decimal',
    precision: 3,
    scale: 2,
    nullable: true,
  })
  rating: number | null;

  @Column({ name: 'sold', type: 'int', default: 0 })
  sold: number;

  @Column({ name: 'lookup_count', type: 'int', default: 1 })
  lookupCount: number;

  @Column({
    name: 'last_checked_at',
    type: 'timestamp',
    default: () => 'NOW()',
  })
  lastCheckedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
