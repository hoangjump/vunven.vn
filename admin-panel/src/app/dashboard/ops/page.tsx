'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { opsService } from '@/lib/api';
import {
  Activity,
  AlertTriangle,
  Database,
  Loader2,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';

function StatCard({
  label,
  value,
  tone = 'slate',
}: {
  label: string;
  value: number | string;
  tone?: 'slate' | 'orange' | 'red' | 'blue';
}) {
  const tones = {
    slate: 'border-slate-200 bg-white text-slate-900',
    orange: 'border-orange-200 bg-orange-50 text-orange-900',
    red: 'border-red-200 bg-red-50 text-red-900',
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
  };
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

export default function OpsCenterPage() {
  const [overview, setOverview] = useState<any>(null);
  const [inventory, setInventory] = useState<any>(null);
  const [risk, setRisk] = useState<any[]>([]);
  const [userId, setUserId] = useState('');
  const [userSummary, setUserSummary] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLoading, setUserLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [overviewRes, inventoryRes, riskRes] = await Promise.all([
          opsService.getOverview(),
          opsService.getDataInventory(),
          opsService.getRiskUsers(20),
        ]);
        if (!mounted) return;
        setOverview(overviewRes.data);
        setInventory(inventoryRes.data);
        setRisk(riskRes.data?.users || []);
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

  const loadUser = async () => {
    if (!userId.trim()) return;
    setUserLoading(true);
    setError(null);
    try {
      const [summaryRes, timelineRes] = await Promise.all([
        opsService.getUserSummary(userId.trim()),
        opsService.getUserTimeline(userId.trim()),
      ]);
      setUserSummary(summaryRes.data);
      setTimeline(timelineRes.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được User 360');
    } finally {
      setUserLoading(false);
    }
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
          <div className="flex items-center gap-3">
            <Activity className="h-7 w-7 text-orange-300" />
            <div>
              <h1 className="text-2xl font-semibold">Ops Center</h1>
              <p className="text-sm text-slate-300">
                User lifecycle, risk, moderation, support, security và privacy inventory.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Reports" value={overview?.queues?.pendingReports ?? 0} tone="orange" />
          <StatCard label="Support" value={overview?.queues?.openTickets ?? 0} tone="blue" />
          <StatCard label="Withdrawals" value={overview?.queues?.pendingWithdrawals ?? 0} />
          <StatCard label="Deletions" value={overview?.queues?.pendingDeletions ?? 0} tone="red" />
          <StatCard label="Failed logins 24h" value={overview?.security?.suspiciousLogins24h ?? 0} tone="red" />
          <StatCard label="Active devices" value={overview?.users?.activeDevices30d ?? 0} />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <h2 className="text-lg font-semibold">Risk Users</h2>
            </div>
            <div className="space-y-3">
              {risk.length === 0 ? (
                <p className="text-sm text-slate-500">Chưa có user rủi ro trong 24h.</p>
              ) : (
                risk.map((item, index) => (
                  <div key={`${item.user?.email}-${index}`} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.user?.fullName || item.user?.email || 'Unknown user'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.user?.email} · userId {item.user?.userId || 'n/a'}
                        </p>
                      </div>
                      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                        {item.failedLoginCount24h} failed
                      </span>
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
              onClick={loadUser}
              disabled={userLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {userLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Tải User 360
            </button>
          </div>

          {userSummary && (
            <div className="mt-5 grid gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-sm font-semibold text-slate-900">Identity</p>
                <p className="mt-2 text-sm">{userSummary.user.fullName}</p>
                <p className="text-xs text-slate-500">{userSummary.user.email}</p>
                <p className="mt-2 text-xs text-slate-500">
                  status: {userSummary.user.accountStatus} · role: {userSummary.user.role}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-sm font-semibold text-slate-900">Risk</p>
                <p className="mt-2 text-sm">Failed 24h: {userSummary.risk.failedLogins24h}</p>
                <p className="text-sm">Security events: {userSummary.risk.unresolvedSecurityEvents}</p>
                <p className="text-sm">Blocks received: {userSummary.risk.blocksReceived}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-sm font-semibold text-slate-900">Devices / Sessions</p>
                <p className="mt-2 text-sm">Devices: {userSummary.devices.length}</p>
                <p className="text-sm">Sessions: {userSummary.sessions.length}</p>
                <p className="text-sm">Tickets: {userSummary.support.length}</p>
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
