-- 074: Unify Partner + Extension into single tier system
-- partner_profiles.tier is now the single source of truth
-- partner_license_keys gets `tier` column (replaces plan_id dependency)

-- Add tier column to license keys
ALTER TABLE partner_license_keys
  ADD COLUMN IF NOT EXISTS tier VARCHAR(10);

-- Migrate existing data: map plan_id → tier code
UPDATE partner_license_keys SET tier = 'free' WHERE plan_id = 1 AND tier IS NULL;
UPDATE partner_license_keys SET tier = 'pro' WHERE plan_id IN (2, 3) AND tier IS NULL;
UPDATE partner_license_keys SET tier = 'ultra' WHERE plan_id = 4 AND tier IS NULL;

-- Default for any remaining
UPDATE partner_license_keys SET tier = 'free' WHERE tier IS NULL;

-- Set NOT NULL after migration
ALTER TABLE partner_license_keys ALTER COLUMN tier SET DEFAULT 'free';
