-- Migration 034: Collection referral bonus tracking
-- Adds bonus tracking columns to collections table
-- Supports the collection referral system (replaces Share Deals)

-- Add bonus tracking to collections
ALTER TABLE collections ADD COLUMN IF NOT EXISTS total_bonus_xu INTEGER DEFAULT 0;
ALTER TABLE collections ADD COLUMN IF NOT EXISTS total_referral_orders INTEGER DEFAULT 0;

-- Index for finding collections by userId efficiently (for order sync)
CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);
