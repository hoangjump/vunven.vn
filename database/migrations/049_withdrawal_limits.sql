-- Migration 049: Add withdrawal limits to rank_configs
-- CRITICAL #3: Rank-based withdrawal limits (daily + monthly + per-request)

-- Add withdrawal limit columns to rank_configs
ALTER TABLE rank_configs ADD COLUMN IF NOT EXISTS daily_withdrawal_limit DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE rank_configs ADD COLUMN IF NOT EXISTS monthly_withdrawal_limit DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE rank_configs ADD COLUMN IF NOT EXISTS max_withdrawal_per_request DECIMAL(12, 2) DEFAULT 0;

-- 0 = unlimited (no limit)
-- Values are in VNĐ

COMMENT ON COLUMN rank_configs.daily_withdrawal_limit IS 'Max VNĐ per day (0 = unlimited)';
COMMENT ON COLUMN rank_configs.monthly_withdrawal_limit IS 'Max VNĐ per month (0 = unlimited)';
COMMENT ON COLUMN rank_configs.max_withdrawal_per_request IS 'Max VNĐ per single request (0 = use global default)';

-- Set default limits per rank
UPDATE rank_configs SET
  daily_withdrawal_limit = 500000,
  monthly_withdrawal_limit = 5000000,
  max_withdrawal_per_request = 500000
WHERE code = 'trainee';

UPDATE rank_configs SET
  daily_withdrawal_limit = 2000000,
  monthly_withdrawal_limit = 20000000,
  max_withdrawal_per_request = 2000000
WHERE code = 'expert';

UPDATE rank_configs SET
  daily_withdrawal_limit = 5000000,
  monthly_withdrawal_limit = 50000000,
  max_withdrawal_per_request = 5000000
WHERE code = 'elite';

UPDATE rank_configs SET
  daily_withdrawal_limit = 10000000,
  monthly_withdrawal_limit = 0,
  max_withdrawal_per_request = 10000000
WHERE code = 'champion';

UPDATE rank_configs SET
  daily_withdrawal_limit = 0,
  monthly_withdrawal_limit = 0,
  max_withdrawal_per_request = 50000000
WHERE code = 'master';
