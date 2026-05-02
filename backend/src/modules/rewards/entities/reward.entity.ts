import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Reward entity - represents vouchers/gifts that can be redeemed with coins
 */
@Entity('rewards')
export class Reward {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 30 })
  type: string; // 'voucher_shopee', 'voucher_lazada', 'phone_card', 'gift', 'lucky_draw'

  @Column({ name: 'coin_cost', type: 'bigint' })
  coinCost: number;

  @Column({ name: 'vnd_value', type: 'decimal', precision: 12, scale: 2 })
  vndValue: number;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl: string;

  @Column({ type: 'int', default: -1 }) // -1 = unlimited
  stock: number;

  @Column({ name: 'redeemed_count', type: 'int', default: 0 })
  redeemedCount: number;

  @Column({ name: 'limit_per_user', type: 'int', nullable: true })
  limitPerUser: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'valid_from', type: 'timestamp', nullable: true })
  validFrom: Date;

  @Column({ name: 'valid_until', type: 'timestamp', nullable: true })
  validUntil: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

/**
 * Reward redemption entity - tracks user redemptions
 */
@Entity('reward_redemptions')
export class RewardRedemption {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'reward_id' })
  rewardId: number;

  @Column({ name: 'coin_spent', type: 'bigint' })
  coinSpent: number;

  @Column({ name: 'vnd_value', type: 'decimal', precision: 12, scale: 2 })
  vndValue: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'processing' | 'delivered' | 'cancelled' | 'expired';

  @Column({
    name: 'voucher_code',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  voucherCode: string;

  @Column({ name: 'voucher_expires_at', type: 'timestamp', nullable: true })
  voucherExpiresAt: Date;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ name: 'admin_note', type: 'text', nullable: true })
  adminNote: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'delivered_at', type: 'timestamp', nullable: true })
  deliveredAt: Date;
}
