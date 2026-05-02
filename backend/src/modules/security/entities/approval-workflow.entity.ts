import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Approval Workflow Entity
 * Implements 4-eye principle for sensitive admin actions
 */
@Entity({ name: 'approval_workflows' })
export class ApprovalWorkflow {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'workflow_type', length: 50 })
  workflowType: string;

  @Column({ name: 'target_id' })
  targetId: number;

  @Column({ name: 'target_type', length: 50 })
  targetType: string;

  @Column({ name: 'requester_id' })
  requesterId: number;

  @Column({ name: 'approver_id', nullable: true })
  approverId: number;

  @Column({ length: 20, default: 'pending' })
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';

  @Column({ name: 'request_data', type: 'jsonb', default: {} })
  requestData: Record<string, unknown>;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'approved_at', nullable: true })
  approvedAt: Date;

  @Column({ name: 'response_note', type: 'text', nullable: true })
  responseNote: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'approver_id' })
  approver: User;
}
