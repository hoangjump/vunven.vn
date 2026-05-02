-- Partner Profiles (1:1 with users)
CREATE TABLE IF NOT EXISTS partner_profiles (
  partner_id    SERIAL PRIMARY KEY,
  user_id       INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  nickname      VARCHAR(50) NOT NULL UNIQUE,
  display_name  VARCHAR(100) NOT NULL,
  description   TEXT,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'active', 'suspended', 'cancelled')),

  -- Tier & Subscription
  tier          VARCHAR(10) NOT NULL DEFAULT 'free'
                CHECK (tier IN ('free', 'pro', 'ultra')),
  subscription_starts_at  TIMESTAMPTZ,
  subscription_expires_at TIMESTAMPTZ,
  auto_renew    BOOLEAN DEFAULT true,

  -- Affiliate IDs (encrypted at app level)
  shopee_affiliate_id    VARCHAR(255),
  lazada_affiliate_id    VARCHAR(255),
  tiktok_affiliate_id    VARCHAR(255),
  accesstrade_id         VARCHAR(255),

  -- Theme (structured JSON, NOT raw CSS)
  theme_config  JSONB DEFAULT '{"primaryColor":"#FF6B35","secondaryColor":"#1e40af","fontFamily":"Inter","borderRadius":8}',
  logo_url      VARCHAR(500),
  favicon_url   VARCHAR(500),

  -- SEO (Pro/Ultra only)
  seo_title         VARCHAR(200),
  seo_description   VARCHAR(500),
  og_image_url      VARCHAR(500),

  -- Floating icons
  floating_icons JSONB DEFAULT '[]',
  fanpage_url    VARCHAR(500),

  -- API Key (single key per partner, hashed)
  api_key_hash       VARCHAR(64),
  api_key_prefix     VARCHAR(16),
  api_key_created_at TIMESTAMPTZ,
  api_key_last_used  TIMESTAMPTZ,

  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_partner_nickname ON partner_profiles(nickname);
CREATE INDEX idx_partner_status ON partner_profiles(status);
CREATE INDEX idx_partner_api_key ON partner_profiles(api_key_hash) WHERE api_key_hash IS NOT NULL;
CREATE INDEX idx_partner_expires ON partner_profiles(subscription_expires_at)
  WHERE tier != 'free' AND status = 'active';
