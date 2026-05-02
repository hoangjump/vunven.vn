import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export interface DeviceInfo {
  deviceId: string;
  activatedAt: string;
}

@Entity('partner_license_keys')
export class PartnerLicenseKey {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'license_key', type: 'varchar', length: 20, unique: true })
  @Index()
  licenseKey: string;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  @Index()
  userId: number | null;

  @Column({ name: 'plan_id', type: 'int', nullable: true })
  planId: number | null;

  @Column({ type: 'varchar', length: 10, default: 'free' })
  tier: string;

  @Column({
    name: 'billing_cycle',
    type: 'varchar',
    length: 10,
    default: 'monthly',
  })
  billingCycle: string;

  @Column({ type: 'varchar', length: 20, default: 'unused' })
  @Index()
  status: string;

  @Column({ name: 'max_devices', type: 'int', default: 2 })
  maxDevices: number;

  @Column({ name: 'active_devices', type: 'jsonb', default: () => "'[]'" })
  activeDevices: DeviceInfo[];

  @Column({ name: 'activated_at', type: 'timestamptz', nullable: true })
  activatedAt: Date | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  @Index()
  expiresAt: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @Column({
    name: 'revoke_reason',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  revokeReason: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({ name: 'generated_by', type: 'int', nullable: true })
  generatedBy: number | null;

  @Column({ name: 'batch_id', type: 'varchar', length: 50, nullable: true })
  @Index()
  batchId: string | null;

  // Relations
  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
