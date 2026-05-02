import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Loại giao dịch hạt gạo
 */
export enum CoinTransactionType {
  CASHBACK = 'cashback', // Nhận từ mua sắm
  WITHDRAW = 'withdraw', // Đổi thưởng
  REDEEM = 'redeem', // Đổi voucher/quà
  BONUS = 'bonus', // Thưởng từ hệ thống
  REFERRAL = 'referral', // Thưởng giới thiệu
  REFEREE = 'referee', // Thưởng được giới thiệu
  ADJUSTMENT = 'adjustment', // Admin điều chỉnh
  MIGRATION = 'migration', // Chuyển từ balance cũ
}

/**
 * Coin Transaction Entity
 * Lịch sử giao dịch hạt gạo
 */
@Entity('coin_transactions')
export class CoinTransaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'brand', type: 'varchar', length: 32, default: 'vunven' })
  brand: string;

  @Column({ name: 'source_app', type: 'varchar', length: 32, default: 'vunven' })
  sourceApp: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  /** Số hạt gạo (+/-) */
  @Column({ type: 'bigint' })
  amount: number;

  /** Số dư sau giao dịch */
  @Column({ name: 'balance_after', type: 'bigint' })
  balanceAfter: number;

  /** Loại giao dịch */
  @Column({ type: 'varchar', length: 30 })
  type: CoinTransactionType;

  /** Tỷ giá áp dụng */
  @Column({
    name: 'rate_applied',
    type: 'decimal',
    precision: 10,
    scale: 4,
    nullable: true,
  })
  rateApplied: number | null;

  /** Giá trị VND tương đương */
  @Column({
    name: 'vnd_equivalent',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  vndEquivalent: number | null;

  /** Loại reference (transaction, withdrawal, reward, etc) */
  @Column({
    name: 'reference_type',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  referenceType: string | null;

  /** ID của reference */
  @Column({
    name: 'reference_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  referenceId: string | null;

  /** Mô tả */
  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Metadata bổ sung */
  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
