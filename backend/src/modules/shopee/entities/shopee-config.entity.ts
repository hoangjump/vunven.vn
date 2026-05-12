import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Shopee report/order-sync configuration.
 * User-facing Shopee link generation is handled by the direct an_redir flow.
 * These credentials are kept for affiliate dashboard reports, order sync, and commission reconciliation.
 */
@Entity('shopee_configs')
export class ShopeeConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'region', type: 'varchar', length: 50, unique: true })
  region: string; // 'vn', 'th', 'id', 'my', 'sg', 'ph', 'tw', 'br'

  @Column({ name: 'displayName', type: 'varchar', length: 100 })
  displayName: string; // "Shopee Vietnam"

  // ===== Integration Method =====
  @Column({
    name: 'integrationMethod',
    type: 'varchar',
    length: 50,
    default: 'cookie',
  })
  integrationMethod: string; // 'cookie' hoặc 'oauth'

  // ===== Cookie Method =====
  @Column({ name: 'cookies', type: 'text', nullable: true })
  cookies: string; // Cookies from Shopee Dashboard (encoded)

  // ===== OAuth Method =====
  @Column({ name: 'appId', type: 'varchar', length: 255, nullable: true })
  appId: string; // Partner ID / App ID (cho OAuth)

  @Column({ name: 'appSecret', type: 'text', nullable: true })
  appSecret: string; // Partner Key / App Secret (encoded, cho OAuth)

  @Column({ name: 'accessToken', type: 'text', nullable: true })
  accessToken: string; // OAuth access token (encoded)

  @Column({ name: 'refreshToken', type: 'text', nullable: true })
  refreshToken: string; // OAuth refresh token (encoded)

  @Column({ name: 'tokenExpiresAt', type: 'timestamp', nullable: true })
  tokenExpiresAt: Date;

  // ===== Affiliate Settings =====
  @Column({ name: 'affiliateId', type: 'varchar', length: 100, nullable: true })
  affiliateId: string; // Affiliate ID từ Shopee

  // ===== Cashback Settings =====
  // Commission từ Shopee được lấy tự động via API
  // Weighted Random: Random từ min đến max, nghiêng về min

  @Column({
    name: 'cashbackMinPercentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 40,
  })
  cashbackMinPercentage: number; // Min % từ commission trả cho user (VD: 40%)

  @Column({
    name: 'cashbackMaxPercentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 70,
  })
  cashbackMaxPercentage: number; // Max % từ commission trả cho user (VD: 70%)

  @Column({
    name: 'cashbackWeightFactor',
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0.7,
  })
  cashbackWeightFactor: number; // 0.0-1.0, càng cao càng nghiêng về min (0.7 = 70% chance gần min)

  // ===== Category-specific cashback rates (JSON) =====
  @Column({ name: 'categoryRates', type: 'jsonb', nullable: true })
  categoryRates: {
    categoryId: string;
    categoryName: string;
    cashbackPercentage: number; // % từ commission của category này
  }[];

  // ===== API Endpoints =====
  @Column({
    name: 'apiBaseUrl',
    type: 'varchar',
    length: 255,
    default: 'https://partner.shopeemobile.com',
  })
  apiBaseUrl: string;

  @Column({
    name: 'affiliateBaseUrl',
    type: 'varchar',
    length: 255,
    default: 'https://affiliate.shopee.vn',
  })
  affiliateBaseUrl: string;

  // ===== Sync Settings =====
  @Column({ name: 'autoSyncEnabled', type: 'boolean', default: false })
  autoSyncEnabled: boolean;

  @Column({ name: 'syncIntervalMinutes', type: 'int', default: 30 })
  syncIntervalMinutes: number;

  @Column({ name: 'lastSyncAt', type: 'timestamp', nullable: true })
  lastSyncAt: Date;

  @Column({
    name: 'lastSyncStatus',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  lastSyncStatus: string; // 'success', 'failed', 'in_progress'

  @Column({ name: 'lastSyncError', type: 'text', nullable: true })
  lastSyncError: string;

  // ===== Status =====
  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive: boolean;

  @Column({
    name: 'verificationStatus',
    type: 'varchar',
    length: 20,
    default: 'pending',
  })
  verificationStatus: string; // 'pending', 'verified', 'failed'

  @Column({ name: 'verifiedAt', type: 'timestamp', nullable: true })
  verifiedAt: Date;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
