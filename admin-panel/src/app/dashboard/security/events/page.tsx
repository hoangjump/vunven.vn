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
  Filter,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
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
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [resolvedFilter, setResolvedFilter] = useState<ResolvedFilter>('all');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchEvents();
  }, [isAuthenticated, router, page, severityFilter, resolvedFilter]);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (severityFilter !== 'all') params.severity = severityFilter;
      if (resolvedFilter === 'resolved') params.resolved = true;
      if (resolvedFilter === 'unresolved') params.resolved = false;

      const response = await securityService.getEvents(params);
      setEvents(response.events || []);
      setTotal(response.total);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  }, [page, severityFilter, resolvedFilter]);

  const handleResolve = async (id: number) => {
    try {
      await securityService.resolveEvent(id);
      fetchEvents();
    } catch (error) {
      console.error('Failed to resolve event:', error);
    }
  };

  const filteredEvents = events.filter(event =>
    event.eventType.toLowerCase().includes(search.toLowerCase()) ||
    event.ipAddress?.includes(search)
  );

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
      <div className="min-h-screen">
        {/* Page Header */}
        <div className="mb-6">
          <Link href="/dashboard/security" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-3">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Security Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Security Events Log</h1>
              <p className="text-gray-500 text-sm">View and manage all security events</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by event type or IP..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Severity Filter */}
            <select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value as SeverityFilter);
                setPage(1);
              }}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            {/* Resolved Filter */}
            <select
              value={resolvedFilter}
              onChange={(e) => {
                setResolvedFilter(e.target.value as ResolvedFilter);
                setPage(1);
              }}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="all">All Status</option>
              <option value="unresolved">Unresolved</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* Events List */}
        <div className="bg-white rounded-xl border">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No security events found</p>
            </div>
          ) : (
            <>
              <div className="divide-y">
                {filteredEvents.map((event) => (
                  <div key={event.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-start gap-4">
                      {/* Severity Icon */}
                      <div className={`p-2 rounded-full ${severityColors[event.severity]}`}>
                        {severityIcons[event.severity]}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium text-gray-900 capitalize">
                            {event.eventType.replace(/_/g, ' ')}
                          </p>
                          <span className="text-xs text-gray-500">
                            {new Date(event.createdAt).toLocaleString('vi-VN')}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                          {event.ipAddress && (
                            <p>IP: <span className="font-mono">{event.ipAddress}</span></p>
                          )}
                          {event.userId && <p>User ID: {event.userId}</p>}
                          {event.actionTaken && (
                            <p className="text-blue-600">Action: {event.actionTaken}</p>
                          )}
                        </div>

                        {event.details && Object.keys(event.details).length > 0 && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                              View Details
                            </summary>
                            <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                              {JSON.stringify(event.details, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2">
                        {event.resolved ? (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            Resolved
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResolve(event.id)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {total > 20 && (
                <div className="p-4 border-t flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Showing {(page - 1) * 20 + 1} - {Math.min(page * 20, total)} of {total}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page === 1}
                      onClick={() => setPage(p => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page * 20 >= total}
                      onClick={() => setPage(p => p + 1)}
                    >
                      Next
                    </Button>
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
