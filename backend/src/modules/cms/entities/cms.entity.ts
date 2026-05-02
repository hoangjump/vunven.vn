import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

@Entity('cms_categories')
export class CmsCategory {
  @PrimaryGeneratedColumn({ name: 'category_id' })
  categoryId: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50 })
  type: 'blog' | 'press' | 'career' | 'partnership' | 'faq' | 'guide';

  @Column({ type: 'varchar', length: 100, nullable: true })
  icon: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => CmsPost, (post) => post.category)
  posts: CmsPost[];

  @OneToMany(() => CmsFaq, (faq) => faq.category)
  faqs: CmsFaq[];
}

@Entity('cms_posts')
export class CmsPost {
  @PrimaryGeneratedColumn({ name: 'post_id' })
  postId: number;

  @Column({ name: 'category_id', type: 'int', nullable: true })
  categoryId: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 500 })
  title: string;

  @Column({ type: 'text', nullable: true })
  excerpt: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({
    name: 'featured_image',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  featuredImage: string;

  @Column({ type: 'varchar', length: 50 })
  type: 'blog' | 'press' | 'guide' | 'faq';

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: 'draft' | 'published' | 'archived';

  @Column({ name: 'author_id', type: 'int', nullable: true })
  authorId: number;

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ name: 'meta_title', type: 'varchar', length: 255, nullable: true })
  metaTitle: string;

  @Column({ name: 'meta_description', type: 'text', nullable: true })
  metaDescription: string;

  // ── Blog Rewriter fields ──
  @Column({ name: 'content_markdown', type: 'text', nullable: true })
  contentMarkdown: string;

  @Column({
    name: 'focus_keyword',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  focusKeyword: string;

  @Column({ name: 'secondary_keywords', type: 'jsonb', default: '[]' })
  secondaryKeywords: string[];

  @Column({ name: 'tags', type: 'jsonb', default: '[]' })
  tags: string[];

  @Column({
    name: 'featured_image_alt',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  featuredImageAlt: string;

  @Column({ name: 'word_count', type: 'int', default: 0 })
  wordCount: number;

  @Column({ name: 'reading_time', type: 'int', default: 0 })
  readingTime: number;

  @Column({ name: 'schema_markup', type: 'jsonb', nullable: true })
  schemaMarkup: Record<string, unknown>;

  @Column({ name: 'source_url', type: 'varchar', length: 500, nullable: true })
  sourceUrl: string;

  @Column({
    name: 'source_author',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  sourceAuthor: string;

  @Column({
    name: 'source_title',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  sourceTitle: string;

  @Column({ name: 'all_images', type: 'jsonb', default: '[]' })
  allImages: Array<{ src: string; alt: string; position: string }>;

  @Column({ name: 'all_shopee_links', type: 'jsonb', default: '[]' })
  allShopeeLinks: Array<{
    anchor_text: string;
    shopee_url: string;
    resolved_url: string;
    original_url: string;
    link_type: string;
    position: string;
  }>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => CmsCategory, (category) => category.posts)
  @JoinColumn({ name: 'category_id' })
  category: CmsCategory;
}

@Entity('cms_careers')
export class CmsCareer {
  @PrimaryGeneratedColumn({ name: 'career_id' })
  careerId: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  department: string;

  @Column({ type: 'varchar', length: 255, default: 'TP. Hồ Chí Minh' })
  location: string;

  @Column({
    name: 'employment_type',
    type: 'varchar',
    length: 50,
    default: 'full-time',
  })
  employmentType:
    | 'full-time'
    | 'part-time'
    | 'contract'
    | 'internship'
    | 'remote';

  @Column({
    name: 'experience_level',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  experienceLevel: 'fresher' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager';

  @Column({
    name: 'salary_range',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  salaryRange: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  requirements: string;

  @Column({ type: 'text', nullable: true })
  benefits: string;

  @Column({
    name: 'application_email',
    type: 'varchar',
    length: 255,
    default: 'hr@vunven.vn',
  })
  applicationEmail: string;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: 'draft' | 'published' | 'closed';

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('cms_partnerships')
export class CmsPartnership {
  @PrimaryGeneratedColumn({ name: 'partnership_id' })
  partnershipId: number;

  @Column({ name: 'company_name', type: 'varchar', length: 255 })
  companyName: string;

  @Column({ name: 'contact_name', type: 'varchar', length: 255 })
  contactName: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  website: string;

  @Column({
    name: 'partnership_type',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  partnershipType:
    | 'merchant'
    | 'affiliate'
    | 'advertiser'
    | 'technology'
    | 'other';

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: 'pending' | 'reviewing' | 'approved' | 'rejected';

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'reviewed_by', type: 'int', nullable: true })
  reviewedBy: number;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('cms_contacts')
export class CmsContact {
  @PrimaryGeneratedColumn({ name: 'contact_id' })
  contactId: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subject: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'varchar', length: 50, default: 'general' })
  category:
    | 'general'
    | 'support'
    | 'partnership'
    | 'press'
    | 'feedback'
    | 'complaint';

  @Column({ type: 'varchar', length: 20, default: 'new' })
  status: 'new' | 'read' | 'replied' | 'resolved' | 'spam';

  @Column({ type: 'text', nullable: true })
  reply: string;

  @Column({ name: 'replied_by', type: 'int', nullable: true })
  repliedBy: number;

  @Column({ name: 'replied_at', type: 'timestamp', nullable: true })
  repliedAt: Date;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('cms_faqs')
export class CmsFaq {
  @PrimaryGeneratedColumn({ name: 'faq_id' })
  faqId: number;

  @Column({ name: 'category_id', type: 'int', nullable: true })
  categoryId: number;

  @Column({ type: 'text' })
  question: string;

  @Column({ type: 'text' })
  answer: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @Column({ name: 'helpful_count', type: 'int', default: 0 })
  helpfulCount: number;

  @Column({ name: 'not_helpful_count', type: 'int', default: 0 })
  notHelpfulCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => CmsCategory, (category) => category.faqs)
  @JoinColumn({ name: 'category_id' })
  category: CmsCategory;
}

@Entity('cms_settings')
export class CmsSetting {
  @PrimaryGeneratedColumn({ name: 'setting_id' })
  settingId: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  key: string;

  @Column({ type: 'text', nullable: true })
  value: string;

  @Column({ type: 'varchar', length: 20, default: 'text' })
  type: 'text' | 'number' | 'boolean' | 'json' | 'html';

  @Column({
    name: 'group_name',
    type: 'varchar',
    length: 50,
    default: 'general',
  })
  groupName: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string;

  @Column({ name: 'is_public', type: 'boolean', default: false })
  isPublic: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
