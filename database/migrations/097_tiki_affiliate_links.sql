-- Tiki affiliate link generation

CREATE TABLE IF NOT EXISTS tiki_ref_sequences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NULL REFERENCES users(user_id) ON DELETE SET NULL,
  referral_code VARCHAR(100) NOT NULL UNIQUE,
  current_sequence INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tiki_affiliate_links (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  referral_code VARCHAR(100) NOT NULL,
  sequence INTEGER NOT NULL,
  campaign_code VARCHAR(150) NOT NULL UNIQUE,
  campaign_name VARCHAR(100) NOT NULL,
  original_link TEXT NOT NULL,
  tracking_link TEXT NULL,
  short_url_id INTEGER NULL REFERENCES shortened_urls(url_id) ON DELETE SET NULL,
  short_code VARCHAR(50) NULL,
  raw_response JSONB NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'success',
  error_message TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT tiki_affiliate_links_status_check CHECK (status IN ('success', 'failed')),
  CONSTRAINT tiki_affiliate_links_ref_sequence_unique UNIQUE (referral_code, sequence)
);

CREATE INDEX IF NOT EXISTS idx_tiki_ref_sequences_referral_code ON tiki_ref_sequences(referral_code);
CREATE INDEX IF NOT EXISTS idx_tiki_affiliate_links_user_id ON tiki_affiliate_links(user_id);
CREATE INDEX IF NOT EXISTS idx_tiki_affiliate_links_referral_code ON tiki_affiliate_links(referral_code);
CREATE INDEX IF NOT EXISTS idx_tiki_affiliate_links_campaign_code ON tiki_affiliate_links(campaign_code);
CREATE INDEX IF NOT EXISTS idx_tiki_affiliate_links_short_code ON tiki_affiliate_links(short_code);
CREATE INDEX IF NOT EXISTS idx_tiki_affiliate_links_created_at ON tiki_affiliate_links(created_at DESC);
