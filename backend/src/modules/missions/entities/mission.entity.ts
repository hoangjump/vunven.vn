import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('missions')
export class Mission {
  @PrimaryGeneratedColumn({ name: 'mission_id' })
  missionId: number;

  @Column({ name: 'mission_code', type: 'varchar', length: 30, nullable: true })
  missionCode: string;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string;

  @Column({ name: 'instructions', type: 'text', nullable: true })
  instructions: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string;

  @Column({ name: 'reward_xu', type: 'int', default: 0 })
  rewardXu: number;

  @Column({
    name: 'reward_description',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  rewardDescription: string;

  @Column({ name: 'budget', type: 'int', default: 0 })
  budget: number;

  @Column({ name: 'budget_used', type: 'int', default: 0 })
  budgetUsed: number;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'upload_notes', type: 'text', nullable: true })
  uploadNotes: string;

  @Column({ name: 'max_per_user', type: 'int', nullable: true, default: 1 })
  maxPerUser: number | null;

  @Column({ name: 'max_total', type: 'int', nullable: true })
  maxTotal: number | null;

  @Column({ name: 'completed_count', type: 'int', default: 0 })
  completedCount: number;

  @Column({ name: 'requires_proof', type: 'boolean', default: true })
  requiresProof: boolean;

  @Column({
    name: 'proof_type',
    type: 'varchar',
    length: 50,
    default: 'screenshot',
  })
  proofType: string;

  @Column({ name: 'category', type: 'varchar', length: 50, default: 'social' })
  category: string;

  @Column({ name: 'priority', type: 'int', default: 0 })
  priority: number;

  @Column({ name: 'starts_at', type: 'timestamptz', nullable: true })
  startsAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
