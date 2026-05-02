import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PartnerProfile } from '../entities/partner-profile.entity';
import { PartnerService } from '../partner.service';

const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

/**
 * Partner Guard
 * Ensures the authenticated user has an active partner profile.
 * Must run after JwtAuthGuard.
 * Performs lazy subscription downgrade when tier has expired past grace period.
 */
@Injectable()
export class PartnerGuard implements CanActivate {
  constructor(
    @InjectRepository(PartnerProfile)
    private readonly partnerRepo: Repository<PartnerProfile>,
    private readonly partnerService: PartnerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Active partner profile required');
    }

    const profile = await this.partnerRepo.findOne({
      where: { userId: user.userId, status: 'active' },
    });

    if (!profile) {
      throw new ForbiddenException('Active partner profile required');
    }

    // Lazy subscription check: downgrade if expired past grace period
    if (profile.tier !== 'free' && profile.subscriptionExpiresAt) {
      const now = new Date();
      if (now > profile.subscriptionExpiresAt) {
        const graceCutoff = new Date(
          profile.subscriptionExpiresAt.getTime() + GRACE_PERIOD_MS,
        );

        if (now > graceCutoff) {
          await this.partnerService.downgradeToFree(profile.partnerId);
          profile.tier = 'free';
        }
      }
    }

    request.partnerProfile = profile;
    return true;
  }
}
