-- Migration 058: Enrich login history with browser/OS version + fix country length
-- Adds browser_version, os_version columns; expands country VARCHAR

ALTER TABLE user_login_history
  ADD COLUMN IF NOT EXISTS browser_version VARCHAR(20),
  ADD COLUMN IF NOT EXISTS os_version VARCHAR(30);

-- Fix country column length (was VARCHAR(10), too short for "Vietnam")
ALTER TABLE user_login_history
  ALTER COLUMN country TYPE VARCHAR(100);

-- Backfill country/city from ip-api.com for existing records
-- (run manually if needed — skipped in auto-migration to avoid rate limit)
-- UPDATE user_login_history SET country = 'Vietnam', city = 'Ho Chi Minh City'
-- WHERE ip_address = '118.71.92.7' AND country IS NULL;
