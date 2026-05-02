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
import { PartnerProfile } from './partner-profile.entity';

/**
 * Partner Landing Page Entity
 * Represents a custom landing page created by a partner
 */
@Entity('partner_landing_pages')
@Unique(['slug'])
export class PartnerLandingPage {
  @PrimaryGeneratedColumn({ name: 'page_id' })
  pageId: number;

  @Column({ name: 'partner_id', type: 'int' })
  @Index()
  partnerId: number;

  @Column({ type: 'varchar', length: 100 })
  @Index()
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'content_json', type: 'jsonb', default: () => "'{}'" })
  contentJson: Record<string, unknown>;

  @Column({ name: 'seo_title', type: 'varchar', length: 200, nullable: true })
  seoTitle: string | null;

  @Column({
    name: 'seo_description',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  seoDescription: string | null;

  @Column({ name: 'og_image', type: 'varchar', length: 500, nullable: true })
  ogImage: string | null;

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished: boolean;

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @Column({ name: 'click_count', type: 'int', default: 0 })
  clickCount: number;

  // Relations
  @ManyToOne(() => PartnerProfile, { nullable: false })
  @JoinColumn({ name: 'partner_id' })
  partner: PartnerProfile;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
