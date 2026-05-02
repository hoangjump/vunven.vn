import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Platform Config Entity
 * Stores platform credentials, cookies, and API configurations
 */
@Entity('platform_configs')
export class PlatformConfig {
  @PrimaryGeneratedColumn({ name: 'config_id' })
  configId: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  @Index()
  platform: string; // 'shopee', 'lazada', 'tiki', etc.

  @Column({ name: 'display_name', type: 'varchar', length: 100 })
  displayName: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  // API Credentials
  @Column({ name: 'api_key', type: 'text', nullable: true })
  apiKey: string | null;

  @Column({ name: 'api_secret', type: 'text', nullable: true })
  apiSecret: string | null;

  @Column({ name: 'access_token', type: 'text', nullable: true })
  accessToken: string | null;

  @Column({ name: 'refresh_token', type: 'text', nullable: true })
  refreshToken: string | null;

  // Cookies (JSON format)
  @Column({ type: 'jsonb', nullable: true })
  cookies: Record<string, any> | null;

  // Additional config (JSON format)
  @Column({ name: 'extra_config', type: 'jsonb', nullable: true })
  extraConfig: Record<string, any> | null;

  // Commission rates
  @Column({
    name: 'commission_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  commissionRate: number; // Platform commission rate (%)

  @Column({
    name: 'cashback_rate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  cashbackRate: number; // User cashback rate (%)

  // Expiry tracking
  @Column({ name: 'token_expires_at', type: 'timestamp', nullable: true })
  tokenExpiresAt: Date | null;

  @Column({ name: 'cookie_expires_at', type: 'timestamp', nullable: true })
  cookieExpiresAt: Date | null;

  @Column({ name: 'last_verified_at', type: 'timestamp', nullable: true })
  lastVerifiedAt: Date | null;

  @Column({
    name: 'verification_status',
    type: 'varchar',
    length: 20,
    default: 'pending',
  })
  verificationStatus: 'pending' | 'verified' | 'failed' | 'expired';

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
