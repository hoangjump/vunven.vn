import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface LazadaCampaign {
  activityId: string;
  productGroupId: string;
  name: string;
}

@Entity('lazada_configs')
export class LazadaConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'cookie', type: 'text' })
  cookie: string;

  @Column({ name: 'token', type: 'varchar', length: 100, nullable: true })
  token: string;

  @Column({ name: 'app_key', type: 'varchar', length: 20, default: '23868882' })
  appKey: string;

  @Column({ name: 'campaigns', type: 'jsonb', default: [] })
  campaigns: LazadaCampaign[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'last_synced_at', type: 'timestamptz', nullable: true })
  lastSyncedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
