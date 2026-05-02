import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * Telegram Link Code Entity
 * Stores temporary codes for linking Telegram accounts
 */
@Entity('telegram_link_codes')
export class TelegramLinkCode {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'telegram_user_id', type: 'varchar', length: 255 })
  telegramUserId: string;

  @Index()
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  code: string;

  @Index()
  @Column({ type: 'varchar', length: 64, unique: true, nullable: true })
  token: string;

  @Column({ name: 'is_used', default: false })
  isUsed: boolean;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'chat_id', type: 'bigint', nullable: true })
  chatId: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
