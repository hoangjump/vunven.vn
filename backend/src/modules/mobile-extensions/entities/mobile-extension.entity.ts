import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('mobile_extensions')
export class MobileExtension {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'module_key', type: 'varchar', length: 100, unique: true })
  @Index()
  moduleKey: string;

  @Column({ name: 'display_name', type: 'varchar', length: 150 })
  displayName: string;

  @Column({ type: 'varchar', length: 100 })
  @Index()
  placement: string;

  @Column({ name: 'render_type', type: 'varchar', length: 50 })
  renderType: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  icon: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  title: string | null;

  @Column({ type: 'text', nullable: true })
  subtitle: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'action_type', type: 'varchar', length: 50 })
  actionType: string;

  @Column({ name: 'action_value', type: 'text', nullable: true })
  actionValue: string | null;

  @Column({
    name: 'supported_platforms',
    type: 'jsonb',
    default: () => "'[\"ios\"]'",
  })
  supportedPlatforms: string[];

  @Column({ name: 'config_json', type: 'jsonb', default: () => "'{}'" })
  configJson: Record<string, unknown>;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @Column({ name: 'start_at', type: 'timestamp', nullable: true })
  startAt: Date | null;

  @Column({ name: 'end_at', type: 'timestamp', nullable: true })
  endAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
