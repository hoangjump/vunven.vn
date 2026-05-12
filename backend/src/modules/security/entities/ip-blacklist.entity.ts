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
 * IP Blacklist Entity
 * Defines blocked IP addresses for security
 */
@Entity({ name: 'ip_blacklist' })
export class IpBlacklist {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'ip_address', length: 45, unique: true })
  ipAddress: string;

  @Column({ name: 'cidr', length: 45, nullable: true })
  cidr: string;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ name: 'threat_type', length: 50, nullable: true })
  threatType: string;

  @Column({ name: 'expires_at', nullable: true })
  expiresAt: Date;

  @Column({ name: 'created_by', nullable: true })
  createdBy: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  creator: User;
}
