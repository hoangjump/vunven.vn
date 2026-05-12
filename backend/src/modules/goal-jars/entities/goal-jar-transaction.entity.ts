import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { GoalJar } from './goal-jar.entity';

export enum GoalJarTransactionType {
  DEPOSIT = 'deposit',
  WITHDRAW = 'withdraw',
  AUTO_DEPOSIT = 'auto_deposit',
  ADJUSTMENT = 'adjustment',
}

@Entity('goal_jar_transactions')
export class GoalJarTransaction {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ name: 'jar_id', type: 'bigint' })
  jarId: number;

  @ManyToOne(() => GoalJar, (jar) => jar.transactions)
  @JoinColumn({ name: 'jar_id' })
  jar: GoalJar;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'brand', type: 'varchar', length: 32, default: 'vunven' })
  brand: string;

  @Column({ name: 'source_app', type: 'varchar', length: 32, default: 'vunven' })
  sourceApp: string;

  @Column({ type: 'varchar', length: 24 })
  type: GoalJarTransactionType;

  @Column({ type: 'bigint' })
  amount: number;

  @Column({ name: 'jar_balance_after', type: 'bigint' })
  jarBalanceAfter: number;

  @Column({ name: 'reference_type', type: 'varchar', length: 50, nullable: true })
  referenceType: string | null;

  @Column({ name: 'reference_id', type: 'varchar', length: 100, nullable: true })
  referenceId: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
