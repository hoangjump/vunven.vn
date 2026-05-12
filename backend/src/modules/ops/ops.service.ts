import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AdminAuditLog } from '@modules/admin/entities/admin-audit-log.entity';
import { AdminAuditService } from '@modules/admin/admin-audit.service';
import { SessionService } from '@modules/auth/session.service';
import { UserLoginHistory } from '@modules/auth/entities/user-login-history.entity';
import { UserSession } from '@modules/auth/entities/user-session.entity';
import { CashbackTransaction } from '@modules/cashback/entities/cashback-transaction.entity';
import { ModerationReport, ModerationReportStatus, UserBlock } from '@modules/moderation/entities';
import { NotificationPreference } from '@modules/notifications/entities/notification-preference.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { OrderClaim, OrderClaimStatus } from '@modules/order-claims/entities';
import { SecurityAlert } from '@modules/security/entities/security-alert.entity';
import { SecurityEvent } from '@modules/security/entities/security-event.entity';
import { SupportTicket } from '@modules/support-tickets/entities/support-ticket.entity';
import { ClickTracking } from '@modules/tracking/entities/click-tracking.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { StaffPermission } from '@modules/users/entities/staff-permission.entity';
import { User } from '@modules/users/entities/user.entity';
import { WithdrawalRequest } from '@modules/withdrawal/entities/withdrawal-request.entity';
import { TransactionStatus, WithdrawalStatus } from '@common/interfaces';
import { DataSource, In, MoreThan, Not, Repository } from 'typeorm';
import { OPS_DATA_INVENTORY } from './ops-data-inventory';

type ViewerRole = 'super_admin' | 'admin' | 'support' | 'staff' | 'moderator' | string;

@Injectable()
export class OpsService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(UserDevice) private readonly devices: Repository<UserDevice>,
    @InjectRepository(UserSession) private readonly sessions: Repository<UserSession>,
    @InjectRepository(UserLoginHistory) private readonly loginHistory: Repository<UserLoginHistory>,
    @InjectRepository(ModerationReport) private readonly reports: Repository<ModerationReport>,
    @InjectRepository(UserBlock) private readonly blocks: Repository<UserBlock>,
    @InjectRepository(SupportTicket) private readonly tickets: Repository<SupportTicket>,
    @InjectRepository(CashbackTransaction) private readonly transactions: Repository<CashbackTransaction>,
    @InjectRepository(WithdrawalRequest) private readonly withdrawals: Repository<WithdrawalRequest>,
    @InjectRepository(ClickTracking) private readonly clicks: Repository<ClickTracking>,
    @InjectRepository(OrderClaim) private readonly orderClaims: Repository<OrderClaim>,
    @InjectRepository(UserNotification) private readonly notifications: Repository<UserNotification>,
    @InjectRepository(NotificationPreference) private readonly notificationPreferences: Repository<NotificationPreference>,
    @InjectRepository(SecurityEvent) private readonly securityEvents: Repository<SecurityEvent>,
    @InjectRepository(SecurityAlert) private readonly securityAlerts: Repository<SecurityAlert>,
    @InjectRepository(AdminAuditLog) private readonly auditLogs: Repository<AdminAuditLog>,
    @InjectRepository(StaffPermission) private readonly staffPermissions: Repository<StaffPermission>,
    private readonly dataSource: DataSource,
    private readonly sessionService: SessionService,
    private readonly auditService: AdminAuditService,
  ) {}

  async assertPermission(
    user: { userId?: number; sub?: number; role?: string },
    modules: string[],
  ): Promise<void> {
    if (user?.role === 'super_admin') return;
    const userId = user?.userId || user?.sub;
    if (!userId) throw new ForbiddenException('Missing staff identity');
    const permission = await this.staffPermissions.findOne({
      where: modules.map((module) => ({
        userId,
        module,
        canRead: true,
      })),
    });
    if (!permission) {
      throw new ForbiddenException('Missing staff permission');
    }
  }

  getDataInventory() {
    return {
      generatedAt: new Date().toISOString(),
      maskingPolicy: {
        rawSecrets: 'never_returned',
        passwords: 'hash_only_in_db_never_returned',
        apiTokens: 'hidden',
        refreshTokens: 'jti_only',
        pushTokens: 'hidden',
        bankAccounts: 'masked_for_non_super_admin',
      },
      stages: OPS_DATA_INVENTORY,
    };
  }

  async getOverview() {
    const [row] = await this.dataSource.query(`
      SELECT
        (SELECT COUNT(*)::int FROM moderation_reports WHERE status = 'pending') AS "pendingReports",
        (SELECT COUNT(*)::int FROM support_tickets WHERE status IN ('open', 'in_progress', 'pending')) AS "openTickets",
        (SELECT COUNT(*)::int FROM user_login_history WHERE status IN ('failed', 'locked', 'blocked') AND created_at > NOW() - INTERVAL '24 hours') AS "suspiciousLogins",
        (SELECT COUNT(*)::int FROM security_events WHERE resolved = false) AS "unresolvedSecurityEvents",
        (SELECT COUNT(*)::int FROM security_alerts WHERE is_resolved = false) AS "unreadSecurityAlerts",
        (SELECT COUNT(*)::int FROM withdrawal_requests WHERE status IN ('pending', 'processing')) AS "pendingWithdrawals",
        (SELECT COUNT(*)::int FROM cashback_transactions WHERE status IN ('pending', 'confirmed')) AS "pendingTransactions",
        (SELECT COUNT(*)::int FROM order_claims WHERE status = 'pending') AS "pendingClaims",
        (SELECT COUNT(*)::int FROM users WHERE account_status = 'deletion_scheduled') AS "pendingDeletions",
        (SELECT COUNT(*)::int FROM user_devices WHERE last_active_at > NOW() - INTERVAL '30 days') AS "activeDevices",
        (SELECT COUNT(*)::int FROM user_sessions WHERE is_revoked = false) AS "activeSessions",
        (SELECT COUNT(*)::int FROM users) AS "totalUsers"
    `);

    return {
      generatedAt: new Date().toISOString(),
      queues: {
        pendingReports: Number(row?.pendingReports || 0),
        openTickets: Number(row?.openTickets || 0),
        pendingWithdrawals: Number(row?.pendingWithdrawals || 0),
        pendingTransactions: Number(row?.pendingTransactions || 0),
        pendingClaims: Number(row?.pendingClaims || 0),
        pendingDeletions: Number(row?.pendingDeletions || 0),
      },
      security: {
        suspiciousLogins24h: Number(row?.suspiciousLogins || 0),
        unresolvedSecurityEvents: Number(row?.unresolvedSecurityEvents || 0),
        unreadSecurityAlerts: Number(row?.unreadSecurityAlerts || 0),
      },
      users: {
        totalUsers: Number(row?.totalUsers || 0),
        activeDevices30d: Number(row?.activeDevices || 0),
        activeSessions: Number(row?.activeSessions || 0),
      },
    };
  }

  async getSecurityQueue(limit = 20) {
    const [events, alerts] = await Promise.all([
      this.securityEvents.find({
        where: { resolved: false },
        order: { createdAt: 'DESC' },
        take: limit,
      }),
      this.securityAlerts.find({
        where: { isResolved: false },
        order: { createdAt: 'DESC' },
        take: limit,
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      events,
      alerts,
    };
  }

  async getUserSummary(userId: number, viewerRole: ViewerRole) {
    const user = await this.users.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('User not found');

    const [
      devices,
      sessions,
      loginHistory,
      tickets,
      reportsMade,
      blocksMade,
      blocksReceived,
      transactions,
      withdrawals,
      clicks,
      orderClaims,
      notifications,
      preferences,
      securityEvents,
    ] = await Promise.all([
      this.devices.find({ where: { userId }, order: { lastActiveAt: 'DESC' }, take: 20 }),
      this.sessions.find({ where: { userId }, order: { lastActiveAt: 'DESC' }, take: 20 }),
      this.loginHistory.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 20 }),
      this.tickets.find({ where: { userId }, order: { updatedAt: 'DESC' }, take: 10 }),
      this.reports.find({ where: { reporterUserId: userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.blocks.find({ where: { blockerUserId: userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.blocks.find({ where: { blockedUserId: userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.transactions.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.withdrawals.find({ where: { userId }, order: { requestedAt: 'DESC' }, take: 10 }),
      this.clicks.find({ where: { userId }, order: { clickedAt: 'DESC' }, take: 10 }),
      this.orderClaims.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.notifications.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 10 }),
      this.notificationPreferences.find({ where: { userId }, order: { notificationType: 'ASC' } }),
      this.securityEvents.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 10 }),
    ]);

    const failedLogins24h = await this.loginHistory.count({
      where: {
        email: user.email,
        status: In(['failed', 'locked', 'blocked']),
        createdAt: MoreThan(new Date(Date.now() - 24 * 60 * 60 * 1000)),
      },
    });

    return {
      user: this.serializeUser(user, viewerRole),
      risk: {
        failedLogins24h,
        reportsMade: reportsMade.length,
        blocksMade: blocksMade.length,
        blocksReceived: blocksReceived.length,
        unresolvedSecurityEvents: securityEvents.filter((event) => !event.resolved).length,
        deletionScheduled: user.accountStatus === 'deletion_scheduled',
      },
      devices: devices.map((device) => this.serializeDevice(device)),
      sessions: sessions.map((session) => this.serializeSession(session)),
      loginHistory: loginHistory.map((entry) => this.serializeLogin(entry)),
      support: tickets,
      moderation: { reportsMade, blocksMade, blocksReceived },
      cashback: {
        transactions,
        withdrawals: withdrawals.map((withdrawal) => this.serializeWithdrawal(withdrawal, viewerRole)),
        clicks,
        orderClaims,
      },
      notifications: { recent: notifications, preferences },
      securityEvents,
    };
  }

  async revokeUserSessions(
    userId: number,
    adminUser: { userId?: number; sub?: number },
    reason: string | undefined,
    requestInfo?: { ipAddress?: string; userAgent?: string },
  ) {
    const user = await this.users.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('User not found');

    const activeBefore = await this.sessions.count({
      where: { userId, isRevoked: false },
    });
    await this.sessionService.revokeAllSessionsForUser(userId);
    await this.auditService.log({
      adminUserId: adminUser.userId || adminUser.sub || 0,
      action: 'ops_revoke_user_sessions',
      targetType: 'user',
      targetId: userId.toString(),
      details: { reason: reason || null, activeBefore },
      ipAddress: requestInfo?.ipAddress,
      userAgent: requestInfo?.userAgent,
    });

    return { revokedSessions: activeBefore };
  }

  async getUserTimeline(userId: number) {
    const user = await this.users.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('User not found');

    const [logins, devices, tickets, reports, transactions, withdrawals, claims, securityEvents, auditLogs] =
      await Promise.all([
        this.loginHistory.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 25 }),
        this.devices.find({ where: { userId }, order: { updatedAt: 'DESC' }, take: 20 }),
        this.tickets.find({ where: { userId }, order: { updatedAt: 'DESC' }, take: 20 }),
        this.reports.find({ where: { reporterUserId: userId }, order: { updatedAt: 'DESC' }, take: 20 }),
        this.transactions.find({ where: { userId }, order: { updatedAt: 'DESC' }, take: 20 }),
        this.withdrawals.find({ where: { userId }, order: { requestedAt: 'DESC' }, take: 20 }),
        this.orderClaims.find({ where: { userId }, order: { updatedAt: 'DESC' }, take: 20 }),
        this.securityEvents.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 20 }),
        this.auditLogs.find({ where: { targetType: 'user', targetId: userId.toString() }, order: { createdAt: 'DESC' }, take: 20 }),
      ]);

    const events = [
      { type: 'user.created', at: user.createdAt, title: 'User registered', data: { email: user.email } },
      user.deletionRequestedAt
        ? { type: 'user.deletion_requested', at: user.deletionRequestedAt, title: 'Account deletion requested', data: { scheduledDeletionAt: user.scheduledDeletionAt } }
        : null,
      ...logins.map((entry) => ({ type: `login.${entry.status}`, at: entry.createdAt, title: `Login ${entry.status}`, data: this.serializeLogin(entry) })),
      ...devices.map((device) => ({ type: 'device.updated', at: device.updatedAt, title: 'Device updated', data: this.serializeDevice(device) })),
      ...tickets.map((ticket) => ({ type: `support.${ticket.status}`, at: ticket.updatedAt, title: ticket.subject, data: ticket })),
      ...reports.map((report) => ({ type: `moderation.${report.status}`, at: report.updatedAt, title: `Report ${report.targetType}`, data: report })),
      ...transactions.map((tx) => ({ type: `cashback.${tx.status}`, at: tx.updatedAt, title: tx.orderId, data: tx })),
      ...withdrawals.map((withdrawal) => ({ type: `withdrawal.${withdrawal.status}`, at: withdrawal.requestedAt, title: `Withdrawal ${withdrawal.withdrawalId}`, data: { ...withdrawal, accountDetails: '[masked]' } })),
      ...claims.map((claim) => ({ type: `claim.${claim.status}`, at: claim.updatedAt, title: claim.orderSn, data: claim })),
      ...securityEvents.map((event) => ({ type: `security.${event.eventType}`, at: event.createdAt, title: event.eventType, data: event })),
      ...auditLogs.map((log) => ({ type: `admin.${log.action}`, at: log.createdAt, title: log.action, data: log })),
    ].filter(Boolean);

    return events.sort((a, b) => new Date((b as any).at).getTime() - new Date((a as any).at).getTime()).slice(0, 100);
  }

  async getRiskUsers(limit = 50) {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const failedRows = await this.loginHistory
      .createQueryBuilder('h')
      .select('h.email', 'email')
      .addSelect('MAX(h.user_id)', 'userId')
      .addSelect('COUNT(*)', 'failedCount')
      .addSelect('COUNT(DISTINCT h.ip_address)', 'ipCount')
      .addSelect('MAX(h.created_at)', 'lastRiskAt')
      .where('h.status IN (:...statuses)', { statuses: ['failed', 'locked', 'blocked'] })
      .andWhere('h.created_at > :since', { since: dayAgo })
      .groupBy('h.email')
      .orderBy('COUNT(*)', 'DESC')
      .limit(limit)
      .getRawMany<{ email: string; userId: string | null; failedCount: string; ipCount: string; lastRiskAt: Date }>();

    const failedUserIds = failedRows.map((row) => Number(row.userId)).filter(Boolean);
    const eventRows = await this.securityEvents
      .createQueryBuilder('event')
      .select('event.user_id', 'userId')
      .addSelect('COUNT(*)', 'unresolvedCount')
      .addSelect('MAX(event.created_at)', 'lastRiskAt')
      .where('event.resolved = false')
      .andWhere('event.user_id IS NOT NULL')
      .andWhere('event.created_at > :since', { since: weekAgo })
      .groupBy('event.user_id')
      .orderBy('COUNT(*)', 'DESC')
      .limit(limit)
      .getRawMany<{ userId: string; unresolvedCount: string; lastRiskAt: Date }>();
    const eventUserIds = eventRows.map((row) => Number(row.userId)).filter(Boolean);

    const deletionUsers = await this.users.find({
      where: { accountStatus: 'deletion_scheduled' },
      select: ['userId', 'email', 'fullName', 'role', 'accountStatus', 'createdAt'],
      take: limit,
      order: { scheduledDeletionAt: 'ASC' },
    });

    const riskUserIds = Array.from(
      new Set([
        ...failedUserIds,
        ...eventUserIds,
        ...deletionUsers.map((user) => user.userId),
      ]),
    ).slice(0, limit * 2);
    const users = riskUserIds.length
      ? await this.users.find({
          where: { userId: In(riskUserIds) },
          select: ['userId', 'email', 'fullName', 'role', 'accountStatus', 'createdAt'],
        })
      : [];
    const usersById = new Map(users.map((user) => [user.userId, user]));
    for (const user of deletionUsers) usersById.set(user.userId, user);

    const failedByUserId = new Map(
      failedRows
        .filter((row) => row.userId)
        .map((row) => [Number(row.userId), row]),
    );
    const unresolvedEventsByUserId = new Map(
      eventRows.map((row) => [Number(row.userId), row]),
    );
    const sessionCounts = riskUserIds.length
      ? await this.sessions
          .createQueryBuilder('session')
          .select('session.user_id', 'userId')
          .addSelect('COUNT(*)', 'count')
          .where('session.user_id IN (:...userIds)', { userIds: riskUserIds })
          .andWhere('session.is_revoked = false')
          .groupBy('session.user_id')
          .getRawMany<{ userId: string; count: string }>()
      : [];
    const deviceCounts = riskUserIds.length
      ? await this.devices
          .createQueryBuilder('device')
          .select('device.user_id', 'userId')
          .addSelect('COUNT(*)', 'count')
          .where('device.user_id IN (:...userIds)', { userIds: riskUserIds })
          .andWhere('device.last_active_at > :since', { since: weekAgo })
          .groupBy('device.user_id')
          .getRawMany<{ userId: string; count: string }>()
      : [];
    const sessionCountByUserId = new Map(sessionCounts.map((row) => [Number(row.userId), Number(row.count)]));
    const deviceCountByUserId = new Map(deviceCounts.map((row) => [Number(row.userId), Number(row.count)]));

    const emailOnlyRisks = failedRows
      .filter((row) => !row.userId)
      .map((row) => ({
        user: { email: row.email },
        failedLoginCount24h: Number(row.failedCount),
        distinctIpCount24h: Number(row.ipCount),
        unresolvedSecurityEvents: 0,
        activeSessions: 0,
        activeDevices7d: 0,
        deletionScheduled: false,
        riskScore: Math.min(100, Number(row.failedCount) * 10 + Number(row.ipCount) * 5),
        lastRiskAt: row.lastRiskAt,
        reasons: ['failed_login_burst'],
      }));

    const userRisks = riskUserIds.map((userId) => {
      const user = usersById.get(userId) || { userId, accountStatus: null };
      const failed = failedByUserId.get(userId);
      const unresolved = unresolvedEventsByUserId.get(userId);
      const failedLoginCount24h = Number(failed?.failedCount || 0);
      const distinctIpCount24h = Number(failed?.ipCount || 0);
      const unresolvedSecurityEvents = Number(unresolved?.unresolvedCount || 0);
      const activeSessions = sessionCountByUserId.get(userId) || 0;
      const activeDevices7d = deviceCountByUserId.get(userId) || 0;
      const deletionScheduled = user.accountStatus === 'deletion_scheduled';
      const reasons = [
        failedLoginCount24h > 0 ? 'failed_login_burst' : null,
        unresolvedSecurityEvents > 0 ? 'unresolved_security_events' : null,
        distinctIpCount24h >= 3 ? 'multi_ip_failures' : null,
        deletionScheduled ? 'deletion_scheduled' : null,
      ].filter(Boolean);
      const riskScore = Math.min(
        100,
        failedLoginCount24h * 10 +
          distinctIpCount24h * 5 +
          unresolvedSecurityEvents * 20 +
          (deletionScheduled ? 15 : 0),
      );
      const lastRiskAt = [failed?.lastRiskAt, unresolved?.lastRiskAt]
        .filter(Boolean)
        .sort((a, b) => new Date(b as Date).getTime() - new Date(a as Date).getTime())[0] || null;

      return {
        user,
        failedLoginCount24h,
        distinctIpCount24h,
        unresolvedSecurityEvents,
        activeSessions,
        activeDevices7d,
        deletionScheduled,
        riskScore,
        lastRiskAt,
        reasons,
      };
    });

    return {
      generatedAt: new Date().toISOString(),
      users: [...userRisks, ...emailOnlyRisks]
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, limit),
    };
  }

  private serializeUser(user: User, viewerRole: ViewerRole) {
    const canViewSensitive = viewerRole === 'super_admin';
    return {
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      balance: user.balance,
      coinBalance: user.coinBalance,
      isVerified: user.isVerified,
      referralCode: user.referralCode,
      rankCode: user.rankCode,
      accountStatus: user.accountStatus,
      deletionRequestedAt: user.deletionRequestedAt,
      scheduledDeletionAt: user.scheduledDeletionAt,
      bankName: canViewSensitive ? user.bankName : this.maskText(user.bankName),
      bankAccountName: canViewSensitive ? user.bankAccountName : this.maskText(user.bankAccountName),
      bankAccountNumber: canViewSensitive ? user.bankAccountNumber : this.maskBank(user.bankAccountNumber),
      hasGoogleId: !!user.googleId,
      hasFacebookId: !!user.facebookId,
      hasApiToken: !!user.apiToken,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private serializeDevice(device: UserDevice) {
    return {
      id: device.id,
      userId: device.userId,
      deviceId: this.maskText(device.deviceId),
      deviceName: device.deviceName,
      deviceType: device.deviceType,
      platform: device.platform,
      browser: device.browser,
      os: device.os,
      appVersion: device.appVersion,
      hasPushToken: !!device.pushToken,
      pushProvider: device.pushProvider,
      isTrusted: device.isTrusted,
      trustedAt: device.trustedAt,
      lastIp: device.lastIp,
      lastActiveAt: device.lastActiveAt,
      createdAt: device.createdAt,
      updatedAt: device.updatedAt,
    };
  }

  private serializeSession(session: UserSession) {
    return {
      id: session.id,
      userId: session.userId,
      deviceType: session.deviceType,
      browser: session.browser,
      os: session.os,
      ipAddress: session.ipAddress,
      loginMethod: session.loginMethod,
      lastActiveAt: session.lastActiveAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      isRevoked: session.isRevoked,
      revokedAt: session.revokedAt,
    };
  }

  private serializeLogin(entry: UserLoginHistory) {
    return {
      id: entry.id,
      userId: entry.userId,
      email: entry.email,
      ipAddress: entry.ipAddress,
      deviceType: entry.deviceType,
      browser: entry.browser,
      os: entry.os,
      country: entry.country,
      city: entry.city,
      loginMethod: entry.loginMethod,
      status: entry.status,
      failureReason: entry.failureReason,
      createdAt: entry.createdAt,
    };
  }

  private serializeWithdrawal(withdrawal: WithdrawalRequest, viewerRole: ViewerRole) {
    const canViewSensitive = viewerRole === 'super_admin';
    const details = withdrawal.accountDetails || {};
    return {
      ...withdrawal,
      accountDetails: canViewSensitive
        ? details
        : {
            bankName: this.maskText(details.bankName),
            bankAccount: this.maskBank(details.bankAccount),
            accountHolder: this.maskText(details.accountHolder),
            paypalEmail: this.maskEmail(details.paypalEmail),
            ewalletType: this.maskText(details.ewalletType),
            ewalletNumber: this.maskBank(details.ewalletNumber),
          },
    };
  }

  private maskBank(value?: string | null) {
    if (!value) return null;
    if (value.length <= 4) return '****';
    return `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
  }

  private maskEmail(value?: string | null) {
    if (!value) return null;
    const [name, domain] = value.split('@');
    if (!domain) return this.maskText(value);
    return `${name.slice(0, 2)}***@${domain}`;
  }

  private maskText(value?: string | null) {
    if (!value) return null;
    if (value.length <= 4) return '****';
    return `${value.slice(0, 2)}***${value.slice(-2)}`;
  }
}
