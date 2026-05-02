import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TelegramOpsDraft } from './telegram-ops-draft.entity';

@Entity('telegram_ops_draft_media')
@Index('idx_telegram_ops_draft_media_draft_sort', ['draftId', 'sortOrder'])
export class TelegramOpsDraftMedia {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'draft_id', type: 'int' })
  draftId: number;

  @Column({ name: 'telegram_file_id', type: 'varchar', length: 255 })
  telegramFileId: string;

  @Column({ type: 'text' })
  url: string;

  @Column({ name: 'delete_url', type: 'text', nullable: true })
  deleteUrl: string | null;

  @Column({ type: 'varchar', length: 30, default: 'imgbb' })
  provider: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'mime_type', type: 'varchar', length: 80, nullable: true })
  mimeType: string | null;

  @Column({ type: 'int', nullable: true })
  size: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => TelegramOpsDraft, (draft) => draft.media, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'draft_id' })
  draft: TelegramOpsDraft;
}
