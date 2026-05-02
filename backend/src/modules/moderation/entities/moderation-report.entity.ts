import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';

export enum ModerationTargetType {
  POST = 'post',
  COMMENT = 'comment',
  CHAT_MESSAGE = 'chat_message',
}

export enum ModerationReason {
  SPAM = 'spam',
  ABUSE = 'abuse',
  ADULT = 'adult',
  SCAM = 'scam',
  OTHER = 'other',
}

export enum ModerationReportStatus {
  PENDING = 'pending',
  REVIEWED = 'reviewed',
  DISMISSED = 'dismissed',
  ACTIONED = 'actioned',
}

@Entity('moderation_reports')
@Unique('uq_moderation_reports_reporter_target', [
  'reporterUserId',
  'targetType',
  'targetId',
])
@Index('idx_moderation_reports_target', ['targetType', 'targetId'])
@Index('idx_moderation_reports_reporter_target', [
  'reporterUserId',
  'targetType',
  'targetId',
])
export class ModerationReport {
  @PrimaryGeneratedColumn({ name: 'report_id' })
  reportId: number;

  @Column({ name: 'reporter_user_id', type: 'int' })
  reporterUserId: number;

  @Column({ name: 'target_type', type: 'varchar', length: 32 })
  targetType: ModerationTargetType;

  @Column({ name: 'target_id', type: 'int' })
  targetId: number;

  @Column({ type: 'varchar', length: 32 })
  reason: ModerationReason;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({
    type: 'varchar',
    length: 32,
    default: ModerationReportStatus.PENDING,
  })
  status: ModerationReportStatus;

  @Column({ name: 'reviewed_by', type: 'int', nullable: true })
  reviewedBy: number | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'admin_note', type: 'text', nullable: true })
  adminNote: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
