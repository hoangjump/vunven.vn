import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Rank Config Entity
 * Lưu cấu hình rank và weighted random cashback có thể điều chỉnh từ Admin
 * Áp dụng cho cả Shopee và AccessTrade
 */
@Entity('rank_configs')
export class RankConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  @Index()
  code: string; // 'trainee', 'expert', 'elite', 'champion', 'master'

  @Column({ type: 'varchar', length: 100 })
  name: string; // English name

  @Column({ name: 'name_vi', type: 'varchar', length: 100 })
  nameVi: string; // Vietnamese name

  @Column({ name: 'min_orders', type: 'int', default: 0 })
  minOrders: number; // Số đơn hàng tối thiểu để đạt rank

  // ===== Cashback Range =====
  @Column({
    name: 'cashback_min_percent',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 18,
  })
  cashbackMinPercent: number; // % cashback tối thiểu

  @Column({
    name: 'cashback_max_percent',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 28,
  })
  cashbackMaxPercent: number; // % cashback tối đa

  // ===== Weighted Range (phổ biến hơn) =====
  @Column({
    name: 'cashback_weight_low',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 18,
  })
  cashbackWeightLow: number; // Cận dưới của khoảng weighted

  @Column({
    name: 'cashback_weight_high',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 23,
  })
  cashbackWeightHigh: number; // Cận trên của khoảng weighted

  @Column({
    name: 'weight_factor',
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0.7,
  })
  weightFactor: number; // Xác suất rơi vào weighted range (0.0 - 1.0)

  // ===== Display =====
  @Column({
    name: 'badge_color',
    type: 'varchar',
    length: 20,
    default: '#A0522D',
  })
  badgeColor: string;

  @Column({
    name: 'color_hex',
    type: 'varchar',
    length: 20,
    default: '#A0522D',
  })
  colorHex: string;

  @Column({ name: 'badge_icon', type: 'varchar', length: 10, default: '🟤' })
  badgeIcon: string;

  // ===== Statistics =====
  @Column({
    name: 'avg_cashback',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 20,
  })
  avgCashback: number; // % cashback trung bình dự kiến

  @Column({
    name: 'company_retention',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 80,
  })
  companyRetention: number; // % công ty giữ lại

  @Column({
    name: 'cashback_bonus',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackBonus: number; // Bonus % so với rank thấp nhất

  // ===== Withdrawal Limits (VNĐ, 0 = unlimited) =====
  @Column({
    name: 'daily_withdrawal_limit',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  dailyWithdrawalLimit: number;

  @Column({
    name: 'monthly_withdrawal_limit',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  monthlyWithdrawalLimit: number;

  @Column({
    name: 'max_withdrawal_per_request',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  maxWithdrawalPerRequest: number;

  // ===== Active Flag =====
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number; // Thứ tự hiển thị

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
