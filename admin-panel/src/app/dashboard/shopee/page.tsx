'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';

interface ShopeeConfig {
  id: number;
  region: string;
  displayName: string;
  isActive: boolean;
  verificationStatus: string;
  verifiedAt?: string;
  
  // Integration method
  integrationMethod: string; // 'cookie' hoặc 'oauth'
  
  // Boolean flags
  hasCookies: boolean;
  hasAppId: boolean;
  hasAppSecret: boolean;
  hasAccessToken: boolean;
  hasAffiliateId: boolean;
  
  tokenExpiresAt?: string;
  isTokenExpired?: boolean;
  
  // Weighted random cashback settings
  cashbackMinPercentage: number;
  cashbackMaxPercentage: number;
  cashbackWeightFactor: number;
  
  categoryRates?: {
    categoryId: string;
    categoryName: string;
    cashbackPercentage: number;
  }[];
  
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  lastSyncAt?: string;
  lastSyncStatus?: string;
  lastSyncError?: string;
}

interface ShopeeFormData {
  region: string;
  displayName: string;
  integrationMethod: 'cookie' | 'oauth';
  cookies?: string;
  appId?: string;
  appSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  affiliateId?: string;
  // Weighted random cashback
  cashbackMinPercentage: number;
  cashbackMaxPercentage: number;
  cashbackWeightFactor: number;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  isActive: boolean;
}

export default function ShopeePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [configs, setConfigs] = useState<ShopeeConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ShopeeFormData>({
    region: 'vn',
    displayName: 'Shopee Vietnam',
    integrationMethod: 'cookie',
    cashbackMinPercentage: 40,
    cashbackMaxPercentage: 70,
    cashbackWeightFactor: 0.7,
    autoSyncEnabled: false,
    syncIntervalMinutes: 30,
    isActive: true,
  });
  const [syncing, setSyncing] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchConfigs();
  }, [isAuthenticated, router]);

  const fetchConfigs = async () => {
    try {
      const response = await api.get('/admin/shopee/configs');
      // Ensure data is always an array
      setConfigs(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to fetch Shopee configs:', error);
      setConfigs([]); // Reset to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/shopee/config/${editingId}`, formData);
      } else {
        await api.post('/admin/shopee/config', formData);
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchConfigs();
    } catch (error) {
      console.error('Failed to save config:', error);
      alert('Lỗi khi lưu cấu hình');
    }
  };

  const handleEdit = (config: ShopeeConfig) => {
    setFormData({
      region: config.region,
      displayName: config.displayName,
      integrationMethod: config.integrationMethod as 'cookie' | 'oauth',
      affiliateId: config.hasAffiliateId ? '' : undefined,
      cashbackMinPercentage: config.cashbackMinPercentage || 40,
      cashbackMaxPercentage: config.cashbackMaxPercentage || 70,
      cashbackWeightFactor: config.cashbackWeightFactor || 0.7,
      autoSyncEnabled: config.autoSyncEnabled,
      syncIntervalMinutes: config.syncIntervalMinutes,
      isActive: config.isActive,
    });
    setEditingId(config.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa cấu hình này?')) return;
    try {
      await api.delete(`/admin/shopee/config/${id}`);
      fetchConfigs();
    } catch (error) {
      console.error('Failed to delete config:', error);
      alert('Lỗi khi xóa cấu hình');
    }
  };

  const handleVerify = async (id: number) => {
    setVerifying(id);
    try {
      const response = await api.post(`/admin/shopee/config/${id}/verify`);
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
      const response = await api.post(`/admin/shopee/config/${region}/sync`);
      alert(response.data.message);
      fetchConfigs();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Sync failed');
    } finally {
      setSyncing(null);
    }
  };

  const resetForm = () => {
    setFormData({
      region: 'vn',
      displayName: 'Shopee Vietnam',
      integrationMethod: 'cookie',
      cashbackMinPercentage: 40,
      cashbackMaxPercentage: 70,
      cashbackWeightFactor: 0.7,
      autoSyncEnabled: false,
      syncIntervalMinutes: 30,
      isActive: true,
    });
  };

  const regionOptions = [
    { value: 'vn', label: 'Vietnam' },
    { value: 'th', label: 'Thailand' },
    { value: 'id', label: 'Indonesia' },
    { value: 'my', label: 'Malaysia' },
    { value: 'sg', label: 'Singapore' },
    { value: 'ph', label: 'Philippines' },
    { value: 'tw', label: 'Taiwan' },
    { value: 'br', label: 'Brazil' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Shopee Affiliate</h1>
          <p className="text-gray-500">Quản lý tích hợp Shopee Open Platform</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingId(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600"
        >
          <span className="text-xl">+</span>
          Thêm Region
        </button>
      </div>

      {/* Configs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {configs.map((config) => (
          <div key={config.id} className="bg-white rounded-xl shadow-sm border p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🛍️</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg">{config.displayName}</h3>
                  <p className="text-gray-500 text-sm">{config.region.toUpperCase()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    config.isActive
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {config.isActive ? 'Active' : 'Inactive'}
                </span>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    config.verificationStatus === 'verified'
                      ? 'bg-blue-100 text-blue-700'
                      : config.verificationStatus === 'failed'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {config.verificationStatus === 'verified' ? '✓ OK' : '⏳ Pending'}
                </span>
              </div>
            </div>

            {/* Integration Method */}
            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">Phương thức tích hợp:</p>
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <span className="text-lg">
                  {config.integrationMethod === 'cookie' ? '🍪' : '🔐'}
                </span>
                <span className="font-medium">
                  {config.integrationMethod === 'cookie' ? 'Cookies' : 'OAuth'}
                </span>
              </div>
            </div>

            {/* Credentials Status */}
            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">Trạng thái bảo mật:</p>
              <div className="flex flex-wrap gap-2">
                {config.integrationMethod === 'cookie' ? (
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      config.hasCookies
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    Cookies {config.hasCookies ? '✓' : '✗'}
                  </span>
                ) : (
                  <>
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        config.hasAppId
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      App ID {config.hasAppId ? '✓' : '✗'}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        config.hasAppSecret
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      Secret {config.hasAppSecret ? '✓' : '✗'}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        config.hasAccessToken
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      Token {config.hasAccessToken ? '✓' : '✗'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Cashback Rate */}
            <div className="mb-4">
              <p className="text-sm text-gray-500">Hạt gạo thưởng nền tảng</p>
              <p className="text-lg font-semibold text-orange-600">
                {config.cashbackMinPercentage}-{config.cashbackMaxPercentage}%
              </p>
              <p className="text-xs text-gray-400">
                Weight: {Math.round((config.cashbackWeightFactor || 0.7) * 100)}%
              </p>
            </div>

            {/* Sync Info */}
            {config.lastSyncAt && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Lần sync cuối:</span>
                  <span>{new Date(config.lastSyncAt).toLocaleString('vi-VN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Trạng thái:</span>
                  <span
                    className={
                      config.lastSyncStatus === 'success'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }
                  >
                    {config.lastSyncStatus}
                  </span>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <button
                onClick={() => handleVerify(config.id)}
                disabled={verifying === config.id}
                className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 disabled:opacity-50 text-sm font-medium"
              >
                {verifying === config.id ? '...' : '🔐 Xác thực'}
              </button>
              <button
                onClick={() => handleSync(config.region)}
                disabled={syncing === config.region}
                className="flex-1 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 disabled:opacity-50 text-sm font-medium"
              >
                {syncing === config.region ? '...' : '🔄 Sync'}
              </button>
              <button
                onClick={() => handleEdit(config)}
                className="px-3 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 text-sm"
              >
                ✏️
              </button>
              <button
                onClick={() => handleDelete(config.id)}
                className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm"
              >
                🗑️
              </button>
            </div>
          </div>
        ))}

        {configs.length === 0 && (
          <div className="col-span-2 text-center py-12 bg-white rounded-xl border">
            <p className="text-gray-500 mb-4">Chưa có cấu hình Shopee nào</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-orange-600 hover:underline font-medium"
            >
              Thêm cấu hình đầu tiên
            </button>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? 'Chỉnh sửa cấu hình Shopee' : 'Thêm cấu hình Shopee mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Region
                  </label>
                  <select
                    value={formData.region}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        region: e.target.value,
                        displayName: `Shopee ${
                          regionOptions.find((r) => r.value === e.target.value)?.label
                        }`,
                      })
                    }
                    className="w-full border rounded-lg px-3 py-2"
                    disabled={!!editingId}
                  >
                    {regionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              {/* Integration Method Selection */}
              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">🔐 Shopee Open Platform Credentials</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Chọn cách tích hợp với Shopee:
                </p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                    style={{ borderColor: formData.integrationMethod === 'cookie' ? '#f97316' : '#d1d5db' }}
                  >
                    <input
                      type="radio"
                      name="integrationMethod"
                      value="cookie"
                      checked={formData.integrationMethod === 'cookie'}
                      onChange={(e) => setFormData({ ...formData, integrationMethod: 'cookie' as const })}
                      className="w-4 h-4"
                    />
                    <div>
                      <p className="font-medium">🍪 Cookies</p>
                      <p className="text-xs text-gray-500">Crawl từ dashboard</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                    style={{ borderColor: formData.integrationMethod === 'oauth' ? '#f97316' : '#d1d5db' }}
                  >
                    <input
                      type="radio"
                      name="integrationMethod"
                      value="oauth"
                      checked={formData.integrationMethod === 'oauth'}
                      onChange={(e) => setFormData({ ...formData, integrationMethod: 'oauth' as const })}
                      className="w-4 h-4"
                    />
                    <div>
                      <p className="font-medium">🔐 OAuth</p>
                      <p className="text-xs text-gray-500">AppID + Secret</p>
                    </div>
                  </label>
                </div>

                {/* Cookie Method */}
                {formData.integrationMethod === 'cookie' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Shopee Cookies (JSON format)
                    </label>
                    <textarea
                      value={formData.cookies || ''}
                      onChange={(e) => setFormData({ ...formData, cookies: e.target.value })}
                      placeholder='{"PHPSESSID": "...", "BeforeLoginId": "..."}'
                      className="w-full border rounded-lg px-3 py-2 h-24 font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Lấy từ DevTools → Application → Cookies khi đăng nhập Shopee Dashboard
                    </p>
                  </div>
                )}

                {/* OAuth Method */}
                {formData.integrationMethod === 'oauth' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        App ID / Partner ID
                      </label>
                      <input
                        type="text"
                        value={formData.appId || ''}
                        onChange={(e) => setFormData({ ...formData, appId: e.target.value })}
                        placeholder="Từ Shopee Partner Portal"
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        App Secret / Partner Key
                      </label>
                      <input
                        type="password"
                        value={formData.appSecret || ''}
                        onChange={(e) => setFormData({ ...formData, appSecret: e.target.value })}
                        placeholder={editingId ? '(không thay đổi)' : 'Từ Shopee Partner Portal'}
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Access Token
                      </label>
                      <input
                        type="password"
                        value={formData.accessToken || ''}
                        onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                        placeholder={editingId ? '(không thay đổi)' : 'OAuth token'}
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Refresh Token
                      </label>
                      <input
                        type="password"
                        value={formData.refreshToken || ''}
                        onChange={(e) => setFormData({ ...formData, refreshToken: e.target.value })}
                        placeholder={editingId ? '(không thay đổi)' : 'Refresh token'}
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Affiliate ID */}
              <div className="border-t pt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Affiliate ID (tùy chọn)
                </label>
                <input
                  type="text"
                  value={formData.affiliateId || ''}
                  onChange={(e) => setFormData({ ...formData, affiliateId: e.target.value })}
                  placeholder="Từ Shopee Affiliate Program"
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              {/* Weighted Random hạt gạo thưởng Setting */}
              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">💰 Weighted Random hạt gạo thưởng</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Cashback sẽ random trong khoảng Min-Max, nhưng <strong>nghiêng về phía Min</strong> để tối ưu lợi nhuận.
                </p>
                
                {/* Min-Max Range */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Cashback (%)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="10"
                        max="90"
                        value={formData.cashbackMinPercentage}
                        onChange={(e) => {
                          const min = parseInt(e.target.value);
                          setFormData({
                            ...formData,
                            cashbackMinPercentage: min,
                            cashbackMaxPercentage: Math.max(min, formData.cashbackMaxPercentage),
                          });
                        }}
                        className="flex-1"
                      />
                      <span className="w-12 text-right font-bold text-green-600">
                        {formData.cashbackMinPercentage}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Cashback (%)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={formData.cashbackMaxPercentage}
                        onChange={(e) => {
                          const max = parseInt(e.target.value);
                          setFormData({
                            ...formData,
                            cashbackMaxPercentage: max,
                            cashbackMinPercentage: Math.min(max, formData.cashbackMinPercentage),
                          });
                        }}
                        className="flex-1"
                      />
                      <span className="w-12 text-right font-bold text-orange-600">
                        {formData.cashbackMaxPercentage}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visual Range Display */}
                <div className="bg-gradient-to-r from-green-100 via-yellow-100 to-orange-100 rounded-lg p-3 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-green-700">
                      🎯 {formData.cashbackMinPercentage}%
                    </span>
                    <span className="text-xs text-gray-500">
                      Random trong khoảng này
                    </span>
                    <span className="text-sm font-medium text-orange-700">
                      🌟 {formData.cashbackMaxPercentage}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-green-500 to-orange-500"
                      style={{ 
                        marginLeft: `${formData.cashbackMinPercentage}%`,
                        width: `${formData.cashbackMaxPercentage - formData.cashbackMinPercentage}%` 
                      }}
                    />
                  </div>
                </div>

                {/* Weight Factor */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mức nghiêng về Min (Weight Factor)
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500">Cân bằng</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={formData.cashbackWeightFactor * 100}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          cashbackWeightFactor: parseInt(e.target.value) / 100,
                        })
                      }
                      className="flex-1"
                    />
                    <span className="text-xs text-gray-500">Nghiêng mạnh</span>
                    <span className="w-12 text-right font-bold text-purple-600">
                      {Math.round(formData.cashbackWeightFactor * 100)}%
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {formData.cashbackWeightFactor >= 0.7 
                      ? `🎰 Đa số user (~${Math.round(formData.cashbackWeightFactor * 100)}%) sẽ nhận ${formData.cashbackMinPercentage}-${Math.round((formData.cashbackMinPercentage + formData.cashbackMaxPercentage) / 2)}%`
                      : formData.cashbackWeightFactor >= 0.4
                      ? '⚖️ Phân bố tương đối đều trong khoảng'
                      : `🌟 Đa số user sẽ nhận gần ${formData.cashbackMaxPercentage}% (generous mode)`
                    }
                  </p>
                </div>

                {/* Preview Distribution */}
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs font-medium text-gray-600 mb-2">📊 Dự đoán phân phối:</p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-green-100 rounded p-2">
                      <div className="font-bold text-green-700">{formData.cashbackMinPercentage}-{Math.round(formData.cashbackMinPercentage + (formData.cashbackMaxPercentage - formData.cashbackMinPercentage) * 0.3)}%</div>
                      <div className="text-gray-500">~{Math.round(formData.cashbackWeightFactor * 60)}% users</div>
                    </div>
                    <div className="bg-yellow-100 rounded p-2">
                      <div className="font-bold text-yellow-700">{Math.round(formData.cashbackMinPercentage + (formData.cashbackMaxPercentage - formData.cashbackMinPercentage) * 0.3)}-{Math.round(formData.cashbackMinPercentage + (formData.cashbackMaxPercentage - formData.cashbackMinPercentage) * 0.7)}%</div>
                      <div className="text-gray-500">~{Math.round(30)}% users</div>
                    </div>
                    <div className="bg-orange-100 rounded p-2">
                      <div className="font-bold text-orange-700">{Math.round(formData.cashbackMinPercentage + (formData.cashbackMaxPercentage - formData.cashbackMinPercentage) * 0.7)}-{formData.cashbackMaxPercentage}%</div>
                      <div className="text-gray-500">~{Math.round((1 - formData.cashbackWeightFactor) * 30)}% users</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sync Settings */}
              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">⚙️ Sync Settings</h3>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.autoSyncEnabled}
                      onChange={(e) =>
                        setFormData({ ...formData, autoSyncEnabled: e.target.checked })
                      }
                      className="rounded"
                    />
                    <span className="text-sm">Auto sync enabled</span>
                  </label>
                  {formData.autoSyncEnabled && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Cứ</span>
                      <input
                        type="number"
                        value={formData.syncIntervalMinutes}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            syncIntervalMinutes: parseInt(e.target.value),
                          })
                        }
                        min="15"
                        className="w-16 border rounded px-2 py-1 text-sm"
                      />
                      <span className="text-sm text-gray-600">phút sync một lần</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Status */}
              <div className="border-t pt-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Kích hoạt</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                >
                  {editingId ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
