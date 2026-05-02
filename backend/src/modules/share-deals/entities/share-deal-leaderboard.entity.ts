import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * ShareDealLeaderboard Entity
 * Monthly leaderboard for share deal earnings
 */
@Entity('share_deal_leaderboard')
@Unique(['userId', 'periodMonth'])
export class ShareDealLeaderboard {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @Column({ name: 'period_month', type: 'varchar', length: 7 })
  @Index()
  periodMonth: string; // Format: YYYY-MM

  // Stats
  @Column({ name: 'total_shares', type: 'int', default: 0 })
  totalShares: number;

  @Column({ name: 'total_clicks', type: 'int', default: 0 })
  totalClicks: number;

  @Column({ name: 'total_conversions', type: 'int', default: 0 })
  totalConversions: number;

  @Column({
    name: 'total_bonus_vnd',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalBonusVnd: number;

  @Column({ name: 'total_bonus_xu', type: 'int', default: 0 })
  totalBonusXu: number;

  // Ranking
  @Column({ name: 'rank_position', type: 'int', nullable: true })
  @Index()
  rankPosition: number | null;

  // Monthly reward distribution
  @Column({ name: 'reward_xu', type: 'int', default: 0 })
  rewardXu: number;

  @Column({
    name: 'reward_distributed_at',
    type: 'timestamptz',
    nullable: true,
  })
  rewardDistributedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
