-- Migration: Add reward columns to share_deal_leaderboard
-- Purpose: Track monthly leaderboard reward distribution

-- Add reward_xu column (amount of Xu rewarded)
ALTER TABLE share_deal_leaderboard 
ADD COLUMN IF NOT EXISTS reward_xu INTEGER DEFAULT 0;

-- Add reward_distributed_at column (when reward was distributed)
ALTER TABLE share_deal_leaderboard 
ADD COLUMN IF NOT EXISTS reward_distributed_at TIMESTAMPTZ DEFAULT NULL;

-- Add index for querying distributed rewards
CREATE INDEX IF NOT EXISTS idx_leaderboard_reward_distributed 
ON share_deal_leaderboard(reward_xu) WHERE reward_xu > 0;

-- Comment for documentation
COMMENT ON COLUMN share_deal_leaderboard.reward_xu IS 'Xu bonus rewarded for ranking position (Top 1: 50000, Top 2: 30000, etc.)';
COMMENT ON COLUMN share_deal_leaderboard.reward_distributed_at IS 'Timestamp when the reward was distributed (null = not yet distributed)';
