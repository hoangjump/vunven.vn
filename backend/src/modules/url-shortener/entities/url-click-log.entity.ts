import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ShortenedUrl } from './shortened-url.entity';
import { User } from '@modules/users/entities/user.entity';

/**
 * UrlClickLog Entity
 * Logs each click on shortened URLs for analytics
 */
@Entity('url_click_logs')
export class UrlClickLog {
  @PrimaryGeneratedColumn({ name: 'log_id' })
  logId: number;

  @Column({ name: 'url_id', type: 'int' })
  @Index()
  urlId: number;

  // Clicker's user ID (if they were logged in when clicking)
  // This is CRITICAL for Share Deal - identifies the actual BUYER
  @Column({ name: 'clicker_user_id', type: 'int', nullable: true })
  @Index()
  clickerUserId: number | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  @Column({ type: 'text', nullable: true })
  referrer: string | null;

  @Column({ name: 'country_code', type: 'varchar', length: 5, nullable: true })
  countryCode: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ name: 'device_type', type: 'varchar', length: 20, nullable: true })
  deviceType: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  browser: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  os: string | null;

  @Column({
    name: 'device_fingerprint',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  deviceFingerprint: string | null;

  @Column({ name: 'fingerprint_confidence', type: 'int', default: 0 })
  fingerprintConfidence: number;

  @CreateDateColumn({ name: 'clicked_at', type: 'timestamp' })
  clickedAt: Date;

  // Relations
  @ManyToOne(() => ShortenedUrl, (url) => url.clickLogs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'url_id' })
  shortenedUrl: ShortenedUrl;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'clicker_user_id' })
  clicker: User;
}
