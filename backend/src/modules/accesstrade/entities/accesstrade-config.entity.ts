import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { AccessTradeConfigPlatform } from './accesstrade-config-platform.entity';

/**
 * AccessTrade Affiliate Configuration
 * API Docs: https://pub-doc.accesstrade.vn/
 *
 * ⚠️ NOTE: Column names use camelCase (not snake_case) due to migration 005_fix_column_names.sql
 * which renamed all columns to camelCase. This is inconsistent with other entities but
 * changing it requires a new migration + downtime risk. Leave as-is.
 */
@Entity('accesstrade_configs')
export class AccessTradeConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'region', type: 'varchar', length: 50, unique: true })
  region: string; // 'vn', 'th', 'id', 'my', 'sg'

  @Column({ name: 'displayName', type: 'varchar', length: 100 })
  displayName: string; // "AccessTrade Vietnam"

  // ===== AccessTrade API Credentials =====
  @Column({ name: 'accessKey', type: 'varchar', length: 255, nullable: true })
  accessKey: string; // Access Key từ AccessTrade (encoded)

  @Column({ name: 'secretKey', type: 'varchar', length: 255, nullable: true })
  secretKey: string; // Secret Key (encoded)

  @Column({ name: 'publisherId', type: 'varchar', length: 100, nullable: true })
  publisherId: string; // Publisher ID

  @Column({ name: 'websiteId', type: 'varchar', length: 100, nullable: true })
  websiteId: string; // Website ID đã đăng ký

  // ===== Sub-affiliate tracking =====
  @Column({ name: 'subId1Label', type: 'varchar', length: 100, nullable: true })
  subId1Label: string; // Label cho sub_id 1 (thường là user_id)

  @Column({ name: 'subId2Label', type: 'varchar', length: 100, nullable: true })
  subId2Label: string; // Label cho sub_id 2

  @Column({ name: 'subId3Label', type: 'varchar', length: 100, nullable: true })
  subId3Label: string; // Label cho sub_id 3

  // ===== Weighted Random Cashback Rates =====
  @Column({
    name: 'defaultCommissionRate',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  defaultCommissionRate: number; // % commission từ merchant (reference)

  @Column({
    name: 'cashbackMinPercentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 40,
  })
  cashbackMinPercentage: number; // Min % trả lại cho user

  @Column({
    name: 'cashbackMaxPercentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 70,
  })
  cashbackMaxPercentage: number; // Max % trả lại cho user

  @Column({
    name: 'cashbackWeightFactor',
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0.7,
  })
  cashbackWeightFactor: number; // 0.0-1.0, càng cao càng nghiêng về min

  // ===== Merchant-specific rates (JSON) =====
  @Column({ name: 'merchantRates', type: 'jsonb', nullable: true })
  merchantRates: {
    merchantId: string;
    merchantName: string;
    category: string;
    commissionRate: number;
    cashbackRate: number;
  }[];

  // ===== API Settings =====
  @Column({
    name: 'apiBaseUrl',
    type: 'varchar',
    length: 255,
    default: 'https://api.accesstrade.vn',
  })
  apiBaseUrl: string;

  @Column({
    name: 'dashboardUrl',
    type: 'varchar',
    length: 255,
    default: 'https://pub.accesstrade.vn',
  })
  dashboardUrl: string;

  // ===== Sync Settings =====
  @Column({ name: 'autoSyncEnabled', type: 'boolean', default: false })
  autoSyncEnabled: boolean;

  @Column({ name: 'syncIntervalMinutes', type: 'int', default: 60 })
  syncIntervalMinutes: number;

  @Column({ name: 'lastSyncAt', type: 'timestamp', nullable: true })
  lastSyncAt: Date;

  @Column({
    name: 'lastSyncStatus',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  lastSyncStatus: string; // 'success', 'failed', 'partial'

  @Column({ name: 'lastSyncError', type: 'text', nullable: true })
  lastSyncError: string;

  @Column({ name: 'lastSyncCount', type: 'int', default: 0 })
  lastSyncCount: number; // Số conversions sync được

  // ===== Status =====
  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive: boolean;

  @Column({
    name: 'verificationStatus',
    type: 'varchar',
    length: 50,
    default: 'pending',
  })
  verificationStatus: string; // 'pending', 'verified', 'failed'

  @Column({ name: 'verifiedAt', type: 'timestamp', nullable: true })
  verifiedAt: Date;

  @OneToMany(() => AccessTradeConfigPlatform, (platform) => platform.config, {
    cascade: true,
  })
  platformMappings: AccessTradeConfigPlatform[];

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
