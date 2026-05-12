'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { securityService, SecurityAlert, SecurityEvent, SecurityMetrics } from '@/lib/api';
import {
  Shield,
  AlertTriangle,
  Ban,
  CheckCircle,
  Eye,
  Clock,
  Activity,
  Lock,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
      </div>
    </AdminLayout>
  );
}

function MetricCard({
  label,
  value,
  href,
  icon,
  tone = 'slate',
}: {
  label: string;
  value: number;
  href?: string;
  icon: React.ReactNode;
  tone?: 'slate' | 'red' | 'orange' | 'blue' | 'green';
}) {
  const tones = {
    slate: 'border-slate-200 bg-white text-slate-900',
    red: 'border-red-200 bg-red-50 text-red-900',
    orange: 'border-orange-200 bg-orange-50 text-orange-900',
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };
  const content = (
    <div className={`rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${tones[tone]}`}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium opacity-70">{label}</p>
          <p className="mt-2 text-3xl font-bold">{value}</p>
        </div>
        <div className="rounded-full bg-white/70 p-3">{icon}</div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

function severityTone(severity?: string) {
  if (severity === 'critical') return 'border-red-200 bg-red-100 text-red-800';
  if (severity === 'high') return 'border-orange-200 bg-orange-100 text-orange-800';
  if (severity === 'medium') return 'border-amber-200 bg-amber-100 text-amber-800';
  return 'border-slate-200 bg-slate-100 text-slate-700';
}

function SecurityContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [metricsData, queueData] = await Promise.all([
        securityService.getMetrics(),
        securityService.getDashboardQueue(),
      ]);
      setMetrics(metricsData);
      setEvents(queueData.events);
      setAlerts(queueData.alerts);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được Security Dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, router, fetchData]);

  const runAction = async (key: string, action: () => Promise<void>) => {
    setActionLoading(key);
    setError(null);
    setMessage(null);
    try {
      await action();
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const resolveEvent = async (eventId: number) => {
    if (!window.confirm('Đánh dấu security event này đã xử lý?')) return;
    await runAction(`resolve-event-${eventId}`, async () => {
      await securityService.resolveEvent(eventId);
      setMessage('Đã resolve security event.');
    });
  };

  const resolveAlert = async (alertId: number) => {
    if (!window.confirm('Resolve alert này?')) return;
    await runAction(`resolve-alert-${alertId}`, async () => {
      await securityService.resolveAlert(alertId);
      setMessage('Đã resolve alert.');
    });
  };

  const blockIp = async (ipAddress?: string) => {
    if (!ipAddress) return;
    const reason = window.prompt(`Lý do block IP ${ipAddress}?`, 'Security Dashboard triage');
    if (!reason) return;
    await runAction(`block-${ipAddress}`, async () => {
      await securityService.addToBlacklist({ ipAddress, reason, threatType: 'security_dashboard' });
      setMessage(`Đã block IP ${ipAddress}.`);
    });
  };

  const whitelistIp = async (ipAddress?: string) => {
    if (!ipAddress) return;
    const description = window.prompt(`Ghi chú whitelist IP ${ipAddress}?`, 'Known-safe IP');
    if (!description) return;
    await runAction(`whitelist-${ipAddress}`, async () => {
      await securityService.addToWhitelist({ ipAddress, description });
      setMessage(`Đã whitelist IP ${ipAddress}.`);
    });
  };

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="min-h-screen space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-red-950 to-orange-950 p-6 text-white shadow-lg">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-3">
                <Shield className="h-7 w-7 text-orange-200" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Security Dashboard</h1>
                <p className="text-sm text-orange-100/80">
                  Theo dõi threat queue, failed login, IP blocklist và xử lý sự cố nhanh.
                </p>
              </div>
            </div>
            <button
              onClick={() => runAction('refresh', fetchData)}
              disabled={actionLoading === 'refresh'}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${actionLoading === 'refresh' ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" />
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Active Critical Threats" value={metrics?.activeThreats || 0} href="/dashboard/security/events" tone={(metrics?.activeThreats || 0) > 0 ? 'red' : 'green'} icon={<AlertTriangle className="h-6 w-6" />} />
              <MetricCard label="Unresolved Alerts" value={metrics?.unreadAlerts || 0} tone={(metrics?.unreadAlerts || 0) > 0 ? 'orange' : 'green'} icon={<ShieldCheck className="h-6 w-6" />} />
              <MetricCard label="Today Events" value={metrics?.todayEvents || 0} href="/dashboard/security/events" tone="blue" icon={<Activity className="h-6 w-6" />} />
              <MetricCard label="Blocked IPs" value={metrics?.blockedIPs || 0} href="/dashboard/security/ip-management" icon={<Ban className="h-6 w-6" />} />
              <MetricCard label="Whitelisted IPs" value={metrics?.whitelistedIPs || 0} href="/dashboard/security/ip-management" icon={<CheckCircle className="h-6 w-6" />} />
              <MetricCard label="Pending Approvals" value={metrics?.pendingApprovals || 0} tone="orange" icon={<Clock className="h-6 w-6" />} />
              <MetricCard label="Failed Logins 24h" value={metrics?.failedLogins24h || 0} tone={(metrics?.failedLogins24h || 0) > 10 ? 'orange' : 'slate'} icon={<Lock className="h-6 w-6" />} />
              <MetricCard label="MFA Enabled Admins" value={metrics?.mfaEnabledAdmins || 0} href="/dashboard/settings?tab=security" tone={(metrics?.mfaEnabledAdmins || 0) > 0 ? 'green' : 'orange'} icon={<Shield className="h-6 w-6" />} />
            </section>

            <section className="rounded-2xl border bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-gray-900">Telemetry Status</h2>
              <p className="mt-1 text-sm text-gray-500">Nguồn dữ liệu thật đang được dùng cho security cockpit, không phải mock.</p>
              <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Last security event</p>
                  <p className="mt-1 text-slate-900">{metrics?.lastSecurityEventAt ? new Date(metrics.lastSecurityEventAt).toLocaleString('vi-VN') : 'Chưa có event'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Last alert</p>
                  <p className="mt-1 text-slate-900">{metrics?.lastAlertAt ? new Date(metrics.lastAlertAt).toLocaleString('vi-VN') : 'Chưa có alert'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Admin audit 24h</p>
                  <p className="mt-1 text-slate-900">{metrics?.adminAuditLogs24h || 0} mutation logs</p>
                </div>
              </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border bg-white shadow-sm">
                <div className="flex items-center justify-between border-b p-5">
                  <div>
                    <h2 className="font-semibold text-gray-900">Unresolved Security Events</h2>
                    <p className="text-sm text-gray-500">Queue cần xử lý, block IP hoặc whitelist nếu false-positive.</p>
                  </div>
                  <Link href="/dashboard/security/events" className="flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700">
                    View all <Eye className="h-4 w-4" />
                  </Link>
                </div>
                <div className="divide-y">
                  {events.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      <CheckCircle className="mx-auto mb-3 h-12 w-12 text-gray-300" />
                      <p>Không có security event chưa xử lý.</p>
                    </div>
                  ) : (
                    events.map((event) => (
                      <div key={event.id} className="p-4 hover:bg-gray-50">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${severityTone(event.severity)}`}>
                                {event.severity}
                              </span>
                              <p className="font-medium text-gray-900 capitalize">{event.eventType.replace(/_/g, ' ')}</p>
                            </div>
                            <p className="mt-1 text-sm text-gray-600">
                              userId {event.userId || 'n/a'} · IP {event.ipAddress || 'n/a'} · {new Date(event.createdAt).toLocaleString('vi-VN')}
                            </p>
                            {event.actionTaken && <p className="mt-1 text-sm text-blue-600">Action: {event.actionTaken}</p>}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => resolveEvent(event.id)} disabled={!!actionLoading} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                              Resolve
                            </button>
                            {event.ipAddress && (
                              <>
                                <button onClick={() => blockIp(event.ipAddress)} disabled={!!actionLoading} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                                  Block IP
                                </button>
                                <button onClick={() => whitelistIp(event.ipAddress)} disabled={!!actionLoading} className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60">
                                  Whitelist
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border bg-white shadow-sm">
                  <div className="border-b p-5">
                    <h2 className="font-semibold text-gray-900">Unresolved Alerts</h2>
                    <p className="text-sm text-gray-500">Alert tự động từ high/critical events.</p>
                  </div>
                  <div className="divide-y">
                    {alerts.length === 0 ? (
                      <div className="p-6 text-sm text-gray-500">Không có alert chưa xử lý.</div>
                    ) : (
                      alerts.map((alert) => (
                        <div key={alert.id} className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-gray-900">{alert.title}</p>
                              <p className="mt-1 text-xs text-gray-500">{alert.description || alert.alertType}</p>
                            </div>
                            <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${severityTone(alert.severity)}`}>
                              {alert.severity}
                            </span>
                          </div>
                          <button onClick={() => resolveAlert(alert.id)} disabled={!!actionLoading} className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
                            Resolve alert
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <p className="mb-3 text-sm font-semibold text-gray-900">Quick Actions</p>
                  <div className="space-y-2">
                    <Link href="/dashboard/security/events" className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <span>Security Events đầy đủ</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <Link href="/dashboard/security/ip-management" className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <span>Blocklist / Whitelist IP</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <Link href="/dashboard/ops" className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <span>Ops Center User 360</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <Link href="/dashboard/settings?tab=security" className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <span>MFA / Security settings</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

export default function SecurityDashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SecurityContent />
    </Suspense>
  );
}
