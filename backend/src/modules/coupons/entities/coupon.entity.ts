import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

@Entity({ name: 'coupons' })
export class Coupon {
  @PrimaryGeneratedColumn()
  id: number;

  // ── Coupon Info ──────────────────────────────────────────

  @Column({ name: 'code', type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  // ── Discount Config ─────────────────────────────────────

  @Column({
    name: 'discount_type',
    type: 'varchar',
    length: 20,
    default: 'percentage',
  })
  discountType: string;

  @Column({
    name: 'discount_value',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  discountValue: number;

  @Column({
    name: 'max_discount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  maxDiscount: number | null;

  @Column({
    name: 'min_spend',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  minSpend: number;

  // ── Scope ───────────────────────────────────────────────

  @Column({ name: 'merchant_id', type: 'int', nullable: true })
  merchantId: number | null;

  @Column({ name: 'category_id', type: 'int', nullable: true })
  categoryId: number | null;

  @Column({ name: 'platform', type: 'varchar', length: 50, nullable: true })
  platform: string | null;

  // ── Limits ──────────────────────────────────────────────

  @Column({ name: 'total_quantity', type: 'int', nullable: true })
  totalQuantity: number | null;

  @Column({ name: 'used_count', type: 'int', default: 0 })
  usedCount: number;

  @Column({ name: 'per_user_limit', type: 'int', default: 1 })
  perUserLimit: number;

  // ── Validity ────────────────────────────────────────────

  @Column({ name: 'starts_at', type: 'timestamp', default: () => 'NOW()' })
  startsAt: Date;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  // ── Display ─────────────────────────────────────────────

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ name: 'is_public', type: 'boolean', default: true })
  isPublic: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  // ── Metadata ────────────────────────────────────────────

  @Column({ name: 'terms', type: 'text', nullable: true })
  terms: string | null;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // ── Relations ───────────────────────────────────────────

  @OneToMany(() => CouponClaim, (claim) => claim.coupon)
  claims: CouponClaim[];
}

@Entity({ name: 'coupon_claims' })
export class CouponClaim {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'coupon_id', type: 'int' })
  couponId: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'status', type: 'varchar', length: 20, default: 'saved' })
  status: string;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'order_id', type: 'varchar', length: 100, nullable: true })
  orderId: string | null;

  @Column({
    name: 'discount_applied',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  discountApplied: number | null;

  @Column({ name: 'claimed_at', type: 'timestamp', default: () => 'NOW()' })
  claimedAt: Date;

  // ── Relations ───────────────────────────────────────────

  @ManyToOne(() => Coupon, (coupon) => coupon.claims)
  @JoinColumn({ name: 'coupon_id' })
  coupon: Coupon;
}
