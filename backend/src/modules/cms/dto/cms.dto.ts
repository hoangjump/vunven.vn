import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsEmail,
  MaxLength,
  IsUrl,
  IsArray,
  IsNumber,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

// ========== Type definitions ==========
export type CategoryType =
  | 'blog'
  | 'press'
  | 'career'
  | 'partnership'
  | 'faq'
  | 'guide';
export type PostType = 'blog' | 'press' | 'guide' | 'faq';
export type PostStatus = 'draft' | 'published' | 'archived';
export type EmploymentType =
  | 'full-time'
  | 'part-time'
  | 'contract'
  | 'internship'
  | 'remote';
export type CareerStatus = 'draft' | 'published' | 'closed';
export type PartnershipType =
  | 'merchant'
  | 'affiliate'
  | 'advertiser'
  | 'technology'
  | 'other';
export type ContactCategory =
  | 'general'
  | 'support'
  | 'feedback'
  | 'complaint'
  | 'partnership'
  | 'press';

export type ExperienceLevel =
  | 'fresher'
  | 'junior'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'manager';

// ========== Category DTOs ==========
export class CreateCategoryDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  slug: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    enum: ['blog', 'press', 'career', 'partnership', 'faq', 'guide'],
  })
  @IsEnum(['blog', 'press', 'career', 'partnership', 'faq', 'guide'])
  type: CategoryType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  sortOrder?: number;
}

// ========== Post DTOs ==========
export class CreatePostDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  slug: string;

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  featuredImage?: string;

  @ApiProperty({ enum: ['blog', 'press', 'guide', 'faq'] })
  @IsEnum(['blog', 'press', 'guide', 'faq'])
  type: PostType;

  @ApiPropertyOptional()
  @IsOptional()
  categoryId?: number;

  @ApiPropertyOptional({ enum: ['draft', 'published', 'archived'] })
  @IsOptional()
  @IsEnum(['draft', 'published', 'archived'])
  status?: PostStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaDescription?: string;
}

export class UpdatePostDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  featuredImage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  categoryId?: number;

  @ApiPropertyOptional({ enum: ['draft', 'published', 'archived'] })
  @IsOptional()
  @IsEnum(['draft', 'published', 'archived'])
  status?: PostStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  metaDescription?: string;
}

// ========== Career DTOs ==========
export class CreateCareerDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  slug: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({
    enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'],
  })
  @IsOptional()
  @IsEnum(['full-time', 'part-time', 'contract', 'internship', 'remote'])
  employmentType?: EmploymentType;

  @ApiPropertyOptional({
    enum: ['fresher', 'junior', 'mid', 'senior', 'lead', 'manager'],
  })
  @IsOptional()
  @IsEnum(['fresher', 'junior', 'mid', 'senior', 'lead', 'manager'])
  experienceLevel?: ExperienceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salaryRange?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  requirements?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  benefits?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  applicationEmail?: string;

  @ApiPropertyOptional({ enum: ['draft', 'published', 'closed'] })
  @IsOptional()
  @IsEnum(['draft', 'published', 'closed'])
  status?: CareerStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  expiresAt?: Date;
}

export class UpdateCareerDto extends CreateCareerDto {}

// ========== Contact DTOs ==========
export class CreateContactDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  fullName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty()
  @IsString()
  message: string;

  @ApiPropertyOptional({
    enum: [
      'general',
      'support',
      'partnership',
      'press',
      'feedback',
      'complaint',
    ],
  })
  @IsOptional()
  @IsEnum([
    'general',
    'support',
    'partnership',
    'press',
    'feedback',
    'complaint',
  ])
  category?: ContactCategory;
}

// ========== Partnership DTOs ==========
export class CreatePartnershipDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  companyName: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  contactName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl()
  website?: string;

  @ApiPropertyOptional({
    enum: ['merchant', 'affiliate', 'advertiser', 'technology', 'other'],
  })
  @IsOptional()
  @IsEnum(['merchant', 'affiliate', 'advertiser', 'technology', 'other'])
  partnershipType?: PartnershipType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

// ========== FAQ DTOs ==========
export class CreateFaqDto {
  @ApiProperty()
  @IsString()
  question: string;

  @ApiProperty()
  @IsString()
  answer: string;

  @ApiPropertyOptional()
  @IsOptional()
  categoryId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateFaqDto extends CreateFaqDto {}

// ========== Setting DTOs ==========
export class UpdateSettingDto {
  @ApiProperty()
  @IsString()
  value: string;
}

// ========== Blog Rewriter DTO ==========
export class CreateBlogFromRewriterDto {
  @ApiProperty({ description: 'Tiêu đề bài viết (rewritten_title)' })
  @IsString()
  @MaxLength(500)
  title: string;

  @ApiProperty({ description: 'Nội dung HTML (rewritten_html)' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: 'Nội dung Markdown backup' })
  @IsOptional()
  @IsString()
  content_markdown?: string;

  @ApiPropertyOptional({ description: 'SEO title (<title> tag)' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  seo_title?: string;

  @ApiPropertyOptional({ description: 'SEO description (<meta>)' })
  @IsOptional()
  @IsString()
  seo_description?: string;

  @ApiPropertyOptional({ description: 'Excerpt cho listing/card' })
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiProperty({ description: 'URL slug (/blog/{slug})' })
  @IsString()
  @MaxLength(255)
  slug: string;

  @ApiPropertyOptional({
    description: 'Tên chuyên mục (string, sẽ auto-map sang category_id)',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Danh sách tags' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Từ khóa SEO chính' })
  @IsOptional()
  @IsString()
  focus_keyword?: string;

  @ApiPropertyOptional({ description: 'Từ khóa SEO phụ' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  secondary_keywords?: string[];

  @ApiPropertyOptional({ description: 'URL ảnh đại diện' })
  @IsOptional()
  @IsString()
  featured_image_url?: string;

  @ApiPropertyOptional({ description: 'Alt text ảnh đại diện' })
  @IsOptional()
  @IsString()
  featured_image_alt?: string;

  @ApiPropertyOptional({ description: 'Số từ' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  word_count?: number;

  @ApiPropertyOptional({ description: 'Thời gian đọc (phút)' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  reading_time?: number;

  @ApiPropertyOptional({ description: 'JSON-LD schema markup' })
  @IsOptional()
  schema_markup?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Trạng thái: published hoặc draft',
    enum: ['draft', 'published'],
  })
  @IsOptional()
  @IsEnum(['draft', 'published'])
  status?: 'draft' | 'published';

  @ApiPropertyOptional({ description: 'URL bài gốc' })
  @IsOptional()
  @IsString()
  source_url?: string;

  @ApiPropertyOptional({ description: 'Tác giả bài gốc' })
  @IsOptional()
  @IsString()
  source_author?: string;

  @ApiPropertyOptional({ description: 'Tất cả ảnh trong bài' })
  @IsOptional()
  @IsArray()
  all_images?: Array<{ src: string; alt: string; position: string }>;

  @ApiPropertyOptional({ description: 'Tất cả link Shopee trong bài' })
  @IsOptional()
  @IsArray()
  all_shopee_links?: Array<{
    anchor_text: string;
    shopee_url: string;
    resolved_url: string;
    original_url: string;
    link_type: string;
    position: string;
  }>;
}

// ========== Blog Publish DTO (n8n automation — nested format) ==========
export class PublishBlogDto {
  @ApiProperty({ description: 'Tiêu đề bài viết' })
  @IsString()
  @MaxLength(500)
  title: string;

  @ApiProperty({ description: 'Nội dung HTML hoàn chỉnh' })
  @IsString()
  content: string;

  @ApiProperty({ description: 'Excerpt cho listing/card' })
  @IsString()
  excerpt: string;

  @ApiProperty({ description: 'URL slug' })
  @IsString()
  @MaxLength(255)
  slug: string;

  @ApiProperty({ description: 'Tên chuyên mục' })
  @IsString()
  category: string;

  @ApiPropertyOptional({ description: 'Danh sách tags' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Ảnh đại diện {url, alt}' })
  @IsOptional()
  featured_image?: {
    url: string;
    alt: string;
  };

  @ApiPropertyOptional({ description: 'SEO metadata' })
  @IsOptional()
  seo?: {
    meta_title?: string;
    meta_description?: string;
    focus_keyword?: string;
    secondary_keywords?: string[];
  };

  @ApiPropertyOptional({ description: 'JSON-LD schema markup' })
  @IsOptional()
  schema_markup?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Tất cả ảnh trong bài' })
  @IsOptional()
  @IsArray()
  all_images?: Array<{ src: string; alt: string; position: string }>;

  @ApiProperty({ description: 'URL bài gốc (dùng chống trùng)' })
  @IsString()
  source_url: string;

  @ApiPropertyOptional({ description: 'Tên nguồn' })
  @IsOptional()
  @IsString()
  source_title?: string;

  @ApiPropertyOptional({ description: 'Số từ' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  word_count?: number;

  @ApiPropertyOptional({ description: 'Thời gian đọc (phút)' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  reading_time?: number;

  @ApiPropertyOptional({
    description: 'publish hoặc draft',
    enum: ['publish', 'draft'],
  })
  @IsOptional()
  @IsString()
  status?: string;
}
