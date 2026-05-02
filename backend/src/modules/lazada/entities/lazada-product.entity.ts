import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('lazada_products')
export class LazadaProduct {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'campaign_id', type: 'varchar', length: 50 })
  campaignId: string;

  @Column({ name: 'activity_id', type: 'varchar', length: 20 })
  activityId: string;

  @Column({ name: 'item_id', type: 'varchar', length: 50 })
  itemId: string;

  @Column({ name: 'title', type: 'text' })
  title: string;

  @Column({ name: 'price', type: 'varchar', length: 50, nullable: true })
  price: string;

  @Column({
    name: 'discount_percent',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  discountPercent: string;

  @Column({ name: 'commission', type: 'varchar', length: 20, nullable: true })
  commission: string;

  @Column({ name: 'sold_count', type: 'varchar', length: 50, nullable: true })
  soldCount: string;

  @Column({ name: 'link', type: 'text', nullable: true })
  link: string;

  @Column({ name: 'affiliate_link', type: 'text', nullable: true })
  affiliateLink: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string;

  @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
  rawData: Record<string, unknown>;

  @Column({ name: 'synced_at', type: 'timestamptz' })
  syncedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
