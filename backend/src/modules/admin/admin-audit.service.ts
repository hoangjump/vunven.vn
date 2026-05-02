import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminAuditLog } from './entities/admin-audit-log.entity';

/**
 * Admin Audit Service
 * H6: Logs all admin actions for security audit trail
 */
@Injectable()
export class AdminAuditService {
  private readonly logger = new Logger(AdminAuditService.name);

  constructor(
    @InjectRepository(AdminAuditLog)
    private readonly auditRepo: Repository<AdminAuditLog>,
  ) {}

  /**
   * Log an admin action
   */
  async log(params: {
    adminUserId: number;
    action: string;
    targetType?: string;
    targetId?: string;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      const entry = this.auditRepo.create({
        adminUserId: params.adminUserId,
        action: params.action,
        targetType: params.targetType || null,
        targetId: params.targetId || null,
        details: params.details || {},
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      });
      await this.auditRepo.save(entry);
    } catch (error) {
      // Never let audit failures block admin operations
      this.logger.error(`Failed to log audit: ${error.message}`, error.stack);
    }
  }

  /**
   * Get audit logs with pagination
   */
  async getLogs(options?: {
    adminUserId?: number;
    action?: string;
    targetType?: string;
    page?: number;
    limit?: number;
  }): Promise<{ logs: AdminAuditLog[]; total: number }> {
    const page = options?.page || 1;
    const limit = Math.min(options?.limit || 50, 100);

    const qb = this.auditRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.adminUser', 'admin')
      .orderBy('log.createdAt', 'DESC');

    if (options?.adminUserId) {
      qb.andWhere('log.adminUserId = :adminUserId', {
        adminUserId: options.adminUserId,
      });
    }
    if (options?.action) {
      qb.andWhere('log.action = :action', { action: options.action });
    }
    if (options?.targetType) {
      qb.andWhere('log.targetType = :targetType', {
        targetType: options.targetType,
      });
    }

    const [logs, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { logs, total };
  }
}
