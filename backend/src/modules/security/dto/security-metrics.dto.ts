import { Expose } from 'class-transformer';

export class SecurityMetricsDto {
  @Expose()
  todayEvents: number;

  @Expose()
  activeThreats: number; // Renamed from activeCritical

  @Expose()
  blockedIPs: number;

  @Expose()
  whitelistedIPs: number;

  @Expose()
  pendingApprovals: number;

  @Expose()
  unreadAlerts: number;

  @Expose()
  failedLogins24h: number; // Renamed from bruteForce24h

  @Expose()
  mfaEnabledAdmins: number; // Renamed from mfaEnabledUsers

  @Expose()
  lastSecurityEventAt?: Date;

  @Expose()
  lastAlertAt?: Date;

  @Expose()
  adminAuditLogs24h?: number;
}

export class ThreatFeedDto {
  @Expose()
  id: number;

  @Expose()
  eventType: string;

  @Expose()
  severity: 'low' | 'medium' | 'high' | 'critical';

  @Expose()
  ipAddress: string;

  @Expose()
  actionTaken: string;

  @Expose()
  createdAt: Date;

  @Expose()
  userEmail?: string;

  @Expose()
  userName?: string;
}
