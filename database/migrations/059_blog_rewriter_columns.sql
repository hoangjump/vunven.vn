-- Migration 059: Add blog rewriter columns to cms_posts
-- These columns support auto-publishing from Blog Rewriter API

-- Content & SEO
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS content_markdown TEXT;
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS focus_keyword VARCHAR(255);
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS secondary_keywords JSONB DEFAULT '[]';
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]';
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS featured_image_alt VARCHAR(500);

-- Reading stats
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS word_count INTEGER DEFAULT 0;
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS reading_time INTEGER DEFAULT 0;

-- Schema & structured data
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS schema_markup JSONB;

-- Source tracking
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS source_url VARCHAR(500);
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS source_author VARCHAR(255);

-- Assets (images & shopee links from rewriter)
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS all_images JSONB DEFAULT '[]';
ALTER TABLE cms_posts ADD COLUMN IF NOT EXISTS all_shopee_links JSONB DEFAULT '[]';

-- Seed 12 blog categories for vunven.vn
INSERT INTO cms_categories (slug, name, type, sort_order, is_active)
VALUES
  ('review-san-pham', 'Review sản phẩm', 'blog', 1, true),
  ('meo-mua-sam', 'Mẹo mua sắm', 'blog', 2, true),
  ('khuyen-mai', 'Khuyến mãi', 'blog', 3, true),
  ('so-sanh-san-pham', 'So sánh sản phẩm', 'blog', 4, true),
  ('huong-dan', 'Hướng dẫn', 'blog', 5, true),
  ('tin-tuc', 'Tin tức', 'blog', 6, true),
  ('lam-dep', 'Làm đẹp', 'blog', 7, true),
  ('thoi-trang', 'Thời trang', 'blog', 8, true),
  ('cong-nghe', 'Công nghệ', 'blog', 9, true),
  ('gia-dung', 'Gia dụng', 'blog', 10, true),
  ('suc-khoe', 'Sức khỏe', 'blog', 11, true),
  ('am-thuc', 'Ẩm thực', 'blog', 12, true)
ON CONFLICT (slug) DO NOTHING;
