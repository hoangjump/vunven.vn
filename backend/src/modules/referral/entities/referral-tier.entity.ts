import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity({ name: 'referral_tiers' })
export class ReferralTier {
  @PrimaryGeneratedColumn()
  id: number;

  // ── Tier Info ───────────────────────────────────────────

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  // ── Qualification ───────────────────────────────────────

  @Column({ name: 'min_referrals', type: 'int', default: 0 })
  minReferrals: number;

  @Column({
    name: 'min_total_earnings',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  minTotalEarnings: number;

  // ── Commission ──────────────────────────────────────────

  @Column({
    name: 'commission_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 5.0,
  })
  commissionRate: number;

  @Column({ name: 'bonus_xu', type: 'int', default: 0 })
  bonusXu: number;

  @Column({ name: 'validity_days', type: 'int', default: 30 })
  validityDays: number;

  // ── Display ─────────────────────────────────────────────

  @Column({ name: 'icon', type: 'varchar', length: 50, nullable: true })
  icon: string | null;

  @Column({ name: 'color', type: 'varchar', length: 20, nullable: true })
  color: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  // ── Status ──────────────────────────────────────────────

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity({ name: 'user_referral_tiers' })
export class UserReferralTier {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'tier_id', type: 'int' })
  tierId: number;

  @Column({ name: 'referral_count', type: 'int', default: 0 })
  referralCount: number;

  @Column({
    name: 'total_earnings',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalEarnings: number;

  @Column({ name: 'achieved_at', type: 'timestamp', default: () => 'NOW()' })
  achievedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'is_current', type: 'boolean', default: true })
  isCurrent: boolean;

  // ── Relations ───────────────────────────────────────────

  @ManyToOne(() => ReferralTier)
  @JoinColumn({ name: 'tier_id' })
  tier: ReferralTier;
}
