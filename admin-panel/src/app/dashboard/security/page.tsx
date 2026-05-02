'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { securityService, SecurityMetrics, SecurityEvent } from '@/lib/api';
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
} from 'lucide-react';
import Link from 'next/link';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  );
}

function SecurityContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null);
  const [recentEvents, setRecentEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    fetchData();
    // Refresh metrics every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, router]);

  const fetchData = useCallback(async () => {
    try {
      const [metricsData, eventsData] = await Promise.all([
        securityService.getMetrics(),
        securityService.getThreatFeed(5),
      ]);
      setMetrics(metricsData);
      setRecentEvents(eventsData);
    } catch (error) {
      console.error('Failed to fetch security data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  if (!isAuthenticated) return null;

  const severityColors: Record<string, string> = {
    low: 'bg-gray-100 text-gray-700 border-gray-300',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    high: 'bg-orange-100 text-orange-700 border-orange-300',
    critical: 'bg-red-100 text-red-700 border-red-300',
  };

  const severityIcons: Record<string, React.ReactNode> = {
    low: <Activity className="h-4 w-4" />,
    medium: <Clock className="h-4 w-4" />,
    high: <AlertTriangle className="h-4 w-4" />,
    critical: <Shield className="h-4 w-4" />,
  };

  return (
    <AdminLayout>
      <div className="min-h-screen">
        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <Shield className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Security Dashboard</h1>
              <p className="text-gray-500 text-sm">Monitor and manage security events</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {/* Active Threats */}
              <Link href="/dashboard/security?tab=alerts" className="bg-white rounded-xl border p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Active Threats</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.activeThreats || 0}</p>
                  </div>
                  <div className={`p-3 rounded-full ${metrics?.activeThreats ? 'bg-red-100' : 'bg-green-100'}`}>
                    <AlertTriangle className={`h-6 w-6 ${metrics?.activeThreats ? 'text-red-600' : 'text-green-600'}`} />
                  </div>
                </div>
              </Link>

              {/* Blocked IPs */}
              <Link href="/dashboard/security/ip-management" className="bg-white rounded-xl border p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Blocked IPs</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.blockedIPs || 0}</p>
                  </div>
                  <div className="p-3 bg-gray-100 rounded-full">
                    <Ban className="h-6 w-6 text-gray-600" />
                  </div>
                </div>
              </Link>

              {/* Today's Events */}
              <Link href="/dashboard/security/events" className="bg-white rounded-xl border p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Today&apos;s Events</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.todayEvents || 0}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Activity className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </Link>

              {/* Failed Logins (24h) */}
              <div className="bg-white rounded-xl border p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Failed Logins (24h)</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.failedLogins24h || 0}</p>
                  </div>
                  <div className={`p-3 rounded-full ${(metrics?.failedLogins24h ?? 0) > 10 ? 'bg-orange-100' : 'bg-green-100'}`}>
                    <Lock className={`h-6 w-6 ${(metrics?.failedLogins24h ?? 0) > 10 ? 'text-orange-600' : 'text-green-600'}`} />
                  </div>
                </div>
              </div>

              {/* MFA Enabled Admins */}
              <Link href="/dashboard/settings?tab=security" className="bg-white rounded-xl border p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">MFA Enabled</p>
                    <p className="text-3xl font-bold text-gray-900">{metrics?.mfaEnabledAdmins || 0}</p>
                  </div>
                  <div className={`p-3 rounded-full ${metrics?.mfaEnabledAdmins ? 'bg-green-100' : 'bg-gray-100'}`}>
                    <CheckCircle className={`h-6 w-6 ${metrics?.mfaEnabledAdmins ? 'text-green-600' : 'text-gray-600'}`} />
                  </div>
                </div>
              </Link>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl border p-5">
                <p className="text-sm text-gray-500 mb-3">Quick Actions</p>
                <div className="space-y-2">
                  <Link
                    href="/dashboard/settings?tab=security"
                    className="flex items-center justify-between text-sm text-blue-600 hover:text-blue-700"
                  >
                    <span>Setup MFA</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/security/ip-management"
                    className="flex items-center justify-between text-sm text-blue-600 hover:text-blue-700"
                  >
                    <span>Manage IPs</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Recent Events */}
            <div className="bg-white rounded-xl border">
              <div className="p-5 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Recent Security Events</h2>
                <Link href="/dashboard/security/events" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
                  View All <Eye className="h-4 w-4" />
                </Link>
              </div>
              <div className="divide-y">
                {recentEvents.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No security events recorded</p>
                  </div>
                ) : (
                  recentEvents.map((event) => (
                    <div key={event.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-full ${severityColors[event.severity]}`}>
                          {severityIcons[event.severity]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium text-gray-900 capitalize">{event.eventType.replace(/_/g, ' ')}</p>
                            <span className="text-xs text-gray-500">
                              {new Date(event.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          {event.ipAddress && (
                            <p className="text-sm text-gray-600">IP: {event.ipAddress}</p>
                          )}
                          {event.actionTaken && (
                            <p className="text-sm text-blue-600 mt-1">Action: {event.actionTaken}</p>
                          )}
                        </div>
                        {event.resolved && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Resolved</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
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
