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
 * User Login History Entity
 * Tracks every login attempt (success/fail) for security auditing
 */
@Entity({ name: 'user_login_history' })
@Index('idx_login_history_user_id', ['userId', 'createdAt'])
@Index('idx_login_history_email', ['email', 'createdAt'])
@Index('idx_login_history_ip', ['ipAddress', 'createdAt'])
export class UserLoginHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', nullable: true })
  userId: number;

  @Column({ name: 'email', length: 255 })
  email: string;

  @Column({ name: 'ip_address', length: 45, nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @Column({ name: 'device_type', length: 20, nullable: true })
  deviceType: string;

  @Column({ name: 'browser', length: 50, nullable: true })
  browser: string;

  @Column({ name: 'browser_version', length: 20, nullable: true })
  browserVersion: string;

  @Column({ name: 'os', length: 50, nullable: true })
  os: string;

  @Column({ name: 'os_version', length: 30, nullable: true })
  osVersion: string;

  @Column({ name: 'country', length: 100, nullable: true })
  country: string;

  @Column({ name: 'city', length: 100, nullable: true })
  city: string;

  @Column({
    name: 'login_method',
    length: 20,
    default: 'password',
  })
  loginMethod: string;

  @Column({
    name: 'status',
    length: 20,
    default: 'success',
  })
  status: string;

  @Column({ name: 'failure_reason', length: 100, nullable: true })
  failureReason: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
