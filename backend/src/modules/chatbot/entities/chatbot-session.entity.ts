import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';

/**
 * Chatbot Session Entity
 * Stores chatbot sessions for Messenger and Telegram
 */
@Entity('chatbot_sessions')
@Unique(['platform', 'platformUserId'])
export class ChatbotSession {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  platform: 'messenger' | 'telegram';

  @Index()
  @Column({ name: 'platform_user_id', type: 'varchar', length: 255 })
  platformUserId: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
