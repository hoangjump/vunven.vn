import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SecurityService } from '../security.service';
import { APPROVAL_REQUIRED_KEY } from '../decorators/approval.decorator';

interface ApprovalRequiredOptions {
  workflowType: string;
  threshold?: number;
  always?: boolean;
}

/**
 * Approval Guard
 * Implements 4-eye principle for sensitive actions
 */
@Injectable()
export class ApprovalGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly securityService: SecurityService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<ApprovalRequiredOptions>(
      APPROVAL_REQUIRED_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Check if approval is bypassed (for super_admin with explicit flag)
    if (request.bypassApproval) {
      return true;
    }

    // Create approval request instead of executing directly
    const targetId =
      request.params.id || request.body.userId || request.body.id;
    const targetType = this.extractTargetType(request);

    const approval = await this.securityService.createApprovalRequest(
      {
        workflowType: options.workflowType,
        targetId: targetId || 0,
        targetType,
        requestData: {
          method: request.method,
          path: request.route?.path || request.url,
          body: this.sanitizeBody(request.body),
          params: request.params,
        },
      },
      user.userId,
    );

    // Attach approval to request for controller to handle
    request.approvalRequired = true;
    request.approval = approval;

    throw new ForbiddenException({
      message: 'This action requires approval from another administrator',
      approvalId: approval.id,
      approval: {
        id: approval.id,
        workflowType: approval.workflowType,
        createdAt: approval.createdAt,
      },
    });
  }

  /**
   * Extract target type from request
   */
  private extractTargetType(request: any): string {
    const path = request.route?.path || request.url;

    if (path.includes('/users/')) return 'user';
    if (path.includes('/transactions/')) return 'transaction';
    if (path.includes('/withdrawals/')) return 'withdrawal';
    if (path.includes('/balance')) return 'balance_adjustment';

    return 'unknown';
  }

  /**
   * Sanitize body to remove sensitive data
   */
  private sanitizeBody(body: any): Record<string, unknown> {
    if (!body) return {};

    const sanitized = { ...body };

    // Remove sensitive fields
    const sensitiveKeys = ['password', 'passwordHash', 'token', 'secret'];
    for (const key of sensitiveKeys) {
      delete sanitized[key];
    }

    return sanitized;
  }
}
