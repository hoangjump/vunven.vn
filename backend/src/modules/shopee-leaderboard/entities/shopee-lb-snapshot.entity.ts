import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('shopee_lb_snapshots')
export class ShopeeLbSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'leaderboard_type', type: 'varchar', length: 50 })
  @Index()
  leaderboardType: string;

  @Column({ name: 'time_window', type: 'varchar', length: 50 })
  timeWindow: string;

  @Column({ type: 'varchar', length: 50, default: 'All' })
  channel: string;

  @Column({ name: 'category_id', type: 'varchar', length: 20, nullable: true })
  categoryId: string | null;

  @Column({
    name: 'category_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  categoryName: string | null;

  @Column({ name: 'total_offers', type: 'int' })
  totalOffers: number;

  @Column({ name: 'raw_response', type: 'jsonb', nullable: true })
  rawResponse: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  analytics: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 50, default: 'chrome_extension_admin' })
  source: string;

  @Column({ name: 'submitted_by', type: 'int', nullable: true })
  submittedBy: number | null;

  @Column({ name: 'crawled_at', type: 'timestamptz', default: () => 'NOW()' })
  crawledAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
