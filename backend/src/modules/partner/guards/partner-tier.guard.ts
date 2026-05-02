import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_TIER_KEY } from '../decorators/require-tier.decorator';

/**
 * Tier hierarchy: ultra > pro > free
 * Higher tiers have access to lower tier features.
 */
const TIER_HIERARCHY: Record<string, number> = {
  free: 0,
  pro: 1,
  ultra: 2,
};

/**
 * Partner Tier Guard
 * Checks if the partner's tier meets the minimum required tier for a route.
 * Must run after PartnerGuard (expects request.partnerProfile).
 */
@Injectable()
export class PartnerTierGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredTiers = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_TIER_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredTiers || requiredTiers.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const profile = request.partnerProfile;

    if (!profile) {
      throw new ForbiddenException('Active partner profile required');
    }

    const userTierLevel = TIER_HIERARCHY[profile.tier] ?? 0;

    // Find the minimum required tier level
    const minRequiredLevel = Math.min(
      ...requiredTiers.map((t) => TIER_HIERARCHY[t] ?? 0),
    );

    if (userTierLevel >= minRequiredLevel) {
      return true;
    }

    // Find the lowest required tier name for the error message
    const lowestRequiredTier = requiredTiers.reduce((lowest, current) => {
      return (TIER_HIERARCHY[current] ?? 0) < (TIER_HIERARCHY[lowest] ?? 0)
        ? current
        : lowest;
    });

    throw new ForbiddenException(
      `This feature requires ${lowestRequiredTier} plan or higher`,
    );
  }
}
