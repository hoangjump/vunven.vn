-- Make landing page slug globally unique (not per-partner)
-- URL structure changes from tool.vunven.vn/{nickname}/{slug} to tool.vunven.vn/{slug}

-- Drop the old per-partner unique constraint
ALTER TABLE partner_landing_pages DROP CONSTRAINT IF EXISTS partner_landing_pages_partner_id_slug_key;

-- Add global unique constraint on slug
ALTER TABLE partner_landing_pages ADD CONSTRAINT partner_landing_pages_slug_unique UNIQUE (slug);

-- Add index for fast slug lookup
CREATE INDEX IF NOT EXISTS idx_pages_slug ON partner_landing_pages(slug) WHERE is_published = true;
