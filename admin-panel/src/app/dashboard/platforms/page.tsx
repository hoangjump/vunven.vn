'use client';

import { useEffect, useMemo, useState } from 'react';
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
  AlertTriangle,
  Bot,
  Check,
  CheckCircle,
  Clock,
  Database,
  Edit,
  Eye,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';

type IntegrationHealth = 'live' | 'attention' | 'pending' | 'failed' | 'expired' | 'inactive';

type CredentialDrafts = {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  refreshToken: string;
  cookiesText: string;
};

const emptyCredentialDrafts: CredentialDrafts = {
  apiKey: '',
  apiSecret: '',
  accessToken: '',
  refreshToken: '',
  cookiesText: '',
};

const healthMeta: Record<IntegrationHealth, { label: string; className: string; icon: typeof CheckCircle }> = {
  live: { label: 'Đang hoạt động', className: 'bg-emerald-100 text-emerald-700 ring-emerald-200', icon: CheckCircle },
  attention: { label: 'Cần cấu hình', className: 'bg-amber-100 text-amber-700 ring-amber-200', icon: AlertTriangle },
  pending: { label: 'Chờ kiểm tra', className: 'bg-blue-100 text-blue-700 ring-blue-200', icon: Clock },
  failed: { label: 'Lỗi verify', className: 'bg-red-100 text-red-700 ring-red-200', icon: XCircle },
  expired: { label: 'Hết hạn', className: 'bg-slate-100 text-slate-700 ring-slate-200', icon: AlertTriangle },
  inactive: { label: 'Tạm tắt', className: 'bg-gray-100 text-gray-600 ring-gray-200', icon: Clock },
};

const platformVisuals: Record<string, { gradient: string; iconClassName: string; shortName: string }> = {
  shopee: { gradient: 'from-orange-500 to-red-500', iconClassName: 'text-orange-600 bg-orange-50', shortName: 'SP' },
  lazada: { gradient: 'from-indigo-500 to-violet-500', iconClassName: 'text-indigo-600 bg-indigo-50', shortName: 'LZ' },
  tiktok: { gradient: 'from-slate-900 to-pink-600', iconClassName: 'text-slate-800 bg-slate-100', shortName: 'TT' },
  tiki: { gradient: 'from-blue-500 to-cyan-500', iconClassName: 'text-blue-600 bg-blue-50', shortName: 'TK' },
  sendo: { gradient: 'from-red-500 to-rose-500', iconClassName: 'text-red-600 bg-red-50', shortName: 'SD' },
};

function hasAnyCredential(platform: PlatformConfig): boolean {
  return Boolean(
    platform.hasApiKey ||
      platform.hasApiSecret ||
      platform.hasAccessToken ||
      platform.hasRefreshToken ||
      platform.hasCookies,
  );
}

function countConfiguredCredentials(platform: PlatformConfig): number {
  return [
    platform.hasApiKey,
    platform.hasApiSecret,
    platform.hasAccessToken,
    platform.hasRefreshToken,
    platform.hasCookies,
  ].filter(Boolean).length;
}

function getIntegrationHealth(platform: PlatformConfig): IntegrationHealth {
  if (!platform.isActive) return 'inactive';
  if (platform.verificationStatus === 'failed') return 'failed';
  if (platform.verificationStatus === 'expired') return 'expired';
  if (!hasAnyCredential(platform)) return 'attention';
  if (platform.verificationStatus === 'verified') return 'live';
  return 'pending';
}

function getAiHealth(aiSettings: AiSocialPushSettings | null): IntegrationHealth {
  if (!aiSettings || !aiSettings.enabled) return 'inactive';
  if (aiSettings.verificationStatus === 'failed') return 'failed';
  if (!aiSettings.hasApiKey) return 'attention';
  if (aiSettings.verificationStatus === 'verified') return 'live';
  return 'pending';
}

function getPlatformVisual(platformId: string) {
  return platformVisuals[platformId.toLowerCase()] || {
    gradient: 'from-slate-600 to-slate-900',
    iconClassName: 'text-slate-700 bg-slate-100',
    shortName: platformId.slice(0, 2).toUpperCase(),
  };
}

function formatDateTime(value?: string | null): string {
  if (!value) return 'Chưa kiểm tra';
  return new Date(value).toLocaleString('vi-VN');
}

function buildIntegrationStats(platforms: PlatformConfig[], aiSettings: AiSocialPushSettings | null) {
  const aiHealth = getAiHealth(aiSettings);
  const allHealth = [...platforms.map(getIntegrationHealth), aiHealth];
  return {
    total: platforms.length + 1,
    active: platforms.filter((platform) => platform.isActive).length + (aiSettings?.enabled ? 1 : 0),
    attention: allHealth.filter((health) => health === 'attention').length,
    unhealthy: allHealth.filter((health) => health === 'failed' || health === 'expired').length,
    credentials: platforms.reduce((sum, platform) => sum + countConfiguredCredentials(platform), aiSettings?.hasApiKey ? 1 : 0),
  };
}

function HealthBadge({ health }: { health: IntegrationHealth }) {
  const meta = healthMeta[health];
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${meta.className}`}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

function CredentialPill({ label, configured }: { label: string; configured?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
        configured ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {configured ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {label}
    </span>
  );
}

export default function PlatformsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [platforms, setPlatforms] = useState<PlatformConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [formData, setFormData] = useState<PlatformConfigFormData>({});
  const [credentialDrafts, setCredentialDrafts] = useState<CredentialDrafts>(emptyCredentialDrafts);
  const [aiSettings, setAiSettings] = useState<AiSocialPushSettings | null>(null);
  const [aiForm, setAiForm] = useState<AiSocialPushSettingsForm>({});
  const [aiApiKey, setAiApiKey] = useState('');
  const [savingAi, setSavingAi] = useState(false);
  const [savingPlatform, setSavingPlatform] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(() => buildIntegrationStats(platforms, aiSettings), [platforms, aiSettings]);
  const aiHealth = getAiHealth(aiSettings);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else {
      fetchPlatforms();
    }
  }, [isAuthenticated, router]);

  const fetchPlatforms = async () => {
    setLoading(true);
    setError(null);

    const [platformResult, aiResult] = await Promise.allSettled([
      platformConfigService.getAll(),
      platformConfigService.getAiSocialPush(),
    ]);

    if (platformResult.status === 'fulfilled' && platformResult.value.success) {
      const data = platformResult.value.data || [];
      setPlatforms(
        Array.isArray(data)
          ? data.filter((platform: PlatformConfig) => platform.platform !== 'ai_social_push')
          : [],
      );
    } else {
      setPlatforms([]);
      setError('Không tải được danh sách integrations.');
    }

    if (aiResult.status === 'fulfilled' && aiResult.value.success && aiResult.value.data) {
      setAiSettings(aiResult.value.data);
      setAiForm({
        enabled: aiResult.value.data.enabled,
        provider: aiResult.value.data.provider,
        model: aiResult.value.data.model,
        timeoutMs: aiResult.value.data.timeoutMs,
        riskThreshold: aiResult.value.data.riskThreshold,
      });
    } else if (aiResult.status === 'rejected') {
      setError((current) => current || 'Không tải được cấu hình AI Social Push.');
    }

    setLoading(false);
  };

  const handleSaveAi = async () => {
    setSavingAi(true);
    setError(null);
    setMessage(null);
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
        setShowAiModal(false);
        setMessage('Đã lưu cấu hình AI Social Push.');
      }
    } catch (saveError: any) {
      setError(saveError.response?.data?.message || 'Không lưu được AI Social Push.');
    } finally {
      setSavingAi(false);
    }
  };

  const resetPlatformForm = () => {
    setFormData({});
    setCredentialDrafts(emptyCredentialDrafts);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (platform: PlatformConfig) => {
    setFormData({
      platform: platform.platform,
      displayName: platform.displayName,
      isActive: platform.isActive,
      commissionRate: Number(platform.commissionRate || 0),
      cashbackRate: Number(platform.cashbackRate || 0),
    });
    setCredentialDrafts(emptyCredentialDrafts);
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
    setCredentialDrafts(emptyCredentialDrafts);
    setEditingId(null);
    setShowForm(true);
  };

  const buildSafePlatformPayload = (): PlatformConfigFormData | null => {
    const payload: PlatformConfigFormData = {
      platform: formData.platform?.trim(),
      displayName: formData.displayName?.trim(),
      isActive: Boolean(formData.isActive),
      commissionRate: Number(formData.commissionRate || 0),
      cashbackRate: Number(formData.cashbackRate || 0),
    };

    if (credentialDrafts.apiKey.trim()) payload.apiKey = credentialDrafts.apiKey.trim();
    if (credentialDrafts.apiSecret.trim()) payload.apiSecret = credentialDrafts.apiSecret.trim();
    if (credentialDrafts.accessToken.trim()) payload.accessToken = credentialDrafts.accessToken.trim();
    if (credentialDrafts.refreshToken.trim()) payload.refreshToken = credentialDrafts.refreshToken.trim();

    if (credentialDrafts.cookiesText.trim()) {
      try {
        payload.cookies = JSON.parse(credentialDrafts.cookiesText);
      } catch {
        setError('Cookies phải là JSON hợp lệ trước khi lưu.');
        return null;
      }
    }

    return payload;
  };

  const handleSave = async () => {
    setSavingPlatform(true);
    setError(null);
    setMessage(null);

    const payload = buildSafePlatformPayload();
    if (!payload) {
      setSavingPlatform(false);
      return;
    }

    try {
      if (editingId) {
        await platformConfigService.update(editingId, payload);
        setMessage('Đã cập nhật integration. Secret để trống được giữ nguyên.');
      } else {
        await platformConfigService.create(payload);
        setMessage('Đã tạo integration mới.');
      }
      resetPlatformForm();
      fetchPlatforms();
    } catch (saveError: any) {
      setError(saveError.response?.data?.message || 'Không lưu được integration.');
    } finally {
      setSavingPlatform(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa integration này?')) return;
    setError(null);
    setMessage(null);
    try {
      await platformConfigService.delete(id);
      setMessage('Đã xóa integration.');
      fetchPlatforms();
    } catch (deleteError: any) {
      setError(deleteError.response?.data?.message || 'Không xóa được integration.');
    }
  };

  const handleVerify = async (platform: PlatformConfig) => {
    setError(null);
    setMessage(null);
    try {
      await platformConfigService.verify(platform.configId);
      setMessage(`Đã đánh dấu kiểm tra ${platform.displayName}.`);
      fetchPlatforms();
    } catch (verifyError: any) {
      setError(verifyError.response?.data?.message || 'Không verify được integration.');
    }
  };

  if (!isAuthenticated || loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-red-500" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 text-white shadow-sm">
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950 p-6 lg:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-orange-100 ring-1 ring-white/10">
                  <ShieldCheck className="h-4 w-4" />
                  Integration Control Center
                </div>
                <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Quản lý kết nối platform & automation</h1>
                <p className="mt-3 text-sm leading-6 text-slate-300 lg:text-base">
                  Theo dõi integration nào đang bật, thiếu credential, lỗi verify hoặc cần kiểm tra lại mà không lộ secret thật trên dashboard.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={fetchPlatforms}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/15 hover:bg-white/15"
                >
                  <RefreshCw className="h-4 w-4" />
                  Làm mới
                </button>
                <button
                  onClick={handleCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  <Plus className="h-4 w-4" />
                  Thêm Integration
                </button>
              </div>
            </div>
          </div>
        </section>

        {(error || message) && (
          <div className={`rounded-2xl border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {error || message}
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {[
            { label: 'Tổng integration', value: stats.total, icon: Database, className: 'text-slate-700 bg-slate-100' },
            { label: 'Đang hoạt động', value: stats.active, icon: Zap, className: 'text-emerald-700 bg-emerald-100' },
            { label: 'Cần cấu hình', value: stats.attention, icon: AlertTriangle, className: 'text-amber-700 bg-amber-100' },
            { label: 'Lỗi / hết hạn', value: stats.unhealthy, icon: XCircle, className: 'text-red-700 bg-red-100' },
            { label: 'Secret configured', value: stats.credentials, icon: KeyRound, className: 'text-indigo-700 bg-indigo-100' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-2xl border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{item.label}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-950">{item.value}</p>
                  </div>
                  <div className={`rounded-2xl p-3 ${item.className}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white">
                <Sparkles className="h-7 w-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-slate-950">AI Social Push</h2>
                  <HealthBadge health={aiHealth} />
                </div>
                <p className="mt-1 max-w-3xl text-sm text-slate-500">
                  Bot kiểm tra nội dung cộng đồng, chấm risk score và sinh title/body trước khi push thông báo.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <CredentialPill label="Gemini API Key" configured={aiSettings?.hasApiKey} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    Model: {aiSettings?.model || 'Chưa cấu hình'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    Risk max: {aiSettings?.riskThreshold ?? 60}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    Timeout: {aiSettings?.timeoutMs ?? 5000}ms
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Bot className="h-4 w-4" />
              Cấu hình AI
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {platforms.map((platform) => {
            const health = getIntegrationHealth(platform);
            const visual = getPlatformVisual(platform.platform);
            return (
              <div key={platform.configId} className="overflow-hidden rounded-3xl border bg-white shadow-sm">
                <div className={`h-2 bg-gradient-to-r ${visual.gradient}`} />
                <div className="space-y-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-black ${visual.iconClassName}`}>
                        {visual.shortName}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-950">{platform.displayName}</h3>
                        <p className="text-sm text-slate-500">{platform.platform}</p>
                      </div>
                    </div>
                    <HealthBadge health={health} />
                  </div>

                  <div className="grid gap-3 text-sm md:grid-cols-3">
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs font-medium uppercase text-slate-500">Commission</p>
                      <p className="mt-1 font-bold text-slate-950">{platform.commissionRate}%</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs font-medium uppercase text-slate-500">Hạt gạo thưởng</p>
                      <p className="mt-1 font-bold text-slate-950">{platform.cashbackRate}%</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3">
                      <p className="text-xs font-medium uppercase text-slate-500">Last verified</p>
                      <p className="mt-1 text-xs font-semibold text-slate-900">{formatDateTime(platform.lastVerifiedAt)}</p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Credentials</p>
                    <div className="flex flex-wrap gap-2">
                      <CredentialPill label="API Key" configured={platform.hasApiKey} />
                      <CredentialPill label="API Secret" configured={platform.hasApiSecret} />
                      <CredentialPill label="Access Token" configured={platform.hasAccessToken} />
                      <CredentialPill label="Refresh Token" configured={platform.hasRefreshToken} />
                      <CredentialPill label="Cookies" configured={platform.hasCookies} />
                    </div>
                  </div>

                  {platform.errorMessage && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                      {platform.errorMessage}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => handleEdit(platform)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit className="h-4 w-4" />
                      Cấu hình
                    </button>
                    <button
                      onClick={() => handleVerify(platform)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      <Eye className="h-4 w-4" />
                      Verify config
                    </button>
                    <button
                      onClick={() => handleDelete(platform.configId)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {platforms.length === 0 && (
          <div className="rounded-3xl border border-dashed bg-white p-10 text-center text-slate-500">
            Chưa có integration nào ngoài AI Social Push.
          </div>
        )}

        {showAiModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-950">Cấu hình AI Social Push</h2>
                  <p className="mt-1 text-sm text-slate-500">API key thật chỉ gửi khi bạn nhập giá trị mới.</p>
                </div>
                <button onClick={() => setShowAiModal(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 space-y-4">
                <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={!!aiForm.enabled}
                    onChange={(event) => setAiForm({ ...aiForm, enabled: event.target.checked })}
                    className="h-5 w-5 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span className="font-semibold text-slate-900">Bật AI moderation/push</span>
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Model</label>
                    <input
                      type="text"
                      value={aiForm.model || ''}
                      onChange={(event) => setAiForm({ ...aiForm, model: event.target.value })}
                      className="w-full rounded-xl border px-3 py-2"
                      placeholder="gemini-2.5-flash-lite"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Gemini API Key</label>
                    <input
                      type="password"
                      value={aiApiKey}
                      onChange={(event) => setAiApiKey(event.target.value)}
                      className="w-full rounded-xl border px-3 py-2"
                      placeholder={aiSettings?.hasApiKey ? 'Đã cấu hình, để trống nếu không đổi' : 'Dán Gemini API key'}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Timeout (ms)</label>
                    <input
                      type="number"
                      value={aiForm.timeoutMs || 5000}
                      onChange={(event) => setAiForm({ ...aiForm, timeoutMs: Number(event.target.value) })}
                      className="w-full rounded-xl border px-3 py-2"
                      min={1000}
                      max={30000}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Risk threshold</label>
                    <input
                      type="number"
                      value={aiForm.riskThreshold || 60}
                      onChange={(event) => setAiForm({ ...aiForm, riskThreshold: Number(event.target.value) })}
                      className="w-full rounded-xl border px-3 py-2"
                      min={0}
                      max={100}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={handleSaveAi}
                  disabled={savingAi}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {savingAi ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                  Lưu AI
                </button>
                <button
                  onClick={() => setShowAiModal(false)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-5 w-5" />
                  Hủy
                </button>
              </div>
            </div>
          </div>
        )}

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-950">{editingId ? 'Cấu hình Integration' : 'Thêm Integration mới'}</h2>
                  <p className="mt-1 text-sm text-slate-500">Các ô secret luôn để trống khi edit; chỉ nhập khi muốn cập nhật secret mới.</p>
                </div>
                <button onClick={resetPlatformForm} className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Platform ID</label>
                    <input
                      type="text"
                      value={formData.platform || ''}
                      onChange={(event) => setFormData({ ...formData, platform: event.target.value })}
                      className="w-full rounded-xl border px-3 py-2 disabled:bg-slate-100"
                      placeholder="shopee"
                      disabled={!!editingId}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Display Name</label>
                    <input
                      type="text"
                      value={formData.displayName || ''}
                      onChange={(event) => setFormData({ ...formData, displayName: event.target.value })}
                      className="w-full rounded-xl border px-3 py-2"
                      placeholder="Shopee Vietnam"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Commission Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.commissionRate ?? 0}
                      onChange={(event) => setFormData({ ...formData, commissionRate: Number(event.target.value) })}
                      className="w-full rounded-xl border px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Cashback Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.cashbackRate ?? 0}
                      onChange={(event) => setFormData({ ...formData, cashbackRate: Number(event.target.value) })}
                      className="w-full rounded-xl border px-3 py-2"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border bg-slate-50 p-4">
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <KeyRound className="h-4 w-4" />
                    Credential updates
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">API Key</label>
                      <input
                        type="password"
                        value={credentialDrafts.apiKey}
                        onChange={(event) => setCredentialDrafts({ ...credentialDrafts, apiKey: event.target.value })}
                        className="w-full rounded-xl border px-3 py-2"
                        placeholder="Để trống nếu không đổi"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">API Secret</label>
                      <input
                        type="password"
                        value={credentialDrafts.apiSecret}
                        onChange={(event) => setCredentialDrafts({ ...credentialDrafts, apiSecret: event.target.value })}
                        className="w-full rounded-xl border px-3 py-2"
                        placeholder="Để trống nếu không đổi"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Access Token</label>
                      <input
                        type="password"
                        value={credentialDrafts.accessToken}
                        onChange={(event) => setCredentialDrafts({ ...credentialDrafts, accessToken: event.target.value })}
                        className="w-full rounded-xl border px-3 py-2"
                        placeholder="Để trống nếu không đổi"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Refresh Token</label>
                      <input
                        type="password"
                        value={credentialDrafts.refreshToken}
                        onChange={(event) => setCredentialDrafts({ ...credentialDrafts, refreshToken: event.target.value })}
                        className="w-full rounded-xl border px-3 py-2"
                        placeholder="Để trống nếu không đổi"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-medium text-slate-700">Cookies JSON</label>
                    <textarea
                      value={credentialDrafts.cookiesText}
                      onChange={(event) => setCredentialDrafts({ ...credentialDrafts, cookiesText: event.target.value })}
                      className="w-full rounded-xl border px-3 py-2 font-mono text-sm"
                      rows={7}
                      placeholder='{"SPC_EC":"xxx","SPC_F":"yyy"}'
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isActive)}
                    onChange={(event) => setFormData({ ...formData, isActive: event.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span className="text-sm font-semibold text-slate-900">Integration đang active</span>
                </label>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={savingPlatform}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {savingPlatform ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                  Lưu
                </button>
                <button
                  onClick={resetPlatformForm}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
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
