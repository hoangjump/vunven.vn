import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Payment Record - Lưu lịch sử giao dịch PayOS
 */
@Entity('payment_records')
export class PaymentRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', nullable: true })
  userId: number;

  @Column({ name: 'order_code', unique: true })
  orderCode: string;

  @Column({ type: 'bigint', name: 'amount' })
  amount: number; // Số tiền (VND)

  @Column({ name: 'description', length: 500, nullable: true })
  description: string;

  @Column({ name: 'payment_status', length: 50, default: 'PENDING' })
  paymentStatus: 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED';

  @Column({ name: 'transaction_code', length: 100, nullable: true })
  transactionCode: string; // Mã giao dịch từ PayOS

  @Column({ type: 'jsonb', name: 'payos_data', nullable: true })
  payosData: Record<string, unknown>; // Dữ liệu đầy đủ từ PayOS

  @Column({ name: 'cancel_url', length: 500, nullable: true })
  cancelUrl: string;

  @Column({ name: 'return_url', length: 500, nullable: true })
  returnUrl: string;

  @Column({ name: 'checkout_url', length: 500, nullable: true })
  checkoutUrl: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
  cancelledAt: Date;

  // Payment type: NAP_TIEN (nạp tiền), RUT_XU (rút hạt gạo), etc.
  @Column({ name: 'payment_type', length: 50, default: 'NAP_TIEN' })
  paymentType: 'NAP_TIEN' | 'MUA_XU' | 'DICH_VU' | 'PARTNER_SUB';

  // Reference to related entity (e.g., withdrawal_id, order_id)
  @Column({ name: 'reference_id', nullable: true })
  referenceId: number;

  @Column({ name: 'reference_type', length: 50, nullable: true })
  referenceType: string; // e.g., 'withdrawal', 'coin_purchase'
}
