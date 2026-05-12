'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { RefreshCw, Plus, Link2, Store, CheckCircle2 } from 'lucide-react';
import { CampaignLinksManager } from '@/app/dashboard/accesstrade/CampaignLinksManager';

type AccessTradePlatformCode = 'lazada' | 'tiktokshop' | 'tiki';

interface AccessTradePlatformMapping {
  id?: number;
  configId?: number;
  platformCode: AccessTradePlatformCode;
  displayName: string;
  isActive: boolean;
  defaultCampaignId?: string | null;
  defaultRegionCode?: string | null;
}

interface AccessTradeConfig {
  id: number;
  region: string;
  displayName: string;
  isActive: boolean;
  verificationStatus: string;
  verifiedAt?: string;
  hasAccessKey: boolean;
  hasSecretKey: boolean;
  hasPublisherId: boolean;
  hasWebsiteId: boolean;
  subId1Label?: string;
  subId2Label?: string;
  subId3Label?: string;
  defaultCommissionRate: number;
  cashbackMinPercentage: number;
  cashbackMaxPercentage: number;
  cashbackWeightFactor: number;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  lastSyncAt?: string;
  lastSyncStatus?: string;
  lastSyncError?: string;
  lastSyncCount?: number;
  platformMappings?: AccessTradePlatformMapping[];
}

interface AccessTradeFormData {
  region: string;
  displayName: string;
  accessKey?: string;
  secretKey?: string;
  publisherId?: string;
  websiteId?: string;
  subId1Label?: string;
  subId2Label?: string;
  subId3Label?: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  isActive: boolean;
  platformMappings: AccessTradePlatformMapping[];
}

const regionOptions = [
  { value: 'vn', label: 'Vietnam' },
  { value: 'th', label: 'Thailand' },
  { value: 'id', label: 'Indonesia' },
  { value: 'my', label: 'Malaysia' },
  { value: 'sg', label: 'Singapore' },
];

const platformOptions: { code: AccessTradePlatformCode; label: string; hint: string; needsCampaignId: boolean }[] = [
  { code: 'lazada', label: 'Lazada', hint: 'Tạo tracking link qua campaign AccessTrade', needsCampaignId: true },
  { code: 'tiktokshop', label: 'TikTok Shop', hint: 'Dùng TikTok Shop API v2, không cần campaign ID', needsCampaignId: false },
  { code: 'tiki', label: 'Tiki', hint: 'Tạo tracking link qua campaign AccessTrade', needsCampaignId: true },
];

function defaultPlatformMappings(region = 'vn'): AccessTradePlatformMapping[] {
  return platformOptions.map((platform) => ({
    platformCode: platform.code,
    displayName: platform.label,
    isActive: platform.code !== 'tiki',
    defaultCampaignId: '',
    defaultRegionCode: region,
  }));
}

export default function AccessTradeSettings() {
  const [activeView, setActiveView] = useState<'configs' | 'campaign-links'>('configs');
  const [configs, setConfigs] = useState<AccessTradeConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<AccessTradeFormData>({
    region: 'vn',
    displayName: 'AccessTrade Vietnam',
    autoSyncEnabled: false,
    syncIntervalMinutes: 60,
    isActive: true,
    platformMappings: defaultPlatformMappings('vn'),
  });
  const [syncing, setSyncing] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<number | null>(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/accesstrade/configs');
      setConfigs(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to fetch AccessTrade configs:', error);
      setConfigs([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      region: 'vn',
      displayName: 'AccessTrade Vietnam',
      autoSyncEnabled: false,
      syncIntervalMinutes: 60,
      isActive: true,
      platformMappings: defaultPlatformMappings('vn'),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      platformMappings: formData.platformMappings.map((mapping) => ({
        platformCode: mapping.platformCode,
        displayName: mapping.displayName,
        isActive: mapping.isActive,
        defaultCampaignId: mapping.defaultCampaignId || undefined,
        defaultRegionCode: mapping.defaultRegionCode || formData.region,
      })),
    };

    try {
      if (editingId) {
        await api.put(`/admin/accesstrade/config/${editingId}`, payload);
      } else {
        await api.post('/admin/accesstrade/config', payload);
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchConfigs();
    } catch (error) {
      console.error('Failed to save config:', error);
    }
  };

  const handleEdit = (config: AccessTradeConfig) => {
    const mappings = config.platformMappings?.length
      ? platformOptions.map((platform) => {
          const existing = config.platformMappings?.find((mapping) => mapping.platformCode === platform.code);
          return existing || {
            platformCode: platform.code,
            displayName: platform.label,
            isActive: false,
            defaultCampaignId: '',
            defaultRegionCode: config.region,
          };
        })
      : defaultPlatformMappings(config.region);

    setFormData({
      region: config.region,
      displayName: config.displayName,
      subId1Label: config.subId1Label,
      subId2Label: config.subId2Label,
      subId3Label: config.subId3Label,
      autoSyncEnabled: config.autoSyncEnabled,
      syncIntervalMinutes: config.syncIntervalMinutes,
      isActive: config.isActive,
      platformMappings: mappings,
    });
    setEditingId(config.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa AccessTrade account này?')) return;
    try {
      await api.delete(`/admin/accesstrade/config/${id}`);
      fetchConfigs();
    } catch (error) {
      console.error('Failed to delete config:', error);
    }
  };

  const handleVerify = async (id: number) => {
    setVerifying(id);
    try {
      const response = await api.post(`/admin/accesstrade/config/${id}/verify`);
      alert(response.data.message);
      fetchConfigs();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Verification failed');
    } finally {
      setVerifying(null);
    }
  };

  const handleSync = async (region: string) => {
    setSyncing(region);
    try {
      const response = await api.post(`/admin/accesstrade/config/${region}/sync`);
      alert(response.data.message || 'Sync thành công!');
      fetchConfigs();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Sync failed');
    } finally {
      setSyncing(null);
    }
  };

  const updatePlatformMapping = (
    platformCode: AccessTradePlatformCode,
    updates: Partial<AccessTradePlatformMapping>,
  ) => {
    setFormData((current) => ({
      ...current,
      platformMappings: current.platformMappings.map((mapping) =>
        mapping.platformCode === platformCode ? { ...mapping, ...updates } : mapping,
      ),
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Link2 className="h-6 w-6 text-green-600" />
              AccessTrade Affiliate
            </h2>
            <p className="text-gray-500 text-sm mt-1">Mỗi API account có thể quản lý Lazada, TikTok Shop và Tiki</p>
          </div>
          {activeView === 'configs' && (
            <div className="flex gap-2">
              <button
                onClick={fetchConfigs}
                disabled={loading}
                className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => {
                  resetForm();
                  setEditingId(null);
                  setShowForm(true);
                }}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
              >
                <Plus className="h-4 w-4" />
                Thêm API Account
              </button>
            </div>
          )}
        </div>

        <div className="inline-flex rounded-xl bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => setActiveView('configs')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeView === 'configs'
                ? 'bg-white text-green-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            API Accounts
          </button>
          <button
            type="button"
            onClick={() => setActiveView('campaign-links')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeView === 'campaign-links'
                ? 'bg-white text-green-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Campaign Links
          </button>
        </div>
      </div>

      {activeView === 'configs' ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {configs.map((config) => {
              const activeChannels = config.platformMappings?.filter((mapping) => mapping.isActive) || [];
              return (
                <div key={config.id} className="bg-white rounded-xl border p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Store className="h-5 w-5 text-green-700" />
                      </div>
                      <div>
                        <h3 className="font-bold">{config.displayName}</h3>
                        <p className="text-gray-500 text-xs">Default market: {config.region.toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        config.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {config.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        config.verificationStatus === 'verified'
                          ? 'bg-blue-100 text-blue-700'
                          : config.verificationStatus === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {config.verificationStatus === 'verified' ? 'Verified' : config.verificationStatus}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-blue-50 border border-blue-100 p-3 text-sm text-blue-800">
                    AccessTrade trả commission thực tế theo từng sàn/đơn hàng. Hệ thống chỉ dùng cấu hình rank để chia phần hoàn cho user sau khi đơn được duyệt.
                  </div>

                  <div className="rounded-lg bg-green-50 border border-green-100 p-3">
                    <p className="text-xs font-semibold text-green-800 mb-2">Channels managed by this API account</p>
                    <div className="flex flex-wrap gap-2">
                      {(config.platformMappings || []).map((mapping) => (
                        <span
                          key={`${config.id}-${mapping.platformCode}`}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                            mapping.isActive
                              ? 'bg-white text-green-700 border border-green-200'
                              : 'bg-gray-100 text-gray-500 border border-gray-200'
                          }`}
                        >
                          {mapping.isActive && <CheckCircle2 className="h-3 w-3" />}
                          {mapping.displayName}
                        </span>
                      ))}
                      {activeChannels.length === 0 && <span className="text-xs text-gray-500">Chưa bật channel nào</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className={`px-2 py-0.5 rounded text-xs ${config.hasAccessKey ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      Access Key {config.hasAccessKey ? '✓' : '✗'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700">
                      Rank config chia hoàn cho user
                    </span>
                  </div>

                  {config.lastSyncAt && (
                    <div className="p-2 bg-gray-50 rounded-lg text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Lần sync cuối:</span>
                        <span>{new Date(config.lastSyncAt).toLocaleString('vi-VN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Trạng thái:</span>
                        <span className={config.lastSyncStatus === 'success' ? 'text-green-600' : 'text-red-600'}>
                          {config.lastSyncStatus} ({config.lastSyncCount} records)
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-3 border-t">
                    <button
                      onClick={() => handleVerify(config.id)}
                      disabled={verifying === config.id}
                      className="flex-1 px-2 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 disabled:opacity-50 text-xs font-medium"
                    >
                      {verifying === config.id ? '...' : 'Xác thực'}
                    </button>
                    <button
                      onClick={() => handleSync(config.region)}
                      disabled={syncing === config.region}
                      className="flex-1 px-2 py-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 disabled:opacity-50 text-xs font-medium"
                    >
                      {syncing === config.region ? 'Đang sync...' : 'Sync'}
                    </button>
                    <button onClick={() => handleEdit(config)} className="px-2 py-1.5 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 text-xs">
                      Sửa
                    </button>
                    <button onClick={() => handleDelete(config.id)} className="px-2 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-xs">
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}

            {configs.length === 0 && (
              <div className="col-span-2 text-center py-12 bg-white rounded-xl border">
                <p className="text-gray-500">Chưa có AccessTrade API account nào</p>
                <button onClick={() => setShowForm(true)} className="mt-4 text-green-600 hover:underline">
                  Thêm account đầu tiên
                </button>
              </div>
            )}
          </div>

          {showForm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl p-5 w-full max-w-2xl max-h-[85vh] overflow-y-auto">
                <h2 className="text-lg font-bold mb-1">{editingId ? 'Chỉnh sửa API Account' : 'Thêm AccessTrade API Account'}</h2>
                <p className="text-sm text-gray-500 mb-4">Một account có thể bật nhiều channel như Lazada, TikTok Shop và Tiki.</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Default market</label>
                      <select
                        value={formData.region}
                        onChange={(e) => {
                          const region = e.target.value;
                          setFormData({
                            ...formData,
                            region,
                            displayName: `AccessTrade ${regionOptions.find((r) => r.value === region)?.label}`,
                            platformMappings: formData.platformMappings.map((mapping) => ({
                              ...mapping,
                              defaultRegionCode: mapping.defaultRegionCode || region,
                            })),
                          });
                        }}
                        className="w-full border rounded-lg px-3 py-2 text-sm"
                        disabled={!!editingId}
                      >
                        {regionOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Account name</label>
                      <input type="text" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h3 className="font-medium text-sm mb-2">API Credentials</h3>
                    <p className="text-xs text-gray-500 mb-3">Theo tài liệu AccessTrade hiện tại chỉ cần AT API Key. Các field khác để trống nếu tài khoản không cung cấp.</p>
                    <input type="password" value={formData.accessKey || ''} onChange={(e) => setFormData({ ...formData, accessKey: e.target.value })} placeholder={editingId ? 'AT API Key (không đổi nếu để trống)' : 'AT API Key'} className="w-full border rounded-lg px-3 py-2 text-sm" required={!editingId} />
                  </div>

                  <div className="border-t pt-4">
                    <h3 className="font-medium text-sm mb-3">Channels</h3>
                    <div className="space-y-3">
                      {platformOptions.map((platform) => {
                        const mapping = formData.platformMappings.find((item) => item.platformCode === platform.code);
                        if (!mapping) return null;
                        return (
                          <div key={platform.code} className="rounded-lg border p-3 space-y-3">
                            <label className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={mapping.isActive}
                                onChange={(e) => updatePlatformMapping(platform.code, { isActive: e.target.checked })}
                                className="mt-1 rounded"
                              />
                              <span>
                                <span className="block text-sm font-semibold text-gray-900">{platform.label}</span>
                                <span className="block text-xs text-gray-500">{platform.hint}</span>
                              </span>
                            </label>
                            <div className={platform.needsCampaignId ? 'grid grid-cols-2 gap-3' : ''}>
                              <input
                                type="text"
                                value={mapping.displayName}
                                onChange={(e) => updatePlatformMapping(platform.code, { displayName: e.target.value })}
                                className="w-full border rounded-lg px-3 py-2 text-sm"
                                placeholder="Display name"
                              />
                              {platform.needsCampaignId && (
                                <input
                                  type="text"
                                  value={mapping.defaultCampaignId || ''}
                                  onChange={(e) => updatePlatformMapping(platform.code, { defaultCampaignId: e.target.value })}
                                  className="w-full border rounded-lg px-3 py-2 text-sm"
                                  placeholder="Default campaign ID nếu có"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h3 className="font-medium text-sm mb-3">Sync</h3>
                    <div className="space-y-3">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={formData.autoSyncEnabled} onChange={(e) => setFormData({ ...formData, autoSyncEnabled: e.target.checked })} className="rounded" />
                        <span className="text-sm">Auto sync</span>
                      </label>
                      {formData.autoSyncEnabled && (
                        <select value={formData.syncIntervalMinutes} onChange={(e) => setFormData({ ...formData, syncIntervalMinutes: parseInt(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm">
                          <option value={15}>15 phút</option>
                          <option value={30}>30 phút</option>
                          <option value={60}>1 giờ</option>
                          <option value={120}>2 giờ</option>
                          <option value={360}>6 giờ</option>
                          <option value={720}>12 giờ</option>
                          <option value={1440}>24 giờ</option>
                        </select>
                      )}
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="rounded" />
                        <span className="text-sm">Kích hoạt account</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t">
                    <button type="button" onClick={() => { setShowForm(false); setEditingId(null); resetForm(); }} className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm">
                      Hủy
                    </button>
                    <button type="submit" className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
                      {editingId ? 'Cập nhật' : 'Tạo mới'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      ) : (
        <CampaignLinksManager />
      )}
    </div>
  );
}
