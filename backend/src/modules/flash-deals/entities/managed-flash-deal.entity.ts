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
import { User } from '@modules/users/entities/user.entity';

/**
 * Managed Flash Deal Entity
 * Admin-created flash deals with time windows, custom pricing, and cashback
 */
@Entity({ name: 'managed_flash_deals' })
export class ManagedFlashDeal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'merchant_id', type: 'int', nullable: true })
  merchantId: number | null;

  @Column({
    name: 'merchant_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  merchantName: string | null;

  @Column({ name: 'product_url', type: 'text', nullable: true })
  productUrl: string | null;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({
    name: 'original_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  originalPrice: number | null;

  @Column({ name: 'deal_price', type: 'decimal', precision: 15, scale: 2 })
  dealPrice: number;

  @Column({ name: 'discount_percent', type: 'int', default: 0 })
  discountPercent: number;

  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackRate: number;

  @Column({ name: 'cashback_extra', type: 'text', nullable: true })
  cashbackExtra: string | null;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ type: 'int', default: 0 })
  sold: number;

  @Column({ name: 'start_time', type: 'timestamp' })
  @Index()
  startTime: Date;

  @Column({ name: 'end_time', type: 'timestamp' })
  endTime: Date;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @Index()
  isActive: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'int', default: 0 })
  priority: number;

  @Column({
    name: 'deal_type',
    type: 'varchar',
    length: 50,
    default: 'flash_sale',
  })
  dealType: string;

  @Column({ type: 'varchar', length: 50, default: 'shopee' })
  platform: string;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
