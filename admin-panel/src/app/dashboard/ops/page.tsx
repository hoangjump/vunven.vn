'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  adminService,
  opsService,
  securityService,
  type OpsOverview,
  type OpsRiskUser,
  type OpsSecurityQueue,
  type OpsTimelineEvent,
  type OpsUserSummary,
} from '@/lib/api';
import {
  Activity,
  AlertTriangle,
  Database,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserX,
  Users,
} from 'lucide-react';

function StatCard({
  label,
  value,
  tone = 'slate',
}: {
  label: string;
  value: number | string;
  tone?: 'slate' | 'orange' | 'red' | 'blue' | 'green';
}) {
  const tones = {
    slate: 'border-slate-200 bg-white text-slate-900',
    orange: 'border-orange-200 bg-orange-50 text-orange-900',
    red: 'border-red-200 bg-red-50 text-red-900',
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

const reasonLabels: Record<string, string> = {
  failed_login_burst: 'Failed login burst',
  unresolved_security_events: 'Security events',
  multi_ip_failures: 'Multi-IP failures',
  deletion_scheduled: 'Pending deletion',
};

function severityTone(severity?: string) {
  if (severity === 'critical') return 'bg-red-100 text-red-800 border-red-200';
  if (severity === 'high') return 'bg-orange-100 text-orange-800 border-orange-200';
  if (severity === 'medium') return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export default function OpsCenterPage() {
  const [overview, setOverview] = useState<OpsOverview | null>(null);
  const [inventory, setInventory] = useState<any>(null);
  const [risk, setRisk] = useState<OpsRiskUser[]>([]);
  const [securityQueue, setSecurityQueue] = useState<OpsSecurityQueue | null>(null);
  const [userId, setUserId] = useState('');
  const [userSummary, setUserSummary] = useState<OpsUserSummary | null>(null);
  const [timeline, setTimeline] = useState<OpsTimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLoading, setUserLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadDashboard = async () => {
    setError(null);
    const [overviewRes, inventoryRes, riskRes, queueRes] = await Promise.all([
      opsService.getOverview(),
      opsService.getDataInventory(),
      opsService.getRiskUsers(20),
      opsService.getSecurityQueue(20),
    ]);
    setOverview(overviewRes.data);
    setInventory(inventoryRes.data);
    setRisk(riskRes.data?.users || []);
    setSecurityQueue(queueRes.data);
  };

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        await loadDashboard();
      } catch (err: any) {
        if (mounted) setError(err.response?.data?.message || 'Không tải được Ops Center');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const loadUser = async (targetUserId = userId.trim()) => {
    if (!targetUserId) return;
    setUserId(targetUserId);
    setUserLoading(true);
    setError(null);
    try {
      const [summaryRes, timelineRes] = await Promise.all([
        opsService.getUserSummary(targetUserId),
        opsService.getUserTimeline(targetUserId),
      ]);
      setUserSummary(summaryRes.data);
      setTimeline(timelineRes.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được User 360');
    } finally {
      setUserLoading(false);
    }
  };

  const runAction = async (key: string, action: () => Promise<void>) => {
    setActionLoading(key);
    setError(null);
    setMessage(null);
    try {
      await action();
      await loadDashboard();
      if (userSummary?.user?.userId) await loadUser(String(userSummary.user.userId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const revokeSessions = async (targetUserId: number) => {
    const reason = window.prompt('Lý do thu hồi toàn bộ phiên đăng nhập?');
    if (!reason) return;
    await runAction(`revoke-${targetUserId}`, async () => {
      const result = await opsService.revokeUserSessions(targetUserId, reason);
      setMessage(`Đã thu hồi ${result.data.revokedSessions} phiên đăng nhập.`);
    });
  };

  const suspendUser = async (targetUserId: number) => {
    const reason = window.prompt('Lý do khoá/lên lịch xoá tài khoản?');
    if (!reason) return;
    await runAction(`suspend-${targetUserId}`, async () => {
      await adminService.updateAccountStatus(targetUserId, 'deletion_scheduled', reason);
      setMessage('Đã chuyển tài khoản sang trạng thái chờ xoá/khoá vòng đời.');
    });
  };

  const cancelDeletion = async (targetUserId: number) => {
    if (!window.confirm('Huỷ lịch xoá và kích hoạt lại tài khoản này?')) return;
    await runAction(`cancel-${targetUserId}`, async () => {
      await adminService.cancelAccountDeletion(targetUserId);
      setMessage('Đã huỷ lịch xoá tài khoản.');
    });
  };

  const resolveEvent = async (eventId: number) => {
    if (!window.confirm('Đánh dấu security event này đã xử lý?')) return;
    await runAction(`resolve-event-${eventId}`, async () => {
      await securityService.resolveEvent(eventId);
      setMessage('Đã resolve security event.');
    });
  };

  const blockIp = async (ipAddress?: string) => {
    if (!ipAddress) return;
    const reason = window.prompt(`Lý do block IP ${ipAddress}?`, 'Ops Center triage');
    if (!reason) return;
    await runAction(`block-${ipAddress}`, async () => {
      await securityService.addToBlacklist({ ipAddress, reason, threatType: 'ops_triage' });
      setMessage(`Đã block IP ${ipAddress}.`);
    });
  };

  const whitelistIp = async (ipAddress?: string) => {
    if (!ipAddress) return;
    const description = window.prompt(`Ghi chú whitelist IP ${ipAddress}?`, 'Known-safe IP from Ops Center');
    if (!description) return;
    await runAction(`whitelist-${ipAddress}`, async () => {
      await securityService.addToWhitelist({ ipAddress, description });
      setMessage(`Đã whitelist IP ${ipAddress}.`);
    });
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex min-h-[420px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950 p-6 text-white shadow-lg">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <Activity className="h-7 w-7 text-orange-300" />
              <div>
                <h1 className="text-2xl font-semibold">Ops Center</h1>
                <p className="text-sm text-slate-300">
                  Cockpit xử lý risk, security queue, user lifecycle và privacy inventory.
                </p>
              </div>
            </div>
            <button
              onClick={() => runAction('refresh', async () => loadDashboard())}
              disabled={actionLoading === 'refresh'}
              className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60"
            >
              {actionLoading === 'refresh' ? 'Đang refresh...' : 'Refresh dữ liệu'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Reports" value={overview?.queues?.pendingReports ?? 0} tone="orange" />
          <StatCard label="Support" value={overview?.queues?.openTickets ?? 0} tone="blue" />
          <StatCard label="Withdrawals" value={overview?.queues?.pendingWithdrawals ?? 0} />
          <StatCard label="Claims / hạt gạo" value={overview?.queues?.pendingClaims ?? 0} tone="green" />
          <StatCard label="Security events" value={overview?.security?.unresolvedSecurityEvents ?? 0} tone="red" />
          <StatCard label="Active sessions" value={overview?.users?.activeSessions ?? 0} />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-red-500" />
                <h2 className="text-lg font-semibold">Security Queue</h2>
              </div>
              <Link href="/dashboard/security" className="text-sm font-medium text-orange-600 hover:text-orange-700">
                Mở Security Center
              </Link>
            </div>
            <div className="space-y-3">
              {(securityQueue?.events || []).length === 0 ? (
                <p className="text-sm text-slate-500">Không có security event chưa xử lý.</p>
              ) : (
                securityQueue?.events.slice(0, 8).map((event) => (
                  <div key={event.id} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${severityTone(event.severity)}`}>
                            {event.severity}
                          </span>
                          <p className="font-medium text-slate-900">{event.eventType}</p>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          userId {event.userId || 'n/a'} · IP {event.ipAddress || 'n/a'} · {new Date(event.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {event.userId && (
                          <button onClick={() => loadUser(String(event.userId))} className="rounded-lg border px-3 py-1 text-xs font-medium hover:bg-slate-50">
                            User 360
                          </button>
                        )}
                        <button onClick={() => resolveEvent(event.id)} disabled={!!actionLoading} className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
                          Resolve
                        </button>
                        {event.ipAddress && (
                          <button onClick={() => blockIp(event.ipAddress)} disabled={!!actionLoading} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60">
                            Block IP
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-orange-500" />
              <h2 className="text-lg font-semibold">Security Alerts</h2>
            </div>
            <div className="space-y-3">
              {(securityQueue?.alerts || []).length === 0 ? (
                <p className="text-sm text-slate-500">Không có alert chưa resolve.</p>
              ) : (
                securityQueue?.alerts.slice(0, 6).map((alert) => (
                  <div key={alert.id} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900">{alert.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{alert.description || alert.alertType}</p>
                      </div>
                      <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${severityTone(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <h2 className="text-lg font-semibold">Risk Users</h2>
            </div>
            <div className="space-y-3">
              {risk.length === 0 ? (
                <p className="text-sm text-slate-500">Chưa có user rủi ro trong 24h/7d.</p>
              ) : (
                risk.map((item, index) => (
                  <div key={`${item.user?.email}-${item.user?.userId}-${index}`} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-slate-900">
                            {item.user?.fullName || item.user?.email || 'Unknown user'}
                          </p>
                          <span className="rounded-full bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-700">
                            risk {item.riskScore}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.user?.email} · userId {item.user?.userId || 'n/a'} · {item.failedLoginCount24h} failed · {item.unresolvedSecurityEvents} events · {item.activeSessions} sessions
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {item.reasons.map((reason) => (
                            <span key={reason} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
                              {reasonLabels[reason] || reason}
                            </span>
                          ))}
                        </div>
                      </div>
                      {item.user?.userId && (
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => loadUser(String(item.user.userId))} className="rounded-lg border px-3 py-1 text-xs font-medium hover:bg-slate-50">
                            User 360
                          </button>
                          <Link href={`/dashboard/users/${item.user.userId}`} className="rounded-lg border px-3 py-1 text-xs font-medium hover:bg-slate-50">
                            Detail
                          </Link>
                          <button onClick={() => revokeSessions(item.user.userId!)} disabled={!!actionLoading} className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60">
                            Revoke sessions
                          </button>
                          {item.deletionScheduled ? (
                            <button onClick={() => cancelDeletion(item.user.userId!)} disabled={!!actionLoading} className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
                              Cancel deletion
                            </button>
                          ) : (
                            <button onClick={() => suspendUser(item.user.userId!)} disabled={!!actionLoading} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60">
                              Suspend
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-500" />
              <h2 className="text-lg font-semibold">Data Inventory</h2>
            </div>
            <div className="mb-3 rounded-xl bg-blue-50 p-3 text-xs text-blue-800">
              Đây là privacy inventory tĩnh để audit visibility/retention, không phải scan schema động.
            </div>
            <div className="max-h-[420px] space-y-3 overflow-auto pr-1">
              {(inventory?.stages || []).map((stage: any) => (
                <div key={stage.stage} className="rounded-xl border border-slate-100 p-3">
                  <p className="font-medium text-slate-900">{stage.label}</p>
                  <p className="mt-1 text-xs text-slate-500">{stage.adminVisibility}</p>
                  <div className="mt-2 flex gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
                      linked: {stage.linkedToUser ? 'yes' : 'no'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600">
                      sensitive: {stage.sensitive ? 'yes' : 'no'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-500" />
            <h2 className="text-lg font-semibold">User 360</h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              placeholder="Nhập userId"
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-orange-400"
            />
            <button
              onClick={() => loadUser()}
              disabled={userLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {userLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Tải User 360
            </button>
          </div>

          {userSummary && (
            <div className="mt-5 space-y-5">
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="text-sm font-semibold text-slate-900">Identity</p>
                  <p className="mt-2 text-sm">{userSummary.user.fullName}</p>
                  <p className="text-xs text-slate-500">{userSummary.user.email}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    status: {userSummary.user.accountStatus} · role: {userSummary.user.role}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    hạt gạo: {Number(userSummary.user.coinBalance || 0).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="text-sm font-semibold text-slate-900">Risk</p>
                  <p className="mt-2 text-sm">Failed 24h: {userSummary.risk.failedLogins24h}</p>
                  <p className="text-sm">Security events: {userSummary.risk.unresolvedSecurityEvents}</p>
                  <p className="text-sm">Blocks received: {userSummary.risk.blocksReceived}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="text-sm font-semibold text-slate-900">Quick actions</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => revokeSessions(userSummary.user.userId!)} disabled={!!actionLoading} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60">
                      <Lock className="h-3 w-3" /> Revoke sessions
                    </button>
                    <button onClick={() => suspendUser(userSummary.user.userId!)} disabled={!!actionLoading} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60">
                      <UserX className="h-3 w-3" /> Suspend
                    </button>
                    {userSummary.user.accountStatus === 'deletion_scheduled' && (
                      <button onClick={() => cancelDeletion(userSummary.user.userId!)} disabled={!!actionLoading} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
                        Cancel deletion
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Sessions</p>
                  <div className="max-h-64 overflow-auto">
                    {userSummary.sessions.length === 0 ? (
                      <p className="text-sm text-slate-500">Không có session.</p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-500">
                          <tr><th className="py-2">Device</th><th>IP</th><th>Last active</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                          {userSummary.sessions.map((session: any) => (
                            <tr key={session.id} className="border-t">
                              <td className="py-2">{session.browser || 'Unknown'} / {session.os || 'Unknown'}</td>
                              <td>{session.ipAddress || 'n/a'}</td>
                              <td>{session.lastActiveAt ? new Date(session.lastActiveAt).toLocaleString('vi-VN') : ''}</td>
                              <td>{session.isRevoked ? 'revoked' : 'active'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Devices</p>
                  <div className="max-h-64 overflow-auto">
                    {userSummary.devices.length === 0 ? (
                      <p className="text-sm text-slate-500">Không có device.</p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-500">
                          <tr><th className="py-2">Device</th><th>IP</th><th>Trusted</th><th>Last active</th></tr>
                        </thead>
                        <tbody>
                          {userSummary.devices.map((device: any) => (
                            <tr key={device.id} className="border-t">
                              <td className="py-2">{device.deviceName || device.deviceType || 'Unknown'}</td>
                              <td>{device.lastIp || 'n/a'}</td>
                              <td>{device.isTrusted ? 'yes' : 'no'}</td>
                              <td>{device.lastActiveAt ? new Date(device.lastActiveAt).toLocaleString('vi-VN') : ''}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Recent failed/security logins</p>
                  <div className="space-y-2">
                    {userSummary.loginHistory.slice(0, 8).map((entry: any) => (
                      <div key={entry.id} className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                        {entry.status} · {entry.ipAddress || 'n/a'} · {entry.createdAt ? new Date(entry.createdAt).toLocaleString('vi-VN') : ''}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Security events</p>
                  <div className="space-y-2">
                    {userSummary.securityEvents.slice(0, 8).map((event) => (
                      <div key={event.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                        <span>{event.eventType} · {event.ipAddress || 'n/a'}</span>
                        {event.ipAddress && (
                          <button onClick={() => whitelistIp(event.ipAddress)} className="text-orange-600 hover:text-orange-700">
                            whitelist
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {timeline.length > 0 && (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-slate-500" />
                <p className="text-sm font-semibold">Timeline gần nhất</p>
              </div>
              <div className="max-h-[360px] space-y-2 overflow-auto">
                {timeline.slice(0, 30).map((event, index) => (
                  <div key={`${event.type}-${index}`} className="rounded-xl border border-slate-100 p-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-slate-900">{event.title}</span>
                      <span className="text-xs text-slate-500">
                        {event.at ? new Date(event.at).toLocaleString('vi-VN') : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{event.type}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
