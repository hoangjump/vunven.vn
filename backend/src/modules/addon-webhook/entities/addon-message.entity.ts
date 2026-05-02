import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  Unique,
} from 'typeorm';

@Entity('addon_messages')
@Unique(['channelUsername', 'messageId'])
export class AddonMessage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    name: 'source',
    type: 'varchar',
    length: 50,
    default: 'telegram-monitor',
  })
  source: string;

  @Column({ name: 'channel_username', type: 'varchar', length: 100 })
  @Index()
  channelUsername: string;

  @Column({ name: 'message_id', type: 'int' })
  messageId: number;

  @Column({ name: 'text', type: 'text', nullable: true })
  text: string;

  @Column({ name: 'processed_text', type: 'text', nullable: true })
  processedText: string;

  @Column({ name: 'links', type: 'jsonb', default: '[]' })
  links: Array<{ original: string; expanded: string; platform: string }>;

  @Column({ name: 'prices', type: 'jsonb', default: '[]' })
  prices: Array<{
    originalPrice: number;
    salePrice: number | null;
    discountPercent: number;
    rawText: string;
  }>;

  @Column({ name: 'media', type: 'jsonb', default: '[]' })
  media: Array<{
    type: string;
    fileId: string;
    url: string;
    mimeType: string;
    hasProduct: boolean;
  }>;

  @Column({ name: 'has_affiliate_link', type: 'boolean', default: false })
  hasAffiliateLink: boolean;

  @Column({ name: 'has_price_info', type: 'boolean', default: false })
  hasPriceInfo: boolean;

  @Column({ name: 'has_media', type: 'boolean', default: false })
  hasMedia: boolean;

  @Column({ name: 'sent_at', type: 'timestamp', nullable: true })
  sentAt: Date;

  @Column({ name: 'captured_at', type: 'timestamp', nullable: true })
  capturedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
