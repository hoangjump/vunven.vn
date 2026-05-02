import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { ChatMessage } from './chat-message.entity';

/**
 * Chat Room Entity
 * Stores fixed chat rooms (seeded, not user-created)
 */
@Entity('chat_rooms')
export class ChatRoom {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @Index()
  @Column({ type: 'varchar', length: 100, nullable: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  icon: string;

  @Column({
    name: 'icon_emoji',
    type: 'varchar',
    length: 10,
    nullable: true,
    default: '💬',
  })
  iconEmoji: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @OneToMany(() => ChatMessage, (message) => message.room)
  messages: ChatMessage[];

  // Virtual fields
  onlineCount?: number;
  lastMessage?: ChatMessage;
}
