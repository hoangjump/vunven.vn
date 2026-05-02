import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const MFA_REQUIRED_KEY = 'mfaRequired';

/**
 * MFA Guard
 * Requires user to have MFA enabled and verified
 */
@Injectable()
export class MfaGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if MFA is required for this route
    const isMfaRequired = this.reflector.getAllAndOverride<boolean>(
      MFA_REQUIRED_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!isMfaRequired) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Check MFA status from user object (populated in auth service)
    // This avoids circular dependency with MfaService
    if (!user.mfaEnabled) {
      throw new ForbiddenException(
        'MFA must be enabled to access this resource. Please enable two-factor authentication.',
      );
    }

    // Check if MFA was verified in this session
    if (!request.mfaVerified) {
      throw new ForbiddenException(
        'MFA verification required. Please provide your two-factor authentication code.',
      );
    }

    return true;
  }
}

/**
 * Decorator to mark routes that require MFA
 * Usage: @RequireMfa() before method definition
 */
export const RequireMfa = () =>
  applyDecorators(UseGuards(MfaGuard), SetMetadata(MFA_REQUIRED_KEY, true));
