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
 * IP Whitelist Entity
 * Defines allowed IP addresses for admin access
 */
@Entity({ name: 'ip_whitelist' })
export class IpWhitelist {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'ip_address', length: 45, unique: true })
  ipAddress: string;

  @Column({ name: 'cidr', length: 45, nullable: true })
  cidr: string;

  @Column({ type: 'text', nullable: true })
  description: string;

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
