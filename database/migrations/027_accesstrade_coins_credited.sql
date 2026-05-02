-- Migration: Add coins_credited tracking to accesstrade_conversions table
-- Description: Track when coins have been credited for approved AccessTrade conversions

-- Add coins tracking columns to accesstrade_conversions
ALTER TABLE accesstrade_conversions 
ADD COLUMN IF NOT EXISTS coins_credited BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS coins_credited_at TIMESTAMP;

-- Create index for efficient lookup of non-credited approved conversions
CREATE INDEX IF NOT EXISTS idx_accesstrade_pending_coin_credit 
ON accesstrade_conversions(internal_status, coins_credited) 
WHERE internal_status = 'approved' AND coins_credited = FALSE;

-- Comment on columns
COMMENT ON COLUMN accesstrade_conversions.coins_credited IS 'Whether coins have been credited for this conversion';
COMMENT ON COLUMN accesstrade_conversions.coins_credited_at IS 'Timestamp when coins were credited';
