import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { SecurityService } from '../security.service';

/**
 * AuditInterceptor - Auto-log admin requests
 * Logs all admin actions for security audit trail
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);
  private readonly adminPrefix = '/admin';

  constructor(private readonly securityService: SecurityService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse();

    // Only log admin routes
    if (!this.isAdminRoute(request)) {
      return next.handle();
    }

    const startTime = Date.now();
    const user = (request as any).user;

    // Capture request details
    const auditData = {
      adminUserId: user?.userId || null,
      adminEmail: user?.email || null,
      action: `${request.method} ${request.path}`,
      method: request.method,
      path: request.path,
      ipAddress: this.extractIP(request),
      userAgent: request.headers['user-agent'] || null,
      requestBody: this.sanitizeBody(request.body),
      timestamp: new Date(),
    };

    return next.handle().pipe(
      tap({
        next: async () => {
          const duration = Date.now() - startTime;

          // Log successful admin actions
          if (this.isMutation(request.method)) {
            try {
              await this.securityService.createEvent({
                eventType: 'admin_action',
                severity: 'low',
                userId: auditData.adminUserId,
                ipAddress: auditData.ipAddress,
                userAgent: auditData.userAgent,
                details: {
                  ...auditData,
                  statusCode: response.statusCode,
                  duration,
                },
                actionTaken: 'logged',
              });
            } catch (error) {
              this.logger.error(`Failed to create audit log: ${error.message}`);
            }
          }

          this.logger.log(
            `Admin Action: ${auditData.action} by ${auditData.adminEmail} from ${auditData.ipAddress} (${duration}ms)`,
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;

          // Log failed admin actions (possible security issues)
          this.logger.warn(
            `Admin Action Failed: ${auditData.action} by ${auditData.adminEmail} from ${auditData.ipAddress} - ${error.message}`,
          );

          // Create security event for failures
          this.securityService
            .createEvent({
              eventType: 'admin_action_failed',
              severity: 'medium',
              userId: auditData.adminUserId,
              ipAddress: auditData.ipAddress,
              userAgent: auditData.userAgent,
              details: {
                ...auditData,
                error: error.message,
                statusCode: error.status || 500,
                duration,
              },
              actionTaken: 'logged',
            })
            .catch((e) =>
              this.logger.error(
                `Failed to create security event: ${e.message}`,
              ),
            );
        },
      }),
    );
  }

  /**
   * Check if route is an admin route
   */
  private isAdminRoute(request: Request): boolean {
    return request.path.startsWith(this.adminPrefix);
  }

  /**
   * Check if request is a mutation (writes data)
   */
  private isMutation(method: string): boolean {
    return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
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
   * Sanitize request body (remove sensitive data)
   */
  private sanitizeBody(body: any): any {
    if (!body) return null;

    const sensitiveFields = [
      'password',
      'newPassword',
      'currentPassword',
      'token',
      'secret',
      'apiKey',
    ];
    const sanitized = { ...body };

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    }

    return sanitized;
  }
}
