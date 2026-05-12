-- AccessTrade accounts can manage multiple platform channels.

CREATE TABLE IF NOT EXISTS accesstrade_config_platforms (
  id SERIAL PRIMARY KEY,
  config_id INTEGER NOT NULL REFERENCES accesstrade_configs(id) ON DELETE CASCADE,
  platform_code VARCHAR(50) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  default_campaign_id VARCHAR(100),
  default_region_code VARCHAR(50),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_accesstrade_config_platform UNIQUE (config_id, platform_code)
);

CREATE INDEX IF NOT EXISTS idx_accesstrade_config_platforms_platform
  ON accesstrade_config_platforms(platform_code, is_active);

INSERT INTO accesstrade_config_platforms (
  config_id,
  platform_code,
  display_name,
  is_active,
  default_region_code
)
SELECT c.id, platform.platform_code, platform.display_name, c."isActive", c.region
FROM accesstrade_configs c
CROSS JOIN (
  VALUES
    ('lazada', 'Lazada'),
    ('tiktokshop', 'TikTok Shop')
) AS platform(platform_code, display_name)
ON CONFLICT (config_id, platform_code) DO NOTHING;

ALTER TABLE accesstrade_campaign_links
  ADD COLUMN IF NOT EXISTS config_id INTEGER REFERENCES accesstrade_configs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS platform_code VARCHAR(50) NOT NULL DEFAULT 'lazada';

CREATE INDEX IF NOT EXISTS idx_accesstrade_campaign_links_config_platform
  ON accesstrade_campaign_links(config_id, platform_code);

UPDATE accesstrade_campaign_links cl
SET config_id = first_config.id
FROM (
  SELECT id
  FROM accesstrade_configs
  ORDER BY CASE WHEN region = 'vn' THEN 0 ELSE 1 END, id
  LIMIT 1
) first_config
WHERE cl.config_id IS NULL;
