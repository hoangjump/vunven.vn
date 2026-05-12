'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { securityService, IpWhitelist, IpBlacklist } from '@/lib/api';
import {
  Shield,
  Ban,
  Plus,
  Trash2,
  ArrowLeft,
  Check,
  AlertTriangle,
  Search,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  );
}

function isValidIpOrCidr(value: string, allowCidr = true) {
  const trimmed = value.trim();
  if (!trimmed) return false;

  const cidrParts = trimmed.split('/');
  if (cidrParts.length > 2 || (!allowCidr && cidrParts.length > 1)) return false;

  const ip = cidrParts[0];
  const cidr = cidrParts[1];
  const ipv4Parts = ip.split('.');
  const validIpv4 = ipv4Parts.length === 4 && ipv4Parts.every((part) => {
    if (!/^\d+$/.test(part)) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
  const validIpv6 = ip.includes(':') && /^[0-9a-fA-F:]+$/.test(ip);
  if (!validIpv4 && !validIpv6) return false;
  if (!cidr) return true;

  if (!/^\d+$/.test(cidr)) return false;
  const prefix = Number(cidr);
  return validIpv4 ? prefix >= 0 && prefix <= 32 : prefix >= 0 && prefix <= 128;
}

function IPManagementContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [tab, setTab] = useState<'whitelist' | 'blacklist'>('whitelist');
  const [whitelist, setWhitelist] = useState<IpWhitelist[]>([]);
  const [blacklist, setBlacklist] = useState<IpBlacklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [showAddWhitelist, setShowAddWhitelist] = useState(false);
  const [showAddBlacklist, setShowAddBlacklist] = useState(false);
  const [newIp, setNewIp] = useState('');
  const [newCidr, setNewCidr] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newReason, setNewReason] = useState('');
  const [newThreatType, setNewThreatType] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [isAuthenticated, router]);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [whitelistData, blacklistData] = await Promise.all([
        securityService.getWhitelist(),
        securityService.getBlacklist(),
      ]);
      setWhitelist(whitelistData);
      setBlacklist(blacklistData);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được danh sách IP');
    } finally {
      setLoading(false);
    }
  }, []);

  const resetForm = () => {
    setNewIp('');
    setNewCidr('');
    setNewDescription('');
    setNewReason('');
    setNewThreatType('');
  };

  const runAction = async (action: () => Promise<void>, successMessage: string) => {
    setActionLoading(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(successMessage);
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Thao tác IP thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddToWhitelist = async () => {
    const ipAddress = newIp.trim();
    const cidr = newCidr.trim();
    const description = newDescription.trim();
    if (!isValidIpOrCidr(ipAddress, false)) {
      setError('IP whitelist không hợp lệ.');
      return;
    }
    if (cidr && !isValidIpOrCidr(cidr, true)) {
      setError('CIDR whitelist không hợp lệ.');
      return;
    }
    if (!description) {
      setError('Whitelist cần ghi chú để audit false-positive/known-safe IP.');
      return;
    }
    if (!window.confirm(`Whitelist ${cidr || ipAddress}? IP/range này có thể bypass một phần bảo vệ. Chỉ tiếp tục nếu đây là nguồn known-safe.`)) return;

    await runAction(async () => {
      await securityService.addToWhitelist({
        ipAddress,
        cidr: cidr || undefined,
        description,
      });
      setShowAddWhitelist(false);
      resetForm();
    }, `Đã whitelist ${cidr || ipAddress}.`);
  };

  const handleAddToBlacklist = async () => {
    const ipAddress = newIp.trim();
    const cidr = newCidr.trim();
    const reason = newReason.trim();
    if (!isValidIpOrCidr(ipAddress, false)) {
      setError('IP blacklist không hợp lệ.');
      return;
    }
    if (cidr && !isValidIpOrCidr(cidr, true)) {
      setError('CIDR blacklist không hợp lệ.');
      return;
    }
    if (!reason) {
      setError('Block IP bắt buộc có reason để audit.');
      return;
    }
    if (!window.confirm(`Block ${cidr || ipAddress}? Traffic từ nguồn này sẽ bị chặn.`)) return;

    await runAction(async () => {
      await securityService.addToBlacklist({
        ipAddress,
        cidr: cidr || undefined,
        reason,
        threatType: newThreatType || 'manual',
      });
      setShowAddBlacklist(false);
      resetForm();
    }, `Đã block ${cidr || ipAddress}.`);
  };

  const handleRemoveFromWhitelist = async (ipAddress: string) => {
    if (!confirm(`Remove ${ipAddress} from whitelist? IP này sẽ không còn được bypass security checks.`)) return;
    await runAction(async () => {
      await securityService.removeFromWhitelist(ipAddress);
    }, `Đã remove ${ipAddress} khỏi whitelist.`);
  };

  const handleRemoveFromBlacklist = async (ipAddress: string) => {
    const reason = window.prompt(`Lý do unblock IP ${ipAddress}?`, 'False-positive hoặc threat đã hết');
    if (!reason) return;
    await runAction(async () => {
      await securityService.removeFromBlacklist(ipAddress);
    }, `Đã unblock ${ipAddress}.`);
  };

  const normalize = (value?: string | null) => (value || '').toLowerCase();
  const now = Date.now();
  const filteredWhitelist = whitelist.filter((item) => {
    const matchesSearch = [item.ipAddress, item.cidr, item.description]
      .some((value) => normalize(value).includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'active' && item.isActive)
      || (statusFilter === 'inactive' && !item.isActive)
      || statusFilter === 'expired';
    return matchesSearch && matchesStatus;
  });
  const filteredBlacklist = blacklist.filter((item) => {
    const expiresAt = item.expiresAt ? new Date(item.expiresAt).getTime() : null;
    const isExpired = expiresAt !== null && expiresAt < now;
    const matchesSearch = [item.ipAddress, item.cidr, item.reason, item.threatType]
      .some((value) => normalize(value).includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'active' && item.isActive && !isExpired)
      || (statusFilter === 'inactive' && !item.isActive)
      || (statusFilter === 'expired' && isExpired);
    return matchesSearch && matchesStatus;
  });

  if (!isAuthenticated) return null;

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
            <div className="p-2 bg-gray-100 rounded-lg">
              <Shield className="h-6 w-6 text-gray-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">IP Management</h1>
              <p className="text-gray-500 text-sm">Quản lý whitelist/blacklist IP với reason, audit note và filter vận hành.</p>
            </div>
          </div>
        </div>

        {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <p>Whitelist là thao tác nhạy cảm vì có thể bỏ qua block/rate-limit. Chỉ whitelist IP/range known-safe và luôn ghi chú lý do.</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl border mb-6">
          <div className="flex">
            <button
              onClick={() => setTab('whitelist')}
              className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-all ${
                tab === 'whitelist'
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : 'border-transparent text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Check className="h-5 w-5" />
              <span className="font-medium">Whitelist ({whitelist.length})</span>
            </button>
            <button
              onClick={() => setTab('blacklist')}
              className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-all ${
                tab === 'blacklist'
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-transparent text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Ban className="h-5 w-5" />
              <span className="font-medium">Blacklist ({blacklist.length})</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-xl border">
          {/* Header */}
          <div className="space-y-4 border-b p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-semibold text-gray-900">
                  {tab === 'whitelist' ? 'Allowed IPs' : 'Blocked IPs'}
                </h2>
                <p className="text-sm text-gray-500">
                  {tab === 'whitelist' ? 'Known-safe IP/range đang được cho phép.' : 'Nguồn traffic đang bị chặn hoặc đã hết hạn block.'}
                </p>
              </div>
              {tab === 'whitelist' ? (
                <Button onClick={() => { resetForm(); setShowAddWhitelist(true); }} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add to Whitelist
                </Button>
              ) : (
                <Button onClick={() => { resetForm(); setShowAddBlacklist(true); }} size="sm" variant="destructive">
                  <Plus className="h-4 w-4 mr-1" />
                  Add to Blacklist
                </Button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-[1fr_180px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input placeholder="Search IP, CIDR, reason, threat type..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-lg border px-3 py-2 text-sm">
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>

          {/* List */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="divide-y">
              {tab === 'whitelist' ? (
                filteredWhitelist.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Check className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No whitelist IP matched</p>
                  </div>
                ) : (
                  filteredWhitelist.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 font-mono">{item.ipAddress}</p>
                          {item.cidr && <p className="text-sm text-gray-500">CIDR: {item.cidr}</p>}
                          {item.description && <p className="text-sm text-gray-600">Note: {item.description}</p>}
                          <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-400">
                            <span>Added: {new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                            {item.createdBy && <span>Created by: admin #{item.createdBy}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.isActive ? (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Active</span>
                          ) : (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">Inactive</span>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveFromWhitelist(item.ipAddress)}
                            disabled={actionLoading}
                            title="Remove from whitelist"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )
              ) : (
                filteredBlacklist.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Ban className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No blacklist IP matched</p>
                  </div>
                ) : (
                  filteredBlacklist.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 font-mono">{item.ipAddress}</p>
                          {item.cidr && <p className="text-sm text-gray-500">CIDR: {item.cidr}</p>}
                          {item.reason && <p className="text-sm text-gray-600">Reason: {item.reason}</p>}
                          {item.threatType && (
                            <p className="text-sm text-red-600">Threat: {item.threatType}</p>
                          )}
                          {item.expiresAt && (
                            <p className="flex items-center gap-1 text-xs text-gray-500">
                              <Clock className="h-3 w-3" /> Expires: {new Date(item.expiresAt).toLocaleString('vi-VN')}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-400">
                            <span>Added: {new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                            {item.createdBy && <span>Created by: admin #{item.createdBy}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.isActive ? (
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">Blocked</span>
                          ) : (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">Inactive</span>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveFromBlacklist(item.ipAddress)}
                            disabled={actionLoading}
                            title="Unblock IP"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          )}
        </div>

        {/* Add Whitelist Dialog */}
        {showAddWhitelist && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-2">Add IP to Whitelist</h3>
              <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Whitelist chỉ dành cho IP/range known-safe. Bắt buộc ghi chú để audit sau này.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">IP Address *</label>
                  <Input
                    placeholder="e.g., 192.168.1.1"
                    value={newIp}
                    onChange={(e) => setNewIp(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CIDR (optional)</label>
                  <Input
                    placeholder="e.g., 192.168.1.0/24"
                    value={newCidr}
                    onChange={(e) => setNewCidr(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <Input
                    placeholder="e.g., Office network"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <Button onClick={handleAddToWhitelist} disabled={actionLoading} className="flex-1">Add</Button>
                <Button variant="outline" onClick={() => { setShowAddWhitelist(false); resetForm(); }} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Add Blacklist Dialog */}
        {showAddBlacklist && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-2">Add IP to Blacklist</h3>
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Block IP sẽ ảnh hưởng traffic thật. Reason là bắt buộc để điều tra/audit.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">IP Address *</label>
                  <Input
                    placeholder="e.g., 192.168.1.100"
                    value={newIp}
                    onChange={(e) => setNewIp(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CIDR (optional)</label>
                  <Input
                    placeholder="e.g., 192.168.1.0/24"
                    value={newCidr}
                    onChange={(e) => setNewCidr(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                  <Input
                    placeholder="e.g., Brute force attack"
                    value={newReason}
                    onChange={(e) => setNewReason(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Threat Type</label>
                  <select
                    value={newThreatType}
                    onChange={(e) => setNewThreatType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">Select type...</option>
                    <option value="brute_force">Brute Force</option>
                    <option value="sql_injection">SQL Injection</option>
                    <option value="xss">XSS Attempt</option>
                    <option value="malicious">Malicious Activity</option>
                    <option value="manual">Manual Block</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <Button variant="destructive" onClick={handleAddToBlacklist} disabled={actionLoading} className="flex-1">
                  Block IP
                </Button>
                <Button variant="outline" onClick={() => { setShowAddBlacklist(false); resetForm(); }} className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function IPManagementPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <IPManagementContent />
    </Suspense>
  );
}
