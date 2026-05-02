-- Partner Landing Pages
CREATE TABLE IF NOT EXISTS partner_landing_pages (
  page_id       SERIAL PRIMARY KEY,
  partner_id    INT NOT NULL REFERENCES partner_profiles(partner_id) ON DELETE CASCADE,
  slug          VARCHAR(100) NOT NULL,
  title         VARCHAR(200) NOT NULL,
  content_json  JSONB NOT NULL DEFAULT '{}',
  seo_title     VARCHAR(200),
  seo_description VARCHAR(500),
  og_image      VARCHAR(500),
  is_published  BOOLEAN DEFAULT false,
  view_count    INT DEFAULT 0,
  click_count   INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(partner_id, slug)
);

CREATE INDEX idx_pages_partner ON partner_landing_pages(partner_id);
