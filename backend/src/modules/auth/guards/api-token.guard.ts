import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '@modules/users/users.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * API Token Guard
 * Validates API token OR JWT from header for external integrations
 *
 * Supports both authentication methods:
 * 1. API Token: X-API-Token header or ?token= query param
 * 2. JWT: Authorization: Bearer <jwt_token>
 *
 * Usage: Add @UseGuards(ApiTokenGuard) to controller or method
 */
@Injectable()
export class ApiTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();

    // Try API Token first (X-API-Token header or ?token query)
    const apiToken = this.extractApiToken(request);
    if (apiToken) {
      const user = await this.usersService.findByApiToken(apiToken);
      if (user) {
        request.user = user;
        return true;
      }
    }

    // Try JWT from Authorization header
    const jwtToken = this.extractJwtToken(request);
    if (jwtToken) {
      try {
        const payload = this.jwtService.verify(jwtToken, {
          secret: this.configService.get<string>('JWT_SECRET'),
        });
        const user = await this.usersService.findById(payload.sub);
        if (user) {
          request.user = user;
          return true;
        }
      } catch (err) {
        // JWT invalid, continue to throw error
      }
    }

    throw new UnauthorizedException('Valid API Token or JWT is required');
  }

  private extractApiToken(request: any): string | null {
    // SECURITY (H16): Only accept API token from header, NOT query parameter
    const apiTokenHeader = request.headers['x-api-token'];
    if (apiTokenHeader) {
      return apiTokenHeader;
    }

    return null;
  }

  private extractJwtToken(request: any): string | null {
    const authHeader = request.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return null;
  }
}
