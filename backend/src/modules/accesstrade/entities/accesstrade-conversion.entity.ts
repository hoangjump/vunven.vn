import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * AccessTrade Conversions
 * Lưu trữ conversions từ AccessTrade API
 */
@Entity('accesstrade_conversions')
export class AccessTradeConversion {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'region', type: 'varchar', length: 50 })
  region: string; // 'vn', 'th', etc.

  // ===== Conversion Info from AccessTrade =====
  @Index()
  @Column({ name: 'conversion_id', type: 'varchar', length: 100 })
  conversionId: string; // Conversion ID từ AccessTrade

  @Column({
    name: 'transaction_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  transactionId: string; // Transaction ID

  @Index()
  @Column({ name: 'click_id', type: 'varchar', length: 100, nullable: true })
  clickId: string; // Click ID

  // ===== Sub IDs (để map với user của mình) =====
  @Index()
  @Column({ name: 'sub_id1', type: 'varchar', length: 100, nullable: true })
  subId1: string; // Sub ID 1 (user_id)

  @Column({ name: 'sub_id2', type: 'varchar', length: 100, nullable: true })
  subId2: string;

  @Column({ name: 'sub_id3', type: 'varchar', length: 100, nullable: true })
  subId3: string;

  // ===== Merchant Info =====
  @Column({ name: 'merchant_id', type: 'varchar', length: 100, nullable: true })
  merchantId: string;

  @Column({
    name: 'merchant_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  merchantName: string;

  @Column({ name: 'campaign_id', type: 'varchar', length: 100, nullable: true })
  campaignId: string;

  @Column({
    name: 'campaign_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  campaignName: string;

  // ===== Product Info =====
  @Column({
    name: 'product_name',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  productName: string;

  @Column({
    name: 'product_category',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  productCategory: string;

  @Column({ name: 'quantity', type: 'int', default: 1 })
  quantity: number;

  // ===== Pricing =====
  @Column({
    name: 'sale_amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  saleAmount: number; // Giá trị đơn hàng

  @Column({ name: 'currency', type: 'varchar', length: 10, default: 'VND' })
  currency: string;

  // ===== Commission from AccessTrade =====
  @Column({
    name: 'commission_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  commissionRate: number;

  @Column({
    name: 'commission',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  commission: number; // Commission từ AccessTrade

  // ===== Cashback cho User =====
  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackRate: number;

  @Column({
    name: 'cashback_amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  cashbackAmount: number;

  // ===== Status =====
  @Column({ name: 'status', type: 'varchar', length: 50, default: 'pending' })
  status: string; // 'pending', 'approved', 'rejected', 'paid'

  @Column({
    name: 'accesstrade_status',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accessTradeStatus: string; // Status từ API: pending, approved, rejected

  // ===== Dates =====
  @Column({ name: 'click_time', type: 'timestamp', nullable: true })
  clickTime: Date;

  @Column({ name: 'conversion_time', type: 'timestamp', nullable: true })
  conversionTime: Date;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ name: 'estimated_approve_date', type: 'timestamp', nullable: true })
  estimatedApproveDate: Date;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date;

  // ===== Internal tracking =====
  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number | null; // User ID của platform (null nếu có vunven nhưng ko match refCode)

  @Column({ name: 'cashback_transaction_id', type: 'int', nullable: true })
  cashbackTransactionId: number; // Link to cashback_transactions

  @Column({ name: 'is_processed', type: 'boolean', default: false })
  isProcessed: boolean; // Đã xử lý cashback chưa

  @Column({ name: 'coins_credited', type: 'boolean', default: false })
  coinsCredited: boolean; // Đã cộng hạt gạo cho user chưa

  @Column({ name: 'coins_credited_at', type: 'timestamp', nullable: true })
  coinsCreditedAt: Date; // Thời gian cộng hạt gạo

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
