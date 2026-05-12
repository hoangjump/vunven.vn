import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Security Alert Entity
 * Auto-generated alerts for critical security events
 */
@Entity({ name: 'security_alerts' })
export class SecurityAlert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'alert_type', length: 50 })
  alertType: string;

  @Column({ length: 20 })
  severity: 'low' | 'medium' | 'high' | 'critical';

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>;

  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  @Column({ name: 'is_resolved', default: false })
  isResolved: boolean;

  @Column({ name: 'resolved_by', nullable: true })
  resolvedBy: number;

  @Column({ name: 'resolved_at', nullable: true })
  resolvedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'resolved_by' })
  resolver: User;
}
