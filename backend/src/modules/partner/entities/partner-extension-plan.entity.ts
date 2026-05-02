import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export interface ExtensionPlanFeatures {
  maxKeywords: number;
  maxSPPerKW: number;
  bulkCrawl: boolean;
  export: boolean;
  analytics: boolean;
  dailySearches: number;
}

@Entity('partner_extension_plans')
export class PartnerExtensionPlan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  @Index()
  code: string;

  @Column({ name: 'display_name', type: 'varchar', length: 100 })
  displayName: string;

  @Column({ name: 'price_monthly', type: 'bigint', default: 0 })
  priceMonthly: number;

  @Column({ name: 'price_yearly', type: 'bigint', default: 0 })
  priceYearly: number;

  @Column({ name: 'duration_days', type: 'int', default: 30 })
  durationDays: number;

  @Column({ type: 'jsonb', default: () => "'{}'" })
  features: ExtensionPlanFeatures;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
