import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { WithdrawalStatus, WithdrawalMethod } from '@common/interfaces';

/**
 * Withdrawal Request Entity
 * Represents a user's withdrawal request
 */
@Entity('withdrawal_requests')
export class WithdrawalRequest {
  @PrimaryGeneratedColumn({ name: 'withdrawal_id' })
  withdrawalId: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @Column({ name: 'brand', type: 'varchar', length: 32, default: 'vunven' })
  @Index()
  brand: string;

  @Column({ name: 'source_app', type: 'varchar', length: 32, default: 'vunven' })
  sourceApp: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: WithdrawalMethod,
  })
  method: WithdrawalMethod;

  @Column({ name: 'account_details', type: 'jsonb' })
  accountDetails: {
    bankName?: string;
    bankAccount?: string;
    accountHolder?: string;
    paypalEmail?: string;
    ewalletType?: string;
    ewalletNumber?: string;
  };

  @Column({
    type: 'enum',
    enum: WithdrawalStatus,
    default: WithdrawalStatus.PENDING,
  })
  @Index()
  status: WithdrawalStatus;

  @CreateDateColumn({ name: 'requested_at' })
  requestedAt: Date;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ name: 'admin_note', type: 'text', nullable: true })
  adminNote: string | null;
}
