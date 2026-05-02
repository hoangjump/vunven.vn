import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Daily Checkin Entity
 * Lưu lịch sử check-in hàng ngày
 */
@Entity('daily_checkins')
export class DailyCheckin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  /** Ngày check-in (DATE only, no time) */
  @Column({ name: 'checkin_date', type: 'date' })
  checkinDate: string;

  /** hạt gạo base nhận được */
  @Column({ name: 'xu_earned', type: 'int', default: 10 })
  xuEarned: number;

  /** Số ngày liên tiếp tại thời điểm check-in */
  @Column({ name: 'streak_count', type: 'int', default: 1 })
  streakCount: number;

  /** hạt gạo bonus thêm cho streak milestone */
  @Column({ name: 'bonus_xu', type: 'int', default: 0 })
  bonusXu: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
