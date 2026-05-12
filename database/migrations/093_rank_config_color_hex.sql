-- Add color_hex used by RankConfig entity and admin rank settings.
ALTER TABLE rank_configs
  ADD COLUMN IF NOT EXISTS color_hex VARCHAR(20) DEFAULT '#A0522D';

UPDATE rank_configs
SET color_hex = COALESCE(NULLIF(badge_color, ''), color_hex, '#A0522D')
WHERE color_hex IS NULL OR color_hex = '' OR color_hex = '#A0522D';
