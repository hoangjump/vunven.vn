'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { securityService, SecurityEvent } from '@/lib/api';
import {
  Shield,
  AlertTriangle,
  Activity,
  CheckCircle,
  Search,
  ArrowLeft,
  Ban,
  Copy,
  Filter,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
      </div>
    </AdminLayout>
  );
}

type SeverityFilter = 'all' | 'low' | 'medium' | 'high' | 'critical';
type ResolvedFilter = 'all' | 'resolved' | 'unresolved';

function EventsContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [eventType, setEventType] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [userId, setUserId] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [resolvedFilter, setResolvedFilter] = useState<ResolvedFilter>('unresolved');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: { page: number; limit: number; severity?: string; resolved?: boolean; eventType?: string; ipAddress?: string; userId?: number } = { page, limit: 20 };
      if (severityFilter !== 'all') params.severity = severityFilter;
      if (resolvedFilter === 'resolved') params.resolved = true;
      if (resolvedFilter === 'unresolved') params.resolved = false;
      if (eventType.trim()) params.eventType = eventType.trim();
      if (ipAddress.trim()) params.ipAddress = ipAddress.trim();
      if (userId.trim()) params.userId = Number(userId.trim());

      const response = await securityService.getEvents(params);
      setEvents(response.events || []);
      setTotal(response.total);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được security events');
    } finally {
      setLoading(false);
    }
  }, [page, severityFilter, resolvedFilter, eventType, ipAddress, userId]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchEvents();
  }, [isAuthenticated, router, fetchEvents]);

  const runAction = async (key: string, action: () => Promise<void>) => {
    setActionLoading(key);
    setError(null);
    setMessage(null);
    try {
      await action();
      await fetchEvents();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResolve = async (event: SecurityEvent) => {
    if (!window.confirm(`Resolve event ${event.eventType} #${event.id}?`)) return;
    await runAction(`resolve-${event.id}`, async () => {
      await securityService.resolveEvent(event.id);
      setMessage('Đã resolve security event.');
    });
  };

  const handleBlockIp = async (event: SecurityEvent) => {
    if (!event.ipAddress) return;
    const reason = window.prompt(`Lý do block IP ${event.ipAddress}?`, `Security event: ${event.eventType}`);
    if (!reason) return;
    await runAction(`block-${event.ipAddress}`, async () => {
      await securityService.addToBlacklist({ ipAddress: event.ipAddress!, reason, threatType: event.eventType });
      setMessage(`Đã block IP ${event.ipAddress}.`);
    });
  };

  const handleWhitelistIp = async (event: SecurityEvent) => {
    if (!event.ipAddress) return;
    if (!window.confirm(`Whitelist IP ${event.ipAddress}? Chỉ làm nếu chắc chắn đây là false-positive/known-safe IP.`)) return;
    const description = window.prompt(`Ghi chú whitelist IP ${event.ipAddress}?`, `False-positive from event ${event.id}`);
    if (!description) return;
    await runAction(`whitelist-${event.ipAddress}`, async () => {
      await securityService.addToWhitelist({ ipAddress: event.ipAddress!, description });
      setMessage(`Đã whitelist IP ${event.ipAddress}.`);
    });
  };

  const copyIp = async (ip?: string) => {
    if (!ip) return;
    await navigator.clipboard.writeText(ip);
    setMessage(`Đã copy IP ${ip}.`);
  };

  const filterByIp = (ip?: string) => {
    if (!ip) return;
    setIpAddress(ip);
    setPage(1);
  };

  const resetFilters = () => {
    setEventType('');
    setIpAddress('');
    setUserId('');
    setSeverityFilter('all');
    setResolvedFilter('unresolved');
    setPage(1);
  };

  if (!isAuthenticated) return null;

  const severityColors: Record<string, string> = {
    low: 'bg-gray-100 text-gray-700 border-gray-300',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    high: 'bg-orange-100 text-orange-700 border-orange-300',
    critical: 'bg-red-100 text-red-700 border-red-300',
  };

  const severityIcons: Record<string, React.ReactNode> = {
    low: <Activity className="h-4 w-4" />,
    medium: <AlertTriangle className="h-4 w-4" />,
    high: <AlertTriangle className="h-4 w-4" />,
    critical: <Shield className="h-4 w-4" />,
  };

  return (
    <AdminLayout>
      <div className="min-h-screen space-y-6">
        <div>
          <Link href="/dashboard/security" className="mb-3 inline-flex items-center text-sm text-gray-500 hover:text-gray-700">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to Security Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Activity className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Security Events Log</h1>
              <p className="text-sm text-gray-500">Điều tra event, filter theo IP/user/type và xử lý false-positive/threat.</p>
            </div>
          </div>
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

        <div className="rounded-xl border bg-white p-4">
          <div className="grid gap-4 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input placeholder="Event type, ví dụ admin_brute_force" value={eventType} onChange={(e) => { setEventType(e.target.value); setPage(1); }} className="pl-10" />
            </div>
            <Input placeholder="IP address" value={ipAddress} onChange={(e) => { setIpAddress(e.target.value); setPage(1); }} />
            <Input placeholder="User ID" value={userId} onChange={(e) => { setUserId(e.target.value.replace(/\D/g, '')); setPage(1); }} />
            <select value={severityFilter} onChange={(e) => { setSeverityFilter(e.target.value as SeverityFilter); setPage(1); }} className="rounded-lg border px-3 py-2 text-sm">
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select value={resolvedFilter} onChange={(e) => { setResolvedFilter(e.target.value as ResolvedFilter); setPage(1); }} className="rounded-lg border px-3 py-2 text-sm">
              <option value="unresolved">Unresolved</option>
              <option value="resolved">Resolved</option>
              <option value="all">All status</option>
            </select>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={fetchEvents}>
              <Filter className="mr-1 h-4 w-4" /> Apply filters
            </Button>
            <Button size="sm" variant="ghost" onClick={resetFilters}>Reset</Button>
          </div>
        </div>

        <div className="rounded-xl border bg-white">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            </div>
          ) : events.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <CheckCircle className="mx-auto mb-3 h-12 w-12 text-gray-300" />
              <p>No security events found</p>
            </div>
          ) : (
            <>
              <div className="divide-y">
                {events.map((event) => (
                  <div key={event.id} className="p-4 hover:bg-gray-50">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
                      <div className={`rounded-full border p-2 ${severityColors[event.severity]}`}>
                        {severityIcons[event.severity]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium text-gray-900 capitalize">{event.eventType.replace(/_/g, ' ')}</p>
                          <span className="text-xs text-gray-500">{new Date(event.createdAt).toLocaleString('vi-VN')}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-sm text-gray-600 md:grid-cols-3">
                          {event.ipAddress && <p>IP: <span className="font-mono">{event.ipAddress}</span></p>}
                          {event.userId && <p>User ID: {event.userId}</p>}
                          {event.actionTaken && <p className="text-blue-600">Action: {event.actionTaken}</p>}
                        </div>
                        {event.details && Object.keys(event.details).length > 0 && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-xs text-gray-500 hover:text-gray-700">View Details</summary>
                            <pre className="mt-2 overflow-x-auto rounded bg-gray-100 p-2 text-xs">{JSON.stringify(event.details, null, 2)}</pre>
                          </details>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 xl:justify-end">
                        {event.resolved ? (
                          <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">Resolved</span>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => handleResolve(event)} disabled={!!actionLoading}>Resolve</Button>
                        )}
                        {event.ipAddress && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => copyIp(event.ipAddress)}>
                              <Copy className="mr-1 h-3 w-3" /> Copy IP
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => filterByIp(event.ipAddress)}>Same IP</Button>
                            {!event.resolved && (
                              <Button size="sm" variant="destructive" onClick={() => handleBlockIp(event)} disabled={!!actionLoading}>
                                <Ban className="mr-1 h-3 w-3" /> Block
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => handleWhitelistIp(event)} disabled={!!actionLoading}>
                              <ShieldCheck className="mr-1 h-3 w-3" /> Whitelist
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {total > 20 && (
                <div className="flex items-center justify-between border-t p-4">
                  <p className="text-sm text-gray-500">Showing {(page - 1) * 20 + 1} - {Math.min(page * 20, total)} of {total}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                    <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

export default function SecurityEventsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <EventsContent />
    </Suspense>
  );
}
