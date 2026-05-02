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
import { Merchant } from '@modules/merchants/entities/merchant.entity';
import { ClickTracking } from '@modules/tracking/entities/click-tracking.entity';
import { TransactionStatus } from '@common/interfaces';

/**
 * Cashback Transaction Entity
 * Represents a cashback transaction
 */
@Entity('cashback_transactions')
export class CashbackTransaction {
  @PrimaryGeneratedColumn({ name: 'transaction_id' })
  transactionId: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'merchant_id', type: 'int' })
  @Index()
  merchantId: number;

  @ManyToOne(() => Merchant)
  @JoinColumn({ name: 'merchant_id' })
  merchant: Merchant;

  @Column({ name: 'click_id', type: 'int', nullable: true })
  clickId: number | null;

  @ManyToOne(() => ClickTracking, { nullable: true })
  @JoinColumn({ name: 'click_id' })
  click: ClickTracking | null;

  @Column({ name: 'order_id', type: 'varchar', length: 100 })
  orderId: string;

  @Column({ name: 'item_name', type: 'varchar', length: 500, nullable: true })
  itemName: string | null;

  @Column({
    name: 'order_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  orderAmount: number;

  @Column({
    name: 'cashback_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
  })
  cashbackAmount: number;

  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackRate: number;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  @Index()
  status: TransactionStatus;

  @Column({ name: 'purchase_date', type: 'timestamp' })
  purchaseDate: Date;

  @Column({ name: 'confirmed_date', type: 'timestamp', nullable: true })
  confirmedDate: Date | null;

  @Column({ name: 'approved_date', type: 'timestamp', nullable: true })
  approvedDate: Date | null;

  @Column({ name: 'rejected_date', type: 'timestamp', nullable: true })
  rejectedDate: Date | null;

  @Column({ name: 'estimated_approve_date', type: 'timestamp', nullable: true })
  estimatedApproveDate: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
