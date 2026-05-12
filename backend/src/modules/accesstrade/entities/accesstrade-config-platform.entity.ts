import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AccessTradeConfig } from './accesstrade-config.entity';

export type AccessTradePlatformCode = 'lazada' | 'tiktokshop' | 'tiki';

@Entity('accesstrade_config_platforms')
export class AccessTradeConfigPlatform {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => AccessTradeConfig, (config) => config.platformMappings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'config_id' })
  config: AccessTradeConfig;

  @Column({ name: 'config_id', type: 'int' })
  configId: number;

  @Column({ name: 'platform_code', type: 'varchar', length: 50 })
  platformCode: AccessTradePlatformCode;

  @Column({ name: 'display_name', type: 'varchar', length: 100 })
  displayName: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'default_campaign_id', type: 'varchar', length: 100, nullable: true })
  defaultCampaignId: string | null;

  @Column({ name: 'default_region_code', type: 'varchar', length: 50, nullable: true })
  defaultRegionCode: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
