import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('mission_submissions')
export class MissionSubmission {
  @PrimaryGeneratedColumn({ name: 'submission_id' })
  submissionId: number;

  @Column({ name: 'mission_id', type: 'int' })
  missionId: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'proof_image_url', type: 'text', nullable: true })
  proofImageUrl: string;

  @Column({ name: 'proof_link', type: 'text', nullable: true })
  proofLink: string;

  @Column({ name: 'note', type: 'text', nullable: true })
  note: string;

  @Column({ name: 'status', type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'approved' | 'rejected';

  @Column({ name: 'reward_xu', type: 'int', default: 0 })
  rewardXu: number;

  @Column({ name: 'reviewed_by', type: 'int', nullable: true })
  reviewedBy: number | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
