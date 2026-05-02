import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';

/**
 * User Entity
 * Represents a user in the cashback platform
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ name: 'user_id' })
  userId: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  @Index()
  email: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  passwordHash: string | null;

  @Column({
    name: 'google_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true,
  })
  @Index()
  googleId: string | null;

  @Column({
    name: 'facebook_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true,
  })
  @Index()
  facebookId: string | null;

  @Column({ name: 'full_name', type: 'varchar', length: 100 })
  fullName: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatar: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  balance: number;

  @Column({ name: 'coin_balance', type: 'bigint', default: 0 })
  coinBalance: number;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'user',
    comment: 'User role: user, staff, super_admin',
  })
  role: string;

  @Column({
    name: 'referral_code',
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: true,
  })
  @Index()
  referralCode: string | null;

  @Column({ name: 'referred_by', type: 'int', nullable: true })
  referredBy: number | null;

  // Bank information for withdrawal
  @Column({ name: 'bank_name', type: 'varchar', length: 100, nullable: true })
  bankName: string | null;

  @Column({
    name: 'bank_account_number',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  bankAccountNumber: string | null;

  @Column({
    name: 'bank_account_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  bankAccountName: string | null;

  // Rank system
  @Column({
    name: 'rank_code',
    type: 'varchar',
    length: 20,
    default: 'trainee',
    comment: 'User rank: trainee, expert, elite, champion, master',
  })
  @Index()
  rankCode: string;

  @Column({ name: 'total_orders', type: 'int', default: 0 })
  totalOrders: number;

  @Column({
    name: 'total_cashback_earned',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalCashbackEarned: number;

  @Column({ name: 'rank_updated_at', type: 'timestamp', nullable: true })
  rankUpdatedAt: Date | null;

  @Column({
    name: 'api_token',
    type: 'varchar',
    length: 64,
    unique: true,
    nullable: true,
    comment: 'Personal API token for iPhone Shortcuts integration',
  })
  @Index()
  apiToken: string | null;

  @Column({
    name: 'telegram_id',
    type: 'varchar',
    length: 50,
    unique: true,
    nullable: true,
    comment: 'Telegram user ID for bot linking',
  })
  @Index()
  telegramId: string | null;

  @Column({
    name: 'withdrawal_otp_enabled',
    type: 'boolean',
    default: false,
    comment: 'Require OTP verification for withdrawal requests',
  })
  withdrawalOtpEnabled: boolean;

  @Column({
    name: 'account_status',
    type: 'varchar',
    length: 32,
    default: 'active',
    comment: 'Account lifecycle status: active, deletion_scheduled, deleted',
  })
  @Index()
  accountStatus: string;

  @Column({ name: 'deletion_requested_at', type: 'timestamp', nullable: true })
  deletionRequestedAt: Date | null;

  @Column({ name: 'scheduled_deletion_at', type: 'timestamp', nullable: true })
  scheduledDeletionAt: Date | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'referred_by' })
  referrer: User | null;

  @OneToMany(() => User, (user: User) => user.referrer)
  referrals: User[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * Alias for referralCode — used as subId2 in Shopee affiliate links
   */
  get refCode(): string | null {
    return this.referralCode;
  }

  /**
   * Hide sensitive fields when converting to JSON
   */
  toJSON() {
    const userWithoutSensitive = { ...this } as Partial<User>;
    delete userWithoutSensitive.passwordHash;
    delete userWithoutSensitive.googleId;
    delete userWithoutSensitive.facebookId;
    delete userWithoutSensitive.apiToken;
    delete userWithoutSensitive.telegramId;
    return userWithoutSensitive;
  }
}
