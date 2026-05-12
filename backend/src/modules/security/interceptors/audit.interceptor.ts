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
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SecurityService } from '../security.service';
import { AdminAuditLog } from '@modules/admin/entities/admin-audit-log.entity';

/**
 * AuditInterceptor - Auto-log admin requests
 * Logs all admin actions for security audit trail
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);
  private readonly adminPrefix = '/admin';

  constructor(
    private readonly securityService: SecurityService,
    @InjectRepository(AdminAuditLog)
    private readonly adminAuditRepo: Repository<AdminAuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse();

    if (!this.isAuditedRoute(request)) {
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

          if (this.isMutation(request.method)) {
            await this.writeAdminAudit(auditData, request, response.statusCode, duration);

            if (this.isSensitiveMutation(request)) {
              try {
                await this.securityService.createEvent({
                  eventType: this.getSensitiveEventType(request),
                  severity: this.getSensitiveSeverity(request),
                  userId: auditData.adminUserId,
                  ipAddress: auditData.ipAddress,
                  userAgent: auditData.userAgent,
                  details: {
                    action: auditData.action,
                    category: this.getActionCategory(request.path),
                    statusCode: response.statusCode,
                    duration,
                  },
                  actionTaken: 'logged',
                });
              } catch (error) {
                this.logger.error(`Failed to create security event: ${error.message}`);
              }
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

  private isAuditedRoute(request: Request): boolean {
    return request.path.startsWith(this.adminPrefix) || request.path.startsWith('/security');
  }

  private async writeAdminAudit(
    auditData: {
      adminUserId: number | null;
      action: string;
      method: string;
      path: string;
      ipAddress: string;
      userAgent: string | string[] | null;
      requestBody: any;
      timestamp: Date;
    },
    request: Request,
    statusCode: number,
    duration: number,
  ): Promise<void> {
    try {
      await this.adminAuditRepo.save(
        this.adminAuditRepo.create({
          adminUserId: auditData.adminUserId || 0,
          action: auditData.action.slice(0, 100),
          targetType: this.getActionCategory(request.path),
          details: {
            method: auditData.method,
            path: auditData.path,
            body: auditData.requestBody,
            statusCode,
            duration,
          },
          ipAddress: auditData.ipAddress,
          userAgent: Array.isArray(auditData.userAgent)
            ? auditData.userAgent.join(', ')
            : auditData.userAgent || undefined,
        }),
      );
    } catch (error) {
      this.logger.error(`Failed to create admin audit log: ${error.message}`);
    }
  }

  /**
   * Check if request is a mutation (writes data)
   */
  private isMutation(method: string): boolean {
    return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  }

  private isSensitiveMutation(request: Request): boolean {
    const path = request.path;
    return path.startsWith('/security')
      || path.includes('/account-status')
      || path.includes('/cancel-deletion')
      || path.includes('/revoke-sessions')
      || path.includes('/balance')
      || path.includes('/withdrawal')
      || path.includes('/payments')
      || path.includes('/ops');
  }

  private getSensitiveEventType(request: Request): string {
    const path = request.path;
    if (path.includes('/ip/block')) return 'security_ip_blocked';
    if (path.includes('/ip/unblock')) return 'security_ip_unblocked';
    if (path.includes('/ip/whitelist')) return request.method === 'DELETE' ? 'security_ip_whitelist_removed' : 'security_ip_whitelisted';
    if (path.includes('/events/resolve')) return 'security_event_resolved';
    if (path.includes('/alerts') && path.includes('/resolve')) return 'security_alert_resolved';
    if (path.includes('/revoke-sessions')) return 'ops_session_revoked';
    if (path.includes('/account-status')) return 'user_account_status_changed';
    return 'admin_privileged_action';
  }

  private getSensitiveSeverity(request: Request): 'low' | 'medium' | 'high' | 'critical' {
    const path = request.path;
    if (path.includes('/ip/whitelist')) return 'high';
    if (path.includes('/account-status') || path.includes('/revoke-sessions')) return 'high';
    return 'medium';
  }

  private getActionCategory(path: string): string {
    if (path.startsWith('/security')) return 'security';
    if (path.includes('/ops')) return 'ops';
    if (path.includes('/payments') || path.includes('/withdrawal') || path.includes('/balance')) return 'finance';
    if (path.includes('/users')) return 'user_risk';
    if (path.includes('/cms') || path.includes('/moderation')) return 'content_moderation';
    return 'admin';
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
      'authorization',
      'cookie',
      'refreshToken',
      'accessToken',
      'bankAccount',
    ];
    return this.redactObject(body, sensitiveFields);
  }

  private redactObject(value: any, sensitiveFields: string[]): any {
    if (Array.isArray(value)) {
      return value.map((item) => this.redactObject(item, sensitiveFields));
    }
    if (!value || typeof value !== 'object') return value;

    const sanitized = { ...value };
    for (const [key, nestedValue] of Object.entries(sanitized)) {
      if (sensitiveFields.some((field) => field.toLowerCase() === key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = this.redactObject(nestedValue, sensitiveFields);
      }
    }

    return sanitized;
  }
}
