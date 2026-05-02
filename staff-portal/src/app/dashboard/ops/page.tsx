'use client';

import { useEffect, useState } from 'react';
import StaffLayout from '@/components/layout/StaffLayout';
import { opsApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Activity, Loader2, Search, ShieldAlert } from 'lucide-react';

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function StaffOpsPage() {
  const { hasPermission } = useAuthStore();
  const [overview, setOverview] = useState<any>(null);
  const [risk, setRisk] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [userId, setUserId] = useState('');
  const [userSummary, setUserSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canReadRisk = hasPermission('user_risk', 'read');
  const canReadPrivacy = hasPermission('privacy_read', 'read');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const calls = [opsApi.getOverview()];
        if (canReadRisk) calls.push(opsApi.getRiskUsers(20));
        if (canReadPrivacy) calls.push(opsApi.getDataInventory());
        const results = await Promise.all(calls);
        if (!mounted) return;
        setOverview(results[0].data);
        if (canReadRisk) setRisk(results[1]?.data?.users || []);
        if (canReadPrivacy) setInventory(results[canReadRisk ? 2 : 1]?.data?.stages || []);
      } catch (err: any) {
        if (mounted) setError(err.response?.data?.message || 'Không tải được Ops');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [canReadPrivacy, canReadRisk]);

  const loadUser = async () => {
    if (!userId.trim() || !canReadRisk) return;
    try {
      const response = await opsApi.getUserSummary(userId.trim());
      setUserSummary(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được user');
    }
  };

  if (loading) {
    return (
      <StaffLayout>
        <div className="flex min-h-[420px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-slate-950 to-emerald-950 p-6 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <Activity className="h-7 w-7 text-emerald-300" />
            <div>
              <h1 className="text-2xl font-semibold">Ops Center</h1>
              <p className="text-sm text-slate-300">Queue vận hành giới hạn theo quyền staff.</p>
            </div>
          </div>
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <Stat label="Reports" value={overview?.queues?.pendingReports ?? 0} />
          <Stat label="Support" value={overview?.queues?.openTickets ?? 0} />
          <Stat label="Withdrawals" value={overview?.queues?.pendingWithdrawals ?? 0} />
          <Stat label="Deletions" value={overview?.queues?.pendingDeletions ?? 0} />
          <Stat label="Failed logins" value={overview?.security?.suspiciousLogins24h ?? 0} />
          <Stat label="Devices" value={overview?.users?.activeDevices30d ?? 0} />
        </div>

        {canReadRisk && (
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold">Risk queue</h2>
            </div>
            <div className="space-y-3">
              {risk.map((item, index) => (
                <div key={`${item.user?.email}-${index}`} className="rounded-xl border border-slate-100 p-3">
                  <p className="font-medium text-slate-900">{item.user?.fullName || item.user?.email}</p>
                  <p className="text-xs text-slate-500">
                    {item.user?.email} · {item.failedLoginCount24h} failed login / 24h
                  </p>
                </div>
              ))}
              {risk.length === 0 && <p className="text-sm text-slate-500">Không có risk item.</p>}
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                placeholder="Nhập userId để xem summary giới hạn"
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-emerald-400"
              />
              <button onClick={loadUser} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
                <Search className="h-4 w-4" />
                Tải user
              </button>
            </div>

            {userSummary && (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-slate-100 p-3">
                  <p className="text-sm font-semibold">{userSummary.user.fullName}</p>
                  <p className="text-xs text-slate-500">{userSummary.user.email}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3 text-sm">
                  Failed 24h: {userSummary.risk.failedLogins24h}
                </div>
                <div className="rounded-xl border border-slate-100 p-3 text-sm">
                  Devices: {userSummary.devices.length}
                </div>
              </div>
            )}
          </section>
        )}

        {canReadPrivacy && (
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Privacy inventory</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {inventory.map((stage: any) => (
                <div key={stage.stage} className="rounded-xl border border-slate-100 p-3">
                  <p className="font-medium text-slate-900">{stage.label}</p>
                  <p className="mt-1 text-xs text-slate-500">{stage.retention}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </StaffLayout>
  );
}
