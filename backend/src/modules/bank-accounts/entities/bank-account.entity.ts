import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Bank Account Entity
 * Represents a user's bank account for withdrawal
 */
@Entity('bank_accounts')
export class BankAccount {
  @PrimaryGeneratedColumn({ name: 'bank_account_id' })
  bankAccountId: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'bank_code', type: 'varchar', length: 20 })
  bankCode: string;

  @Column({ name: 'bank_name', type: 'varchar', length: 100 })
  bankName: string;

  @Column({ name: 'bank_short_name', type: 'varchar', length: 50 })
  bankShortName: string;

  @Column({ name: 'bank_logo', type: 'varchar', length: 255, nullable: true })
  bankLogo: string | null;

  @Column({ name: 'account_number', type: 'varchar', length: 50 })
  accountNumber: string;

  @Column({ name: 'account_holder_name', type: 'varchar', length: 100 })
  accountHolderName: string;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
