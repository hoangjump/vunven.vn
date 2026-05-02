import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

@Entity('telegram_ops_staff_links')
@Index('idx_telegram_ops_staff_links_telegram_user', ['telegramUserId'], {
  unique: true,
})
@Index('idx_telegram_ops_staff_links_staff_user', ['staffUserId'])
export class TelegramOpsStaffLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'telegram_user_id', type: 'varchar', length: 32 })
  telegramUserId: string;

  @Column({ name: 'telegram_username', type: 'varchar', length: 120, nullable: true })
  telegramUsername: string | null;

  @Column({ name: 'staff_user_id', type: 'int' })
  staffUserId: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'created_by_admin_id', type: 'int', nullable: true })
  createdByAdminId: number | null;

  @Column({ name: 'last_seen_at', type: 'timestamp', nullable: true })
  lastSeenAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_user_id' })
  staffUser: User;
}
