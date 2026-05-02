import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  UpdateDateColumn,
} from 'typeorm';

@Entity('shopee_lb_shops')
export class ShopeeLbShop {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'shop_id', type: 'varchar', length: 30, unique: true })
  @Index()
  shopId: string;

  @Column({ name: 'shop_name', type: 'varchar', length: 200, nullable: true })
  shopName: string | null;

  @Column({
    name: 'shop_location',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  shopLocation: string | null;

  @Column({ name: 'is_official', type: 'boolean', default: false })
  isOfficial: boolean;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ name: 'total_appearances', type: 'int', default: 0 })
  totalAppearances: number;

  @Column({ name: 'total_products_seen', type: 'int', default: 0 })
  totalProductsSeen: number;

  @Column({
    name: 'avg_rating',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  avgRating: number | null;

  @Column({
    name: 'last_rating',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  lastRating: number | null;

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
