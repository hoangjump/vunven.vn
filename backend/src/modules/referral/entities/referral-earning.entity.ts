import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Referral Earning Entity
 * Tracks referral commissions (5% of referred user's cashback)
 */
@Entity('referral_earnings')
export class ReferralEarning {
  @PrimaryGeneratedColumn({ name: 'referral_earning_id' })
  referralEarningId: number;

  @Column({ name: 'referrer_id', type: 'int' })
  @Index()
  referrerId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'referrer_id' })
  referrer: User;

  @Column({ name: 'referred_user_id', type: 'int' })
  @Index()
  referredUserId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'referred_user_id' })
  referredUser: User;

  @Column({ name: 'transaction_id', type: 'int', nullable: true })
  @Index()
  transactionId: number | null;

  @Column({
    name: 'source_cashback_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  sourceCashbackAmount: number | null;

  @Column({
    name: 'commission_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 5.0,
  })
  commissionRate: number;

  @Column({ name: 'bonus_amount', type: 'decimal', precision: 10, scale: 2 })
  bonusAmount: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'paid';

  @CreateDateColumn({ name: 'earned_at' })
  earnedAt: Date;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date | null;
}
