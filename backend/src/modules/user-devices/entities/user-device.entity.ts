import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';

/**
 * User Device Entity
 * Persistent device registry — tracks devices across sessions
 * Used for push notifications, trusted device management, and device analytics
 */
@Entity({ name: 'user_devices' })
@Unique('uq_user_devices_user_device_brand', ['userId', 'deviceId', 'brand'])
@Index('idx_user_devices_user_id', ['userId'])
@Index('idx_user_devices_brand', ['brand'])
export class UserDevice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'brand', length: 32, default: 'vunven' })
  brand: string;

  @Column({ name: 'source_app', length: 32, default: 'vunven' })
  sourceApp: string;

  @Column({ name: 'device_id', length: 255 })
  deviceId: string;

  @Column({ name: 'device_name', length: 100, nullable: true })
  deviceName: string | null;

  @Column({ name: 'device_type', length: 20, default: 'unknown' })
  deviceType: string;

  @Column({ name: 'platform', length: 30, default: 'web' })
  platform: string;

  @Column({ name: 'browser', length: 100, nullable: true })
  browser: string | null;

  @Column({ name: 'os', length: 100, nullable: true })
  os: string | null;

  @Column({ name: 'app_version', length: 20, nullable: true })
  appVersion: string | null;

  @Column({ name: 'push_token', type: 'text', nullable: true })
  pushToken: string | null;

  @Column({ name: 'push_provider', length: 20, nullable: true })
  pushProvider: string | null;

  @Column({ name: 'is_trusted', default: false })
  isTrusted: boolean;

  @Column({ name: 'trusted_at', type: 'timestamp', nullable: true })
  trustedAt: Date | null;

  @Column({ name: 'last_ip', length: 45, nullable: true })
  lastIp: string | null;

  @Column({ name: 'last_active_at', type: 'timestamp', default: () => 'NOW()' })
  lastActiveAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
