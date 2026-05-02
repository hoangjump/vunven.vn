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
  X,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  );
}

function IPManagementContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [tab, setTab] = useState<'whitelist' | 'blacklist'>('whitelist');
  const [whitelist, setWhitelist] = useState<IpWhitelist[]>([]);
  const [blacklist, setBlacklist] = useState<IpBlacklist[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog states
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
      const [whitelistData, blacklistData] = await Promise.all([
        securityService.getWhitelist(),
        securityService.getBlacklist(),
      ]);
      setWhitelist(whitelistData);
      setBlacklist(blacklistData);
    } catch (error) {
      console.error('Failed to fetch IP lists:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAddToWhitelist = async () => {
    if (!newIp) return;
    try {
      await securityService.addToWhitelist({
        ipAddress: newIp,
        cidr: newCidr || undefined,
        description: newDescription || undefined,
      });
      setShowAddWhitelist(false);
      setNewIp('');
      setNewCidr('');
      setNewDescription('');
      fetchData();
    } catch (error) {
      console.error('Failed to add to whitelist:', error);
      alert('Failed to add IP to whitelist');
    }
  };

  const handleAddToBlacklist = async () => {
    if (!newIp) return;
    try {
      await securityService.addToBlacklist({
        ipAddress: newIp,
        cidr: newCidr || undefined,
        reason: newReason || undefined,
        threatType: newThreatType || undefined,
      });
      setShowAddBlacklist(false);
      setNewIp('');
      setNewCidr('');
      setNewReason('');
      setNewThreatType('');
      fetchData();
    } catch (error) {
      console.error('Failed to add to blacklist:', error);
      alert('Failed to add IP to blacklist');
    }
  };

  const handleRemoveFromWhitelist = async (id: number) => {
    if (!confirm('Remove this IP from whitelist?')) return;
    try {
      await securityService.removeFromWhitelist(id);
      fetchData();
    } catch (error) {
      console.error('Failed to remove from whitelist:', error);
    }
  };

  const handleRemoveFromBlacklist = async (id: number) => {
    if (!confirm('Remove this IP from blacklist?')) return;
    try {
      await securityService.removeFromBlacklist(id);
      fetchData();
    } catch (error) {
      console.error('Failed to remove from blacklist:', error);
    }
  };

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
              <p className="text-gray-500 text-sm">Manage IP whitelist and blacklist</p>
            </div>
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
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              {tab === 'whitelist' ? 'Allowed IPs' : 'Blocked IPs'}
            </h2>
            {tab === 'whitelist' ? (
              <Button onClick={() => setShowAddWhitelist(true)} size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add to Whitelist
              </Button>
            ) : (
              <Button onClick={() => setShowAddBlacklist(true)} size="sm" variant="destructive">
                <Plus className="h-4 w-4 mr-1" />
                Add to Blacklist
              </Button>
            )}
          </div>

          {/* List */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="divide-y">
              {tab === 'whitelist' ? (
                whitelist.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Check className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No IPs in whitelist</p>
                  </div>
                ) : (
                  whitelist.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 font-mono">{item.ipAddress}</p>
                          {item.cidr && <p className="text-sm text-gray-500">CIDR: {item.cidr}</p>}
                          {item.description && <p className="text-sm text-gray-600">{item.description}</p>}
                          <p className="text-xs text-gray-400 mt-1">
                            Added: {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </p>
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
                            onClick={() => handleRemoveFromWhitelist(item.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )
              ) : (
                blacklist.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Ban className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No IPs in blacklist</p>
                  </div>
                ) : (
                  blacklist.map((item) => (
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
                            <p className="text-xs text-gray-500">
                              Expires: {new Date(item.expiresAt).toLocaleString('vi-VN')}
                            </p>
                          )}
                          <p className="text-xs text-gray-400 mt-1">
                            Added: {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </p>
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
                            onClick={() => handleRemoveFromBlacklist(item.id)}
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
              <h3 className="text-lg font-semibold mb-4">Add IP to Whitelist</h3>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <Input
                    placeholder="e.g., Office network"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <Button onClick={handleAddToWhitelist} className="flex-1">Add</Button>
                <Button variant="outline" onClick={() => setShowAddWhitelist(false)} className="flex-1">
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
              <h3 className="text-lg font-semibold mb-4">Add IP to Blacklist</h3>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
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
                <Button variant="destructive" onClick={handleAddToBlacklist} className="flex-1">
                  Block IP
                </Button>
                <Button variant="outline" onClick={() => setShowAddBlacklist(false)} className="flex-1">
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
