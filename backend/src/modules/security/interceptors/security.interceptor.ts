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

  private readonly MONITORED_PREFIXES = [
    '/api/v1/auth',
    '/api/v1/admin',
    '/api/v1/security',
    '/api/v1/users',
    '/api/v1/payment',
    '/api/v1/withdrawals',
    '/api/v1/s/',
    '/auth',
    '/admin',
    '/security',
    '/users',
    '/payment',
    '/withdrawals',
    '/s/',
  ];

  private readonly SKIP_PREFIXES = [
    '/health',
    '/docs',
    '/status',
    '/api/v1/health',
    '/api/v1/payment/sepay-webhook',
    '/api/v1/facebook',
    '/api/v1/messenger',
    '/api/v1/telegram',
    '/payment/sepay-webhook',
    '/facebook',
    '/messenger',
    '/telegram',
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

    if (!this.shouldMonitor(request.path)) {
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
          path: request.path,
          method: request.method,
          queryKeyCount: Object.keys(request.query || {}).length,
          reason: suspicious.reason,
          matchedPattern: suspicious.pattern,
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
  ): { type: string; severity: string; reason: string; pattern?: string } | null {
    const { url, method, query, body } = request;

    const queryString = new URLSearchParams(query as any).toString();
    const bodyStr = this.sanitizeBody(body);
    const combined = `${url} ${queryString} ${bodyStr}`;

    for (const pattern of this.SUSPICIOUS_PATTERNS) {
      if (pattern.test(combined)) {
        return {
          type: this.getEventTypeForPattern(pattern),
          severity: this.getSeverityForPattern(pattern),
          reason: `Pattern matched: ${pattern.source}`,
          pattern: pattern.source,
        };
      }
    }

    // Detect unusual query parameters
    const queryParams = Object.keys(query);
    if (queryParams.length > 20) {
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

  private shouldMonitor(path: string): boolean {
    if (this.SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) return false;
    return this.MONITORED_PREFIXES.some((prefix) => path.startsWith(prefix));
  }

  private getEventTypeForPattern(pattern: RegExp): string {
    const source = pattern.source;
    if (source.includes('etc') || source.includes('root') || source.includes('\\.\\.')) return 'path_traversal_attempt';
    if (source.includes('script') || source.includes('javascript')) return 'xss_probe';
    if (source.includes('rm|wget|curl|nc|bash|sh|cmd')) return 'command_injection_probe';
    return 'suspicious_request';
  }

  private getSeverityForPattern(pattern: RegExp): string {
    const source = pattern.source;
    if (source.includes('rm|wget|curl|nc|bash|sh|cmd')) return 'critical';
    if (source.includes('etc') || source.includes('root')) return 'high';
    return 'medium';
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
