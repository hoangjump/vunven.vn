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
import { ProductPriceHistory } from './product-price-history.entity';

/**
 * Price Alert Entity
 * User sets a target price → gets notified when price drops to/below target
 */
@Entity({ name: 'price_alerts' })
export class PriceAlert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'product_price_history_id', type: 'int', nullable: true })
  productPriceHistoryId: number | null;

  @ManyToOne(() => ProductPriceHistory, { nullable: true })
  @JoinColumn({ name: 'product_price_history_id' })
  productPriceHistory: ProductPriceHistory | null;

  @Column({ name: 'platform', type: 'varchar', length: 50, default: 'shopee' })
  platform: string;

  @Column({ name: 'product_url', type: 'text' })
  productUrl: string;

  @Column({
    name: 'product_name',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  productName: string | null;

  @Column({ name: 'product_image', type: 'text', nullable: true })
  productImage: string | null;

  @Column({
    name: 'current_price_at_creation',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  currentPriceAtCreation: number;

  @Column({ name: 'target_price', type: 'decimal', precision: 15, scale: 2 })
  targetPrice: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @Index()
  isActive: boolean;

  @Column({ name: 'is_triggered', type: 'boolean', default: false })
  isTriggered: boolean;

  @Column({
    name: 'triggered_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  triggeredPrice: number | null;

  @Column({ name: 'triggered_at', type: 'timestamp', nullable: true })
  triggeredAt: Date | null;

  @Column({ name: 'notification_sent', type: 'boolean', default: false })
  notificationSent: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
