'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  platformConfigService,
  PlatformConfig,
  PlatformConfigFormData,
  AiSocialPushSettings,
  AiSocialPushSettingsForm,
} from '@/lib/api';
import {
  Plus, Edit, Trash2, Check, X, Loader2, Database,
  CheckCircle, XCircle, Clock, AlertTriangle, Sparkles
} from 'lucide-react';

export default function PlatformsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [platforms, setPlatforms] = useState<PlatformConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<PlatformConfigFormData>({});
  const [aiSettings, setAiSettings] = useState<AiSocialPushSettings | null>(null);
  const [aiForm, setAiForm] = useState<AiSocialPushSettingsForm>({});
  const [aiApiKey, setAiApiKey] = useState('');
  const [savingAi, setSavingAi] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else {
      fetchPlatforms();
    }
  }, [isAuthenticated, router]);

  const fetchPlatforms = async () => {
    try {
      const response = await platformConfigService.getAll();
      if (response.success) {
        const data = response.data || [];
        setPlatforms(Array.isArray(data) ? data : []);
      } else {
        setPlatforms([]);
      }
    } catch (error) {
      console.error('Failed to fetch platforms:', error);
      setPlatforms([]);
    } finally {
      setLoading(false);
    }

    try {
      const aiResponse = await platformConfigService.getAiSocialPush();
      if (aiResponse.success && aiResponse.data) {
        setAiSettings(aiResponse.data);
        setAiForm({
          enabled: aiResponse.data.enabled,
          provider: aiResponse.data.provider,
          model: aiResponse.data.model,
          timeoutMs: aiResponse.data.timeoutMs,
          riskThreshold: aiResponse.data.riskThreshold,
        });
      }
    } catch (error) {
      console.error('Failed to fetch AI social push settings:', error);
    }
  };

  const handleSaveAi = async () => {
    setSavingAi(true);
    try {
      const payload: AiSocialPushSettingsForm = {
        ...aiForm,
        provider: 'gemini',
        timeoutMs: Number(aiForm.timeoutMs || 5000),
        riskThreshold: Number(aiForm.riskThreshold || 60),
      };
      if (aiApiKey.trim()) payload.apiKey = aiApiKey.trim();

      const response = await platformConfigService.updateAiSocialPush(payload);
      if (response.success) {
        setAiSettings(response.data);
        setAiForm({
          enabled: response.data.enabled,
          provider: response.data.provider,
          model: response.data.model,
          timeoutMs: response.data.timeoutMs,
          riskThreshold: response.data.riskThreshold,
        });
        setAiApiKey('');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không lưu được AI Social Push');
    } finally {
      setSavingAi(false);
    }
  };

  const handleEdit = (platform: PlatformConfig) => {
    setFormData(platform);
    setEditingId(platform.configId);
    setShowForm(true);
  };

  const handleCreate = () => {
    setFormData({
      platform: '',
      displayName: '',
      isActive: true,
      commissionRate: 0,
      cashbackRate: 0,
    });
    setEditingId(null);
    setShowForm(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await platformConfigService.update(editingId, formData);
      } else {
        await platformConfigService.create(formData);
      }
      setShowForm(false);
      setFormData({});
      fetchPlatforms();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Có lỗi xảy ra');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa platform này?')) return;
    try {
      await platformConfigService.delete(id);
      fetchPlatforms();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Có lỗi xảy ra');
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { color: string; icon: any; text: string }> = {
      verified: { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'Verified' },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, text: 'Pending' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, text: 'Failed' },
      expired: { color: 'bg-gray-100 text-gray-800', icon: AlertTriangle, text: 'Expired' },
    };
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${badge.color}`}>
        <Icon className="h-3 w-3" />
        {badge.text}
      </span>
    );
  };

  if (!isAuthenticated || loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-red-500" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Platform Configs</h1>
            <p className="text-gray-500 mt-2">
              Quản lý cookies, API keys và cấu hình các platform
            </p>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Plus className="h-5 w-5" />
            Thêm Platform
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950 text-white">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-orange-300" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">AI Social Push</h2>
                  <p className="text-sm text-slate-300">
                    Tự đọc bài từ webhook cộng đồng, quyết định có push không và sinh title/body.
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                aiSettings?.enabled
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}>
                {aiSettings?.enabled ? 'Đang bật' : 'Đang tắt'}
              </span>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-6 gap-4 items-end">
            <label className="flex items-center gap-3 lg:col-span-1 h-11">
              <input
                type="checkbox"
                checked={!!aiForm.enabled}
                onChange={(e) => setAiForm({ ...aiForm, enabled: e.target.checked })}
                className="h-5 w-5 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
              />
              <span className="font-medium text-gray-900">Bật AI</span>
            </label>

            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
              <input
                type="text"
                value={aiForm.model || ''}
                onChange={(e) => setAiForm({ ...aiForm, model: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="gemini-2.5-flash-lite"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Timeout</label>
              <input
                type="number"
                value={aiForm.timeoutMs || 5000}
                onChange={(e) => setAiForm({ ...aiForm, timeoutMs: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
                min={1000}
                max={30000}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Risk max</label>
              <input
                type="number"
                value={aiForm.riskThreshold || 60}
                onChange={(e) => setAiForm({ ...aiForm, riskThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
                min={0}
                max={100}
              />
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 lg:grid-cols-6 gap-4 items-end">
              <div className="lg:col-span-5">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gemini API Key {aiSettings?.hasApiKey ? '(đã có, để trống nếu không đổi)' : ''}
                </label>
                <input
                  type="password"
                  value={aiApiKey}
                  onChange={(e) => setAiApiKey(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder={aiSettings?.hasApiKey ? 'Đã cấu hình API key' : 'Dán Gemini API key'}
                />
              </div>
              <button
                onClick={handleSaveAi}
                disabled={savingAi}
                className="h-11 rounded-lg bg-orange-600 text-white font-semibold hover:bg-orange-700 disabled:opacity-60"
              >
                {savingAi ? 'Đang lưu...' : 'Lưu AI'}
              </button>
            </div>
          </div>
        </div>

        {/* Platform List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {platforms.map((platform) => (
            <div
              key={platform.configId}
              className="bg-white rounded-lg shadow p-6 space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Database className="h-8 w-8 text-red-500" />
                  <div>
                    <h3 className="text-lg font-semibold">{platform.displayName}</h3>
                    <p className="text-sm text-gray-500">{platform.platform}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      platform.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {platform.isActive ? 'Active' : 'Inactive'}
                  </span>
                  {getStatusBadge(platform.verificationStatus)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Commission:</span>
                  <span className="ml-2 font-semibold">{platform.commissionRate}%</span>
                </div>
                <div>
                  <span className="text-gray-500">Hạt gạo thưởng:</span>
                  <span className="ml-2 font-semibold">{platform.cashbackRate}%</span>
                </div>
              </div>

              {/* Security Status - show if credentials are configured */}
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-500 mb-2">Cấu hình bảo mật:</p>
                <div className="flex flex-wrap gap-2">
                  <span className={`text-xs px-2 py-1 rounded ${platform.hasApiKey ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                    API Key {platform.hasApiKey ? '✓' : '✗'}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${platform.hasAccessToken ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                    Access Token {platform.hasAccessToken ? '✓' : '✗'}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${platform.hasCookies ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                    Cookies {platform.hasCookies ? '✓' : '✗'}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleEdit(platform)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  <Edit className="h-4 w-4" />
                  Chỉnh sửa
                </button>
                <button
                  onClick={() => handleDelete(platform.configId)}
                  className="flex items-center justify-center gap-2 px-3 py-2 border border-red-300 text-red-600 rounded hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
              <h2 className="text-2xl font-bold mb-6">
                {editingId ? 'Chỉnh sửa Platform' : 'Thêm Platform Mới'}
              </h2>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Platform ID</label>
                    <input
                      type="text"
                      value={formData.platform || ''}
                      onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                      className="w-full px-3 py-2 border rounded"
                      placeholder="shopee"
                      disabled={!!editingId}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Display Name</label>
                    <input
                      type="text"
                      value={formData.displayName || ''}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      className="w-full px-3 py-2 border rounded"
                      placeholder="Shopee Vietnam"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Commission Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.commissionRate || 0}
                      onChange={(e) => setFormData({ ...formData, commissionRate: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Cashback Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.cashbackRate || 0}
                      onChange={(e) => setFormData({ ...formData, cashbackRate: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border rounded"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">API Key</label>
                  <input
                    type="text"
                    value={formData.apiKey || ''}
                    onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                    className="w-full px-3 py-2 border rounded"
                    placeholder="API Key (encrypted)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Access Token</label>
                  <input
                    type="text"
                    value={formData.accessToken || ''}
                    onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                    className="w-full px-3 py-2 border rounded"
                    placeholder="Access Token (encrypted)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Cookies (JSON format)
                  </label>
                  <textarea
                    value={JSON.stringify(formData.cookies || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        setFormData({ ...formData, cookies: JSON.parse(e.target.value) });
                      } catch (err) {
                        // Invalid JSON, keep as is
                      }
                    }}
                    className="w-full px-3 py-2 border rounded font-mono text-sm"
                    rows={8}
                    placeholder='{"SPC_EC": "xxx", "SPC_F": "yyy"}'
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Paste Shopee cookies here in JSON format
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={formData.isActive || false}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded"
                  />
                  <label className="text-sm font-medium">Active</label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleSave}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  <Check className="h-5 w-5" />
                  Lưu
                </button>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setFormData({});
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  <X className="h-5 w-5" />
                  Hủy
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
