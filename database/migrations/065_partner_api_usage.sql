-- Partner API Usage (monthly aggregates, flushed from Redis daily)
CREATE TABLE IF NOT EXISTS partner_api_usage (
  usage_id      SERIAL PRIMARY KEY,
  partner_id    INT NOT NULL REFERENCES partner_profiles(partner_id),
  period        VARCHAR(7) NOT NULL,
  request_count BIGINT DEFAULT 0,
  link_converts BIGINT DEFAULT 0,
  page_views    BIGINT DEFAULT 0,
  unique_clicks BIGINT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(partner_id, period)
);
