import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { User } from './user.entity';

/**
 * Staff Permission Entity
 * Stores fine-grained permissions for staff members
 */
@Entity('staff_permissions')
@Unique(['userId', 'module'])
export class StaffPermission {
  @PrimaryGeneratedColumn({ name: 'permission_id' })
  permissionId: number;

  @Column({ name: 'user_id', type: 'int' })
  @Index()
  userId: number;

  @Column({ type: 'varchar', length: 50 })
  @Index()
  module: string;

  @Column({ name: 'can_read', type: 'boolean', default: true })
  canRead: boolean;

  @Column({ name: 'can_create', type: 'boolean', default: false })
  canCreate: boolean;

  @Column({ name: 'can_update', type: 'boolean', default: false })
  canUpdate: boolean;

  @Column({ name: 'can_delete', type: 'boolean', default: false })
  canDelete: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}

// Available modules for staff permissions
export const STAFF_MODULES = {
  // CMS modules
  CMS_POSTS: 'cms_posts',
  CMS_CAREERS: 'cms_careers',
  CMS_CONTACTS: 'cms_contacts',
  CMS_PARTNERSHIPS: 'cms_partnerships',
  CMS_FAQS: 'cms_faqs',
  // Social modules
  SOCIAL_FEED: 'social_feed',
  CHAT_ZONES: 'chat_zones',
  MODERATION: 'moderation',
  SUPPORT_TICKETS: 'support_tickets',
  USER_RISK: 'user_risk',
  SECURITY_READ: 'security_read',
  PRIVACY_READ: 'privacy_read',
  // Bot modules
  BOT_CONVERTER: 'bot_converter',
  TELEGRAM_OPS: 'telegram_ops',
  COMMUNITY_POST: 'community_post',
  COMMUNITY_POST_PUSH: 'community_post_push',
  ANNOUNCEMENT: 'announcement',
  ANNOUNCEMENT_PUSH: 'announcement_push',
} as const;

export type StaffModuleType =
  (typeof STAFF_MODULES)[keyof typeof STAFF_MODULES];
