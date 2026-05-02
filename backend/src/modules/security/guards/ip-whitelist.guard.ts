import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SecurityService } from '../security.service';

export const IP_WHITELIST_KEY = 'ipWhitelist';

/**
 * IP Whitelist Guard
 * Only allows access from whitelisted IP addresses
 */
@Injectable()
export class IpWhitelistGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly securityService: SecurityService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if IP whitelist is enabled for this route
    const isWhitelistEnabled = this.reflector.getAllAndOverride<boolean>(
      IP_WHITELIST_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!isWhitelistEnabled) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const ipAddress = this.extractIP(request);

    if (!ipAddress) {
      throw new ForbiddenException('Unable to determine IP address');
    }

    // Check if IP is blocked
    const isBlocked = await this.securityService.isIPBlocked(ipAddress);
    if (isBlocked) {
      throw new ForbiddenException(
        'Access denied: Your IP address has been blocked',
      );
    }

    // Check if IP is whitelisted
    const isWhitelisted = await this.securityService.isIPWhitelisted(ipAddress);
    if (!isWhitelisted) {
      throw new ForbiddenException(
        'Access denied: Your IP address is not whitelisted. Please contact administrator.',
      );
    }

    return true;
  }

  /**
   * Extract IP address from request
   */
  private extractIP(request: any): string | null {
    // Check common headers for proxy/CDN
    const headers = [
      'x-forwarded-for',
      'x-real-ip',
      'cf-connecting-ip',
      'x-client-ip',
    ];

    for (const header of headers) {
      const ip = request.headers[header];
      if (ip) {
        // x-forwarded-for can contain multiple IPs
        const firstIp = ip.split(',')[0].trim();
        return firstIp;
      }
    }

    return request.ip || request.connection?.remoteAddress || null;
  }
}

/**
 * Decorator to mark routes that require IP whitelist
 */
export const RequireIpWhitelist =
  () => (target: object, propertyKey?: string | symbol) => {
    Reflect.decorate(
      [Reflect.metadata(IP_WHITELIST_KEY, true)],
      target,
      propertyKey!,
      Object.getOwnPropertyDescriptor(target, propertyKey!),
    );
  };
