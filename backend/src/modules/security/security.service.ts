import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { UserLoginHistory } from '@modules/auth/entities/user-login-history.entity';
import { AdminAuditLog } from '@modules/admin/entities/admin-audit-log.entity';

type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';
import { SecurityEvent } from './entities/security-event.entity';
import { IpWhitelist } from './entities/ip-whitelist.entity';
import { IpBlacklist } from './entities/ip-blacklist.entity';
import { SecurityAlert } from './entities/security-alert.entity';
import { ApprovalWorkflow } from './entities/approval-workflow.entity';
import {
  CreateSecurityEventDto,
  GetSecurityEventsDto,
  ResolveSecurityEventDto,
} from './dto/security-event.dto';
import { BlockIpDto, UnblockIpDto } from './dto/block-ip.dto';
import { WhitelistIpDto, RemoveWhitelistIpDto } from './dto/whitelist-ip.dto';
import {
  CreateApprovalRequestDto,
  RespondApprovalDto,
  GetApprovalsDto,
} from './dto/approval.dto';
import { SecurityMetricsDto, ThreatFeedDto } from './dto/security-metrics.dto';

/**
 * Security Service
 * Core security functionality: events, IP management, approvals
 */
@Injectable()
export class SecurityService {
  private readonly logger = new Logger(SecurityService.name);

  constructor(
    @InjectRepository(SecurityEvent)
    private readonly securityEventRepo: Repository<SecurityEvent>,
    @InjectRepository(IpWhitelist)
    private readonly ipWhitelistRepo: Repository<IpWhitelist>,
    @InjectRepository(IpBlacklist)
    private readonly ipBlacklistRepo: Repository<IpBlacklist>,
    @InjectRepository(SecurityAlert)
    private readonly securityAlertRepo: Repository<SecurityAlert>,
    @InjectRepository(ApprovalWorkflow)
    private readonly approvalWorkflowRepo: Repository<ApprovalWorkflow>,
    @InjectRepository(UserLoginHistory)
    private readonly loginHistoryRepo: Repository<UserLoginHistory>,
    @InjectRepository(AdminAuditLog)
    private readonly adminAuditRepo: Repository<AdminAuditLog>,
  ) {}

  // ═══════════════════════════════════════════════════════════
  // Security Events
  // ═══════════════════════════════════════════════════════════

  /**
   * Create a security event
   * Auto-triggers alerts for high/critical severity
   */
  async createEvent(
    dto: CreateSecurityEventDto,
    creatorId?: number,
  ): Promise<SecurityEvent> {
    try {
      const event = this.securityEventRepo.create({
        eventType: dto.eventType,
        severity: dto.severity,
        userId: dto.userId,
        ipAddress: dto.ipAddress,
        userAgent: dto.userAgent,
        details: dto.details || {},
        actionTaken: dto.actionTaken,
      });

      const saved = await this.securityEventRepo.save(event);
      await this.createAlertForEventIfNeeded(saved);

      // Auto-block for critical threats
      if (dto.severity === 'critical' && dto.ipAddress) {
        await this.blockIP(
          {
            ipAddress: dto.ipAddress,
            reason: `Auto-blocked: ${dto.eventType}`,
            threatType: dto.eventType,
          },
          creatorId,
        );
      }

      this.logger.log(
        `Security event created: ${dto.eventType} (${dto.severity})`,
      );
      return saved;
    } catch (error) {
      this.logger.error(`Failed to create security event: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get security events with filters
   */
  async getEvents(
    filters: GetSecurityEventsDto,
    requesterId: number,
  ): Promise<{ events: SecurityEvent[]; total: number }> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 50, 100);

    const queryBuilder = this.securityEventRepo
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.user', 'user')
      .orderBy('event.createdAt', 'DESC');

    if (filters.eventType) {
      queryBuilder.andWhere('event.eventType = :eventType', {
        eventType: filters.eventType,
      });
    }

    if (filters.severity) {
      queryBuilder.andWhere('event.severity = :severity', {
        severity: filters.severity,
      });
    }

    if (filters.userId) {
      queryBuilder.andWhere('event.userId = :userId', {
        userId: filters.userId,
      });
    }

    if (filters.ipAddress) {
      queryBuilder.andWhere('event.ipAddress = :ipAddress', {
        ipAddress: filters.ipAddress,
      });
    }

    if (filters.resolved !== undefined) {
      queryBuilder.andWhere('event.resolved = :resolved', {
        resolved: filters.resolved,
      });
    }

    const [events, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { events, total };
  }

  /**
   * Resolve a security event
   */
  async resolveEvent(
    dto: ResolveSecurityEventDto,
    resolverId: number,
  ): Promise<SecurityEvent> {
    const event = await this.securityEventRepo.findOne({
      where: { id: dto.eventId },
    });

    if (!event) {
      throw new Error('Security event not found');
    }

    event.resolved = true;
    event.resolvedAt = new Date();
    event.resolvedBy = resolverId;

    return await this.securityEventRepo.save(event);
  }

  // ═══════════════════════════════════════════════════════════
  // IP Management
  // ═══════════════════════════════════════════════════════════

  /**
   * Block an IP address
   */
  async blockIP(dto: BlockIpDto, adminId: number): Promise<IpBlacklist> {
    const existing = await this.ipBlacklistRepo.findOne({
      where: { ipAddress: dto.ipAddress },
    });

    if (existing) {
      // Update existing
      existing.isActive = true;
      existing.reason = dto.reason;
      existing.threatType = dto.threatType;
      if (dto.expiresAt) {
        existing.expiresAt = dto.expiresAt;
      }
      return await this.ipBlacklistRepo.save(existing);
    }

    const block = this.ipBlacklistRepo.create({
      ipAddress: dto.ipAddress,
      reason: dto.reason,
      threatType: dto.threatType,
      expiresAt: dto.expiresAt,
      createdBy: adminId,
    });

    return await this.ipBlacklistRepo.save(block);
  }

  /**
   * Unblock an IP address
   */
  async unblockIP(dto: UnblockIpDto): Promise<void> {
    const result = await this.ipBlacklistRepo.update(
      { ipAddress: dto.ipAddress },
      { isActive: false },
    );

    if (result.affected === 0) {
      throw new Error('IP not found in blacklist');
    }
  }

  /**
   * Get all blocked IPs
   */
  async getBlockedIPs(): Promise<IpBlacklist[]> {
    return await this.ipBlacklistRepo.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Check if IP is blocked
   */
  async isIPBlocked(ipAddress: string): Promise<boolean> {
    // Check exact match
    const exactMatch = await this.ipBlacklistRepo.findOne({
      where: { ipAddress, isActive: true },
    });

    if (exactMatch) {
      // Check if expired
      if (exactMatch.expiresAt && exactMatch.expiresAt < new Date()) {
        return false;
      }
      return true;
    }

    // Check CIDR ranges (simplified - in production use ip-range-check library)
    const cidrMatches = await this.ipBlacklistRepo
      .createQueryBuilder('ip')
      .where('ip.isActive = :active', { active: true })
      .andWhere('(ip.expiresAt IS NULL OR ip.expiresAt > :now)', {
        now: new Date(),
      })
      .getMany();

    for (const block of cidrMatches) {
      if (this.isIPInCIDR(ipAddress, block.cidr || block.ipAddress)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Whitelist an IP address
   */
  async whitelistIP(
    dto: WhitelistIpDto,
    adminId: number,
  ): Promise<IpWhitelist> {
    const existing = await this.ipWhitelistRepo.findOne({
      where: { ipAddress: dto.ipAddress },
    });

    if (existing) {
      existing.isActive = true;
      existing.description = dto.description;
      return await this.ipWhitelistRepo.save(existing);
    }

    const whitelist = this.ipWhitelistRepo.create({
      ipAddress: dto.ipAddress,
      cidr: dto.cidr,
      description: dto.description,
      createdBy: adminId,
    });

    return await this.ipWhitelistRepo.save(whitelist);
  }

  /**
   * Remove IP from whitelist
   */
  async removeFromWhitelist(dto: RemoveWhitelistIpDto): Promise<void> {
    const result = await this.ipWhitelistRepo.update(
      { ipAddress: dto.ipAddress },
      { isActive: false },
    );

    if (result.affected === 0) {
      throw new Error('IP not found in whitelist');
    }
  }

  /**
   * Get all whitelisted IPs
   */
  async getWhitelistedIPs(): Promise<IpWhitelist[]> {
    return await this.ipWhitelistRepo.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Check if IP is whitelisted
   */
  async isIPWhitelisted(ipAddress: string): Promise<boolean> {
    const exactMatch = await this.ipWhitelistRepo.findOne({
      where: { ipAddress, isActive: true },
    });

    if (exactMatch) {
      return true;
    }

    // Check CIDR ranges
    const cidrMatches = await this.ipWhitelistRepo.find({
      where: { isActive: true },
    });

    for (const whitelist of cidrMatches) {
      if (whitelist.cidr && this.isIPInCIDR(ipAddress, whitelist.cidr)) {
        return true;
      }
    }

    return false;
  }

  // ═══════════════════════════════════════════════════════════
  // Approval Workflows (4-eye principle)
  // ═══════════════════════════════════════════════════════════

  /**
   * Create approval request
   */
  async createApprovalRequest(
    dto: CreateApprovalRequestDto,
    requesterId: number,
  ): Promise<ApprovalWorkflow> {
    const approval = this.approvalWorkflowRepo.create({
      workflowType: dto.workflowType,
      targetId: dto.targetId,
      targetType: dto.targetType,
      requesterId,
      requestData: dto.requestData || {},
      reason: dto.reason,
    });

    return await this.approvalWorkflowRepo.save(approval);
  }

  /**
   * Get pending approvals
   */
  async getPendingApprovals(limit: number = 20): Promise<ApprovalWorkflow[]> {
    return await this.approvalWorkflowRepo.find({
      where: { status: 'pending' },
      relations: ['requester'],
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  /**
   * Respond to approval request
   */
  async respondToApproval(
    approvalId: number,
    dto: RespondApprovalDto,
    approverId: number,
  ): Promise<ApprovalWorkflow> {
    const approval = await this.approvalWorkflowRepo.findOne({
      where: { id: approvalId },
    });

    if (!approval) {
      throw new Error('Approval request not found');
    }

    if (approval.status !== 'pending') {
      throw new Error('Approval request already processed');
    }

    if (approval.requesterId === approverId) {
      throw new Error('Cannot approve your own request');
    }

    approval.status = dto.status;
    approval.approverId = approverId;
    approval.approvedAt = new Date();
    approval.responseNote = dto.responseNote;

    return await this.approvalWorkflowRepo.save(approval);
  }

  /**
   * Get my approval requests
   */
  async getMyApprovals(
    userId: number,
    filters: GetApprovalsDto,
  ): Promise<ApprovalWorkflow[]> {
    const queryBuilder = this.approvalWorkflowRepo
      .createQueryBuilder('approval')
      .leftJoinAndSelect('approval.requester', 'requester')
      .leftJoinAndSelect('approval.approver', 'approver')
      .where('approval.requesterId = :userId', { userId })
      .orderBy('approval.createdAt', 'DESC');

    if (filters.status) {
      queryBuilder.andWhere('approval.status = :status', {
        status: filters.status,
      });
    }

    return await queryBuilder
      .skip(((filters.page || 1) - 1) * (filters.limit || 20))
      .take(filters.limit || 20)
      .getMany();
  }

  // ═══════════════════════════════════════════════════════════
  // Security Metrics & Dashboard
  // ═══════════════════════════════════════════════════════════

  /**
   * Get security metrics for dashboard
   */
  async getMetrics(): Promise<SecurityMetricsDto> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday24h = new Date();
    yesterday24h.setHours(yesterday24h.getHours() - 24);

    const [
      todayEvents,
      activeCritical,
      blockedIPs,
      whitelistedIPs,
      pendingApprovals,
      unreadAlerts,
      failedLogins24h,
      mfaEnabledUsers,
      lastSecurityEvent,
      lastAlert,
      adminAuditLogs24h,
    ] = await Promise.all([
      this.securityEventRepo.count({ where: { createdAt: MoreThan(today) } }),
      this.securityEventRepo.count({
        where: { severity: 'critical', resolved: false },
      }),
      this.ipBlacklistRepo.count({ where: { isActive: true } }),
      this.ipWhitelistRepo.count({ where: { isActive: true } }),
      this.approvalWorkflowRepo.count({ where: { status: 'pending' } }),
      this.securityAlertRepo.count({ where: { isResolved: false } }),
      this.loginHistoryRepo.count({
        where: {
          status: 'failed',
          createdAt: MoreThan(yesterday24h),
        },
      }),
      this.getMfaEnabledUsersCount(),
      this.securityEventRepo.find({ order: { createdAt: 'DESC' }, take: 1 }),
      this.securityAlertRepo.find({ order: { createdAt: 'DESC' }, take: 1 }),
      this.adminAuditRepo.count({ where: { createdAt: MoreThan(yesterday24h) } }),
    ]);

    return {
      todayEvents,
      activeThreats: activeCritical,
      blockedIPs,
      whitelistedIPs,
      pendingApprovals,
      unreadAlerts,
      failedLogins24h,
      mfaEnabledAdmins: mfaEnabledUsers,
      lastSecurityEventAt: lastSecurityEvent[0]?.createdAt,
      lastAlertAt: lastAlert[0]?.createdAt,
      adminAuditLogs24h,
    };
  }

  /**
   * Get recent threat feed
   */
  async getThreatFeed(limit: number = 50): Promise<ThreatFeedDto[]> {
    const events = await this.securityEventRepo
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.user', 'user')
      .where('event.severity IN (:...severities)', {
        severities: ['high', 'critical'],
      })
      .orderBy('event.createdAt', 'DESC')
      .limit(limit)
      .getMany();

    return events.map((event) => ({
      id: event.id,
      eventType: event.eventType,
      severity: event.severity,
      ipAddress: event.ipAddress,
      actionTaken: event.actionTaken,
      createdAt: event.createdAt,
      userEmail: event.user?.email,
      userName: event.user?.fullName,
    }));
  }

  // ═══════════════════════════════════════════════════════════
  // Security Alerts
  // ═══════════════════════════════════════════════════════════

  /**
   * Get security alerts with filters
   */
  async getAlerts(
    filters: any,
  ): Promise<{ alerts: SecurityAlert[]; total: number }> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 50, 100);

    const queryBuilder = this.securityAlertRepo
      .createQueryBuilder('alert')
      .orderBy('alert.createdAt', 'DESC');

    if (filters.unread !== undefined) {
      queryBuilder.andWhere('alert.isRead = :isRead', {
        isRead: !filters.unread,
      });
    }

    if (filters.severity) {
      queryBuilder.andWhere('alert.severity = :severity', {
        severity: filters.severity,
      });
    }

    if (filters.resolved !== undefined) {
      queryBuilder.andWhere('alert.isResolved = :isResolved', {
        isResolved: filters.resolved,
      });
    }

    const [alerts, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { alerts, total };
  }

  /**
   * Mark alert as read
   */
  async markAlertRead(alertId: number): Promise<void> {
    await this.securityAlertRepo.update(alertId, { isRead: true });
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: number, resolverId: number): Promise<void> {
    await this.securityAlertRepo.update(alertId, {
      isResolved: true,
      isRead: true,
      resolvedBy: resolverId,
      resolvedAt: new Date(),
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Private Helpers
  // ═══════════════════════════════════════════════════════════

  private async createAlertForEventIfNeeded(event: SecurityEvent): Promise<void> {
    const alertDecision = this.getAlertDecision(event);
    if (!alertDecision) return;

    const existing = await this.securityAlertRepo
      .createQueryBuilder('alert')
      .where('alert.isResolved = :isResolved', { isResolved: false })
      .andWhere("alert.metadata ->> 'dedupeKey' = :dedupeKey", {
        dedupeKey: alertDecision.dedupeKey,
      })
      .getOne();

    if (existing) return;

    const alert = this.securityAlertRepo.create({
      alertType: event.eventType,
      severity: alertDecision.severity,
      title: alertDecision.title,
      description: alertDecision.description,
      metadata: {
        dedupeKey: alertDecision.dedupeKey,
        eventId: event.id,
        eventType: event.eventType,
        userId: event.userId || null,
        ipAddress: event.ipAddress || null,
        source: 'security_events',
      },
    });

    await this.securityAlertRepo.save(alert);
  }

  private getAlertDecision(event: SecurityEvent): {
    severity: SecuritySeverity;
    title: string;
    description: string;
    dedupeKey: string;
  } | null {
    if (event.severity === 'low' || event.severity === 'medium') return null;

    const windowKey = this.getAlertWindowKey(event.createdAt || new Date());
    const subject = event.ipAddress || event.userId?.toString() || 'global';
    const title = this.getAlertTitle(event.eventType, event.severity);

    return {
      severity: event.severity,
      title,
      description: `${event.eventType} detected${event.ipAddress ? ` from ${event.ipAddress}` : ''}`,
      dedupeKey: `${event.eventType}:${subject}:${windowKey}`,
    };
  }

  private getAlertTitle(eventType: string, severity: SecuritySeverity): string {
    const readableType = eventType.replace(/_/g, ' ');
    return `${severity.toUpperCase()} security event: ${readableType}`;
  }

  private getAlertWindowKey(date: Date): string {
    return date.toISOString().slice(0, 13);
  }

  /**
   * Check if IP is in CIDR range (simplified)
   * TODO: Use proper CIDR library for production
   */
  private isIPInCIDR(ip: string, cidr: string): boolean {
    const [range, bits] = cidr.split('/');
    const mask = parseInt(bits, 10) || 32;

    // Simple exact match for now
    // In production, use 'ip-range-check' or similar
    return ip === range;
  }

  /**
   * Get count of users with MFA enabled
   */
  private async getMfaEnabledUsersCount(): Promise<number> {
    // This will be implemented when MFA module is ready
    // For now, return 0
    return 0;
  }
}
