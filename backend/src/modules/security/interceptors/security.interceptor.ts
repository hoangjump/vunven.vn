import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { SecurityService } from '../security.service';
import { CreateSecurityEventDto } from '../dto/security-event.dto';

/**
 * SecurityInterceptor - Log suspicious requests
 * Inspired by https://github.com/ForbesLindesay/atdatabases
 * NEVER blocks, only monitors for security events
 */
@Injectable()
export class SecurityInterceptor implements NestInterceptor {
  private readonly logger = new Logger(SecurityInterceptor.name);

  // Known good paths - skip monitoring
  private readonly WHITELIST_PATHS = [
    '/health',
    '/docs',
    '/status',
    '/api/v1/health',
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/google',
    '/api/v1/auth/refresh',
    '/api/v1/users',
    '/api/v1/admin',
    '/api/v1/merchants',
    '/api/v1/categories',
    '/api/v1/cashback',
    '/api/v1/transactions',
    '/api/v1/withdrawals',
    '/api/v1/coins',
    '/api/v1/events',
    '/api/v1/s/',
    '/api/v1/facebook',
  ];

  // Suspicious patterns - only CLEAR attacks
  private readonly SUSPICIOUS_PATTERNS = [
    /\.\.[\/\\]/, // Path traversal
    /%2e%2e[\/\\]/i, // Encoded path traversal
    /\/etc\/passwd/i, // Unix file access
    /\/root\//i, // Root access
    /<script[^>]*>/i, // Script tags
    /javascript:[^a-z]/i, // javascript: protocol
    /;\s*(rm|wget|curl|nc|bash|sh|cmd)\s+/i, // Command injection
  ];

  constructor(private readonly securityService: SecurityService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();

    // Skip whitelisted paths
    if (this.isWhitelisted(request.path)) {
      return next.handle();
    }

    // Async check (don't block the request)
    this.checkSuspiciousRequest(request);

    return next.handle();
  }

  /**
   * Check if request is suspicious (async, non-blocking)
   */
  private async checkSuspiciousRequest(request: Request): Promise<void> {
    const ip = this.extractIP(request);
    const suspicious = this.analyzeRequest(request);

    if (suspicious) {
      this.logger.warn(
        `🛡️ Suspicious request from ${ip}: ${request.method} ${request.url}`,
      );

      try {
        const dto = new CreateSecurityEventDto();
        dto.eventType = suspicious.type as any;
        dto.severity = suspicious.severity as any;
        dto.ipAddress = ip;
        dto.userAgent = request.headers['user-agent'] || null;
        dto.details = {
          url: request.url,
          method: request.method,
          query: request.query,
          reason: suspicious.reason,
        };
        dto.actionTaken = 'logged';
        await this.securityService.createEvent(dto);
      } catch (e) {
        // Silently fail - don't break the app
        this.logger.error(`Failed to log security event: ${e.message}`);
      }
    }
  }

  /**
   * Analyze request for suspicious patterns
   */
  private analyzeRequest(
    request: Request,
  ): { type: string; severity: string; reason: string } | null {
    const { url, method, query, body } = request;

    // Check query string and body only (not URL path)
    const queryString = new URLSearchParams(query as any).toString();
    const bodyStr = this.sanitizeBody(body);
    const combined = `${queryString} ${bodyStr}`;

    // Check each pattern
    for (const pattern of this.SUSPICIOUS_PATTERNS) {
      if (pattern.test(combined)) {
        return {
          type: 'suspicious_request',
          severity: 'medium',
          reason: `Pattern matched: ${pattern.source}`,
        };
      }
    }

    // Detect unusual query parameters
    const queryParams = Object.keys(query);
    if (queryParams.length > 10) {
      return {
        type: 'unusual_request',
        severity: 'low',
        reason: 'Too many query parameters',
      };
    }

    // Detect very long URLs
    if (url.length > 500) {
      return {
        type: 'unusual_request',
        severity: 'low',
        reason: 'Unusually long URL',
      };
    }

    return null;
  }

  /**
   * Check if path is whitelisted
   */
  private isWhitelisted(path: string): boolean {
    return this.WHITELIST_PATHS.some((whitelist) => path.startsWith(whitelist));
  }

  /**
   * Extract IP address from request
   */
  private extractIP(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
      (request.headers['x-real-ip'] as string) ||
      (request.headers['cf-connecting-ip'] as string) ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }

  /**
   * Safely sanitize body for analysis
   */
  private sanitizeBody(body: any): string {
    if (!body || typeof body !== 'object') return '';
    try {
      const str = JSON.stringify(body);
      return str.length > 200 ? str.substring(0, 200) : str;
    } catch {
      return '';
    }
  }
}
