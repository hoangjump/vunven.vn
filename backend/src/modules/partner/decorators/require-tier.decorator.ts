import { SetMetadata } from '@nestjs/common';

export const REQUIRE_TIER_KEY = 'requireTier';

/**
 * Require Tier Decorator
 * Use to specify which partner tiers can access a route
 * @example @RequireTier('pro', 'ultra')
 */
export const RequireTier = (...tiers: string[]) =>
  SetMetadata(REQUIRE_TIER_KEY, tiers);
