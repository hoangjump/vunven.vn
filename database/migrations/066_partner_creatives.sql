-- Partner Feed Creatives
CREATE TABLE IF NOT EXISTS partner_creatives (
  creative_id   SERIAL PRIMARY KEY,
  partner_id    INT NOT NULL REFERENCES partner_profiles(partner_id) ON DELETE CASCADE,
  title         VARCHAR(200),
  media_url     VARCHAR(500) NOT NULL,
  media_type    VARCHAR(20) DEFAULT 'image',
  thumbnail_url VARCHAR(500),
  affiliate_url VARCHAR(500),
  product_url   VARCHAR(500),
  download_count INT DEFAULT 0,
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_creatives_partner ON partner_creatives(partner_id);
