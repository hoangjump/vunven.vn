-- 079: Banners module — carousel banners for iOS/web dashboard
CREATE TABLE IF NOT EXISTS banners (
  banner_id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  link_url VARCHAR(500),
  link_type VARCHAR(20) DEFAULT 'web',
  target_id INT,
  platform VARCHAR(20) DEFAULT 'all',
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  click_count INT DEFAULT 0,
  created_by INT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_banners_active ON banners (is_active, sort_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_banners_platform ON banners (platform) WHERE is_active = true;
