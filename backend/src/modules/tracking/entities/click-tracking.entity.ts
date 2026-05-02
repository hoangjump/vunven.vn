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
import { CashbackOffer } from '@modules/cashback/entities/cashback-offer.entity';

/**
 * Click Tracking Entity
 * Tracks user clicks on merchant offers
 */
@Entity('click_tracking')
export class ClickTracking {
  @PrimaryGeneratedColumn({ name: 'click_id' })
  clickId: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'offer_id', type: 'int' })
  offerId: number;

  @ManyToOne(() => CashbackOffer)
  @JoinColumn({ name: 'offer_id' })
  offer: CashbackOffer;

  @Column({
    name: 'tracking_token',
    type: 'varchar',
    length: 100,
    unique: true,
  })
  @Index()
  trackingToken: string;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  @CreateDateColumn({ name: 'clicked_at' })
  clickedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'is_converted', type: 'boolean', default: false })
  isConverted: boolean;
}
