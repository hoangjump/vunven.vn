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
 * Security Event Entity
 * Tracks all security-related events for monitoring and audit
 */
@Entity({ name: 'security_events' })
export class SecurityEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'event_type', length: 50 })
  @Index()
  eventType: string;

  @Column({ length: 20, default: 'medium' })
  @Index()
  severity: 'low' | 'medium' | 'high' | 'critical';

  @Column({ name: 'user_id', nullable: true })
  @Index('idx_security_events_user')
  userId: number;

  @Column({ name: 'ip_address', length: 45, nullable: true })
  @Index('idx_security_events_ip')
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @Column({ name: 'details', type: 'jsonb', default: {} })
  details: Record<string, unknown>;

  @Column({ name: 'action_taken', length: 100, nullable: true })
  actionTaken: string;

  @Column({ default: false })
  @Index()
  resolved: boolean;

  @Column({ name: 'resolved_at', nullable: true })
  resolvedAt: Date;

  @Column({ name: 'resolved_by', nullable: true })
  resolvedBy: number;

  @CreateDateColumn({ name: 'created_at' })
  @Index('idx_security_events_created')
  createdAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'resolved_by' })
  resolver: User;
}
