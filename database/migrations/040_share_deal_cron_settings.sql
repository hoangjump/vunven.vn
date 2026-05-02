-- Migration: Add cron settings to platform_configs
-- Purpose: Store cron job settings like leaderboard rewards

-- Add a system config entry for share deal cron settings
INSERT INTO platform_configs (
  platform,
  display_name,
  is_active,
  extra_config,
  verification_status
) VALUES (
  'share_deal_cron',
  'Share Deal Cron Settings',
  true,
  jsonb_build_object(
    'leaderboard_rewards_enabled', true,
    'leaderboard_rewards_cron', '5 0 4 * *',
    'leaderboard_rewards_day', 4,
    'leaderboard_rewards_hour', 0,
    'leaderboard_rewards_minute', 5,
    'last_run', null,
    'next_run', null
  ),
  'verified'
) ON CONFLICT (platform) DO UPDATE SET
  extra_config = EXCLUDED.extra_config,
  updated_at = NOW();
