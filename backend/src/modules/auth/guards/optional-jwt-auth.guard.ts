import { Injectable, ExecutionContext, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Optional JWT Authentication Guard
 * Allows requests without token but attaches user if token is valid
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(OptionalJwtAuthGuard.name);

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers?.authorization;

    // If no auth header, allow the request (user will be undefined)
    if (!authHeader) {
      return true;
    }

    // If auth header exists, validate it
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    // SECURITY (M2): Log auth errors instead of silently swallowing
    if (err || info) {
      this.logger.debug(
        `Optional auth failed: ${err?.message || info?.message || 'unknown'}`,
      );
    }
    // Don't throw error, just return user (or undefined if not authenticated)
    return user || null;
  }
}
