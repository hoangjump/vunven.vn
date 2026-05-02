import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { PartnerProfile } from './partner-profile.entity';

/**
 * Partner Subscription Entity
 * Tracks subscription history for partners
 */
@Entity('partner_subscriptions')
export class PartnerSubscription {
  @PrimaryGeneratedColumn({ name: 'subscription_id' })
  subscriptionId: number;

  @Column({ name: 'partner_id', type: 'int' })
  @Index()
  partnerId: number;

  @Column({ type: 'varchar', length: 10 })
  tier: string;

  @Column({ type: 'bigint' })
  amount: number;

  @Column({ name: 'payment_id', type: 'int', nullable: true })
  paymentId: number | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  @Index()
  status: string;

  // Relations
  @ManyToOne(() => PartnerProfile, { nullable: false })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerProfile;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
