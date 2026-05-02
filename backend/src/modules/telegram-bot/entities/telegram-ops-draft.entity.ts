import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TelegramOpsDraftMedia } from './telegram-ops-draft-media.entity';

export type TelegramOpsDraftKind = 'community_post' | 'announcement';
export type TelegramOpsDraftStatus =
  | 'composing'
  | 'preview'
  | 'publishing'
  | 'published'
  | 'cancelled'
  | 'failed'
  | 'expired';
export type TelegramOpsDraftStep =
  | 'community_content'
  | 'community_media'
  | 'announcement_title'
  | 'announcement_content'
  | 'announcement_type'
  | 'announcement_pinned'
  | 'preview';

@Entity('telegram_ops_drafts')
@Index('idx_telegram_ops_drafts_user_status', ['telegramUserId', 'status'])
@Index('idx_telegram_ops_drafts_staff_created', [
  'createdByStaffUserId',
  'createdAt',
])
export class TelegramOpsDraft {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 30 })
  kind: TelegramOpsDraftKind;

  @Column({ type: 'varchar', length: 30, default: 'composing' })
  status: TelegramOpsDraftStatus;

  @Column({ type: 'varchar', length: 40, nullable: true })
  step: TelegramOpsDraftStep | null;

  @Column({ name: 'created_by_staff_user_id', type: 'int' })
  createdByStaffUserId: number;

  @Column({ name: 'telegram_user_id', type: 'varchar', length: 32 })
  telegramUserId: string;

  @Column({ name: 'telegram_chat_id', type: 'varchar', length: 32 })
  telegramChatId: string;

  @Column({ name: 'telegram_message_id', type: 'int', nullable: true })
  telegramMessageId: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title: string | null;

  @Column({ type: 'text', nullable: true })
  content: string | null;

  @Column({
    name: 'announcement_type',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  announcementType: 'info' | 'update' | 'promo' | 'warning' | 'maintenance' | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  icon: string | null;

  @Column({ name: 'is_pinned', type: 'boolean', default: false })
  isPinned: boolean;

  @Column({ name: 'published_post_id', type: 'int', nullable: true })
  publishedPostId: number | null;

  @Column({ name: 'published_announcement_id', type: 'int', nullable: true })
  publishedAnnouncementId: number | null;

  @Column({ name: 'push_notification_id', type: 'varchar', length: 80, nullable: true })
  pushNotificationId: string | null;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => TelegramOpsDraftMedia, (media) => media.draft)
  media: TelegramOpsDraftMedia[];
}
