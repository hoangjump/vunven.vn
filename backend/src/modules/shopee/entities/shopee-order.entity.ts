import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Shopee Affiliate Orders
 * Lưu trữ đơn hàng từ Shopee Affiliate API
 *
 * IMPORTANT: Sử dụng explicit `name` cho mọi column vì project KHÔNG dùng naming strategy.
 * TypeORM mặc định dùng property name (camelCase) làm column name,
 * nhưng database dùng snake_case → phải map thủ công.
 */
@Entity('shopee_orders')
export class ShopeeOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'region', type: 'varchar', length: 50 })
  region: string; // 'vn', 'th', etc.

  // ===== Order Info from Shopee =====
  @Index()
  @Column({ name: 'order_id', type: 'varchar', length: 100 })
  orderId: string; // Order ID từ Shopee

  @Column({ name: 'order_sn', type: 'varchar', length: 100, nullable: true })
  orderSn: string; // Order Serial Number

  @Index()
  @Column({ name: 'tracking_id', type: 'varchar', length: 100, nullable: true })
  trackingId: string; // Click ID / Tracking ID của mình

  // ===== Sub IDs từ Shopee Affiliate =====
  @Index()
  @Column({ name: 'sub_id1', type: 'varchar', length: 100, nullable: true })
  subId1: string; // Platform name (VunVen) - Admin thấy tất cả

  @Index()
  @Column({ name: 'sub_id2', type: 'varchar', length: 100, nullable: true })
  subId2: string; // User ref code - User chỉ thấy của họ

  @Index()
  @Column({ name: 'sub_id3', type: 'varchar', length: 100, nullable: true })
  subId3: string; // Share code for Share Deal feature

  @Column({ name: 'utm_content', type: 'varchar', length: 255, nullable: true })
  utmContent: string; // Raw utm_content từ Shopee (subId1----subId2----subId3)

  // ===== Product Info =====
  @Column({ name: 'item_id', type: 'bigint', nullable: true })
  itemId: number;

  @Index()
  @Column({ name: 'model_id', type: 'varchar', length: 100, nullable: true })
  modelId: string; // Model/variant ID (size, color, etc.)

  @Column({ name: 'item_name', type: 'varchar', length: 500, nullable: true })
  itemName: string;

  @Column({ name: 'shop_id', type: 'bigint', nullable: true })
  shopId: number;

  @Column({ name: 'shop_name', type: 'varchar', length: 255, nullable: true })
  shopName: string;

  @Column({ name: 'quantity', type: 'int', default: 1 })
  quantity: number;

  // ===== Pricing =====
  @Column({
    name: 'item_price',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  itemPrice: number; // Giá sản phẩm

  @Column({
    name: 'order_amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  orderAmount: number; // Tổng đơn hàng

  @Column({ name: 'currency', type: 'varchar', length: 10, default: 'VND' })
  currency: string;

  // ===== Commission from Shopee =====
  @Column({
    name: 'commission_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  commissionRate: number; // % commission

  @Column({
    name: 'estimated_commission',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  estimatedCommission: number; // Commission dự kiến

  @Column({
    name: 'actual_commission',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  actualCommission: number; // Commission thực tế (sau khi confirm)

  // ===== Cashback cho User =====
  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackRate: number; // % cashback cho user

  @Column({
    name: 'cashback_amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  cashbackAmount: number; // Số tiền cashback

  // ===== Order Status from Shopee =====
  @Column({ name: 'shopee_status', type: 'varchar', length: 50 })
  shopeeStatus: string; // pending, approved, rejected, completed

  @Column({
    name: 'internal_status',
    type: 'varchar',
    length: 50,
    default: 'pending',
  })
  internalStatus: string; // pending, processed, paid

  @Column({ name: 'coins_credited', type: 'boolean', default: false })
  coinsCredited: boolean; // Đã cộng hạt gạo cho user chưa

  @Column({ name: 'coins_credited_at', type: 'timestamp', nullable: true })
  coinsCreditedAt: Date; // Thời gian cộng hạt gạo

  @Column({ name: 'order_time', type: 'timestamp', nullable: true })
  orderTime: Date; // Thời gian đặt hàng

  @Column({ name: 'completed_time', type: 'timestamp', nullable: true })
  completedTime: Date; // Thời gian hoàn thành

  @Column({ name: 'approved_time', type: 'timestamp', nullable: true })
  approvedTime: Date; // Thời gian approved commission

  // ===== Category =====
  @Column({ name: 'category_id', type: 'varchar', length: 100, nullable: true })
  categoryId: string;

  @Column({
    name: 'category_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  categoryName: string;

  // ===== User Reference =====
  @Index()
  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number; // User ID trong hệ thống của mình

  @Column({ name: 'transaction_id', type: 'int', nullable: true })
  transactionId: number; // Link đến cashback_transactions

  // ===== Raw Data =====
  @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
  rawData: Record<string, any>; // Data gốc từ Shopee API

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'synced_at', type: 'timestamp', nullable: true })
  syncedAt: Date; // Lần cuối sync từ Shopee
}
