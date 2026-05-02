import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * User MFA Settings Entity
 * Stores multi-factor authentication settings
 */
@Entity({ name: 'user_mfa_settings' })
export class UserMfaSettings {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'mfa_type', length: 20 })
  mfaType: 'totp' | 'telegram';

  @Column({ name: 'secret_key', length: 255, nullable: true })
  secretKey: string;

  @Column({ name: 'backup_codes', type: 'text', array: true, nullable: true })
  backupCodes: string[];

  @Column({ name: 'is_enabled', default: false })
  isEnabled: boolean;

  @Column({ name: 'verified_at', nullable: true })
  verifiedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
