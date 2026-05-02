import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '@modules/users/entities/user.entity';
import { UrlClickLog } from './url-click-log.entity';

/**
 * ShortenedUrl Entity
 * Stores mapping between short_code and original_url
 */
@Entity('shortened_urls')
export class ShortenedUrl {
  @PrimaryGeneratedColumn({ name: 'url_id' })
  urlId: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'short_code', type: 'varchar', length: 10, unique: true })
  @Index()
  shortCode: string;

  @Column({ name: 'original_url', type: 'text' })
  originalUrl: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string | null;

  @Column({ name: 'click_count', type: 'int', default: 0 })
  clickCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'last_clicked_at', type: 'timestamp', nullable: true })
  lastClickedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => UrlClickLog, (clickLog) => clickLog.shortenedUrl)
  clickLogs: UrlClickLog[];
}
