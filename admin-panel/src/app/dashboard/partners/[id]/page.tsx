'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  partnerAdminService,
  extensionLicenseService,
  PartnerDetail,
  ExtensionLicenseKey,
  ExtensionUsageLog,
} from '@/lib/api';
import {
  ArrowLeft, User, Mail, Crown, Calendar, AlertCircle,
  CheckCircle, XCircle, Globe, FileText, Activity,
  BarChart3, ExternalLink, Eye, RefreshCw, Link2,
  Palette, Package, MousePointerClick, Image, Key,
  Clock, Shield, Cpu, Search, Sparkles,
} from 'lucide-react';

type TabType = 'info' | 'links' | 'branding' | 'subscription' | 'usage' | 'landing-pages' | 'assets';

export default function PartnerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated } = useAuthStore();
  const [partner, setPartner] = useState<PartnerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Extension license lazy-load state
  const [extensionKeys, setExtensionKeys] = useState<ExtensionLicenseKey[]>([]);
  const [extensionKeysTotal, setExtensionKeysTotal] = useState(0);
  const [extensionKeysLoading, setExtensionKeysLoading] = useState(false);
  const [extensionKeysLoaded, setExtensionKeysLoaded] = useState(false);

  const [extensionUsage, setExtensionUsage] = useState<ExtensionUsageLog[]>([]);
  const [extensionUsageTotal, setExtensionUsageTotal] = useState(0);
  const [extensionUsageLoading, setExtensionUsageLoading] = useState(false);
  const [extensionUsageLoaded, setExtensionUsageLoaded] = useState(false);

  const partnerId = params?.id as string;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const fetchPartner = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await partnerAdminService.getById(partnerId);
      if (response.success) {
        setPartner(response.data);
      } else {
        setError('Không thể tải thông tin đối tác');
      }
    } catch (err: unknown) {
      console.error('Failed to fetch partner:', err);
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr.response?.data?.message || 'Không thể tải thông tin đối tác');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && partnerId) {
      fetchPartner();
    }
  }, [isAuthenticated, partnerId]);

  // Lazy load extension keys when subscription tab is selected
  const fetchExtensionKeys = useCallback(async () => {
    if (!partner || extensionKeysLoaded) return;
    try {
      setExtensionKeysLoading(true);
      const response = await extensionLicenseService.getKeys({ userId: partner.userId, limit: 50 });
      if (response.success) {
        setExtensionKeys(response.data.items);
        setExtensionKeysTotal(response.data.total);
      }
    } catch (err) {
      console.error('Failed to fetch extension keys:', err);
    } finally {
      setExtensionKeysLoading(false);
      setExtensionKeysLoaded(true);
    }
  }, [partner, extensionKeysLoaded]);

  // Lazy load extension usage when usage tab is selected
  const fetchExtensionUsage = useCallback(async () => {
    if (!partner || extensionUsageLoaded) return;
    try {
      setExtensionUsageLoading(true);
      const response = await extensionLicenseService.getUsage({ userId: partner.userId, days: 30, limit: 50 });
      if (response.success) {
        setExtensionUsage(response.data.items);
        setExtensionUsageTotal(response.data.total);
      }
    } catch (err) {
      console.error('Failed to fetch extension usage:', err);
    } finally {
      setExtensionUsageLoading(false);
      setExtensionUsageLoaded(true);
    }
  }, [partner, extensionUsageLoaded]);

  useEffect(() => {
    if (activeTab === 'subscription' && partner) {
      fetchExtensionKeys();
    }
  }, [activeTab, partner, fetchExtensionKeys]);

  useEffect(() => {
    if (activeTab === 'usage' && partner) {
      fetchExtensionUsage();
    }
  }, [activeTab, partner, fetchExtensionUsage]);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleStatusToggle = async () => {
    if (!partner) return;
    const newStatus = partner.status === 'active' ? 'suspended' : 'active';
    try {
      setActionLoading(true);
      const response = await partnerAdminService.updateStatus(partnerId, newStatus);
      if (response.success) {
        setPartner({ ...partner, status: newStatus });
        showSuccess(`Đã ${newStatus === 'active' ? 'kích hoạt' : 'tạm ngưng'} đối tác`);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr.response?.data?.message || 'Không thể cập nhật trạng thái');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTierChange = async (newTier: 'free' | 'pro' | 'ultra') => {
    if (!partner || partner.tier === newTier) return;
    try {
      setActionLoading(true);
      const response = await partnerAdminService.updateTier(partnerId, newTier);
      if (response.success) {
        setPartner({ ...partner, tier: newTier });
        showSuccess(`Đã cập nhật tier thành ${newTier.toUpperCase()}`);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr.response?.data?.message || 'Không thể cập nhật tier');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const getTierBadge = (tier: string) => {
    const styles: Record<string, string> = {
      free: 'bg-gray-100 text-gray-700',
      pro: 'bg-blue-100 text-blue-700',
      ultra: 'bg-purple-100 text-purple-700',
    };
    const labels: Record<string, string> = {
      free: 'Free',
      pro: 'Pro',
      ultra: 'Ultra',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[tier] || 'bg-gray-100 text-gray-800'}`}>
        <Crown className="h-3 w-3" />
        {labels[tier] || tier}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: 'bg-green-100 text-green-700',
      suspended: 'bg-red-100 text-red-700',
      pending: 'bg-yellow-100 text-yellow-700',
    };
    const labels: Record<string, string> = {
      active: 'Hoạt động',
      suspended: 'Tạm ngưng',
      pending: 'Chờ duyệt',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const tabs = [
    { key: 'info' as TabType, label: 'Thông tin', icon: User },
    { key: 'links' as TabType, label: 'Liên kết', icon: Link2 },
    { key: 'branding' as TabType, label: 'Tùy chỉnh', icon: Palette },
    { key: 'subscription' as TabType, label: 'Gói dịch vụ', icon: Package },
    { key: 'usage' as TabType, label: 'Sử dụng', icon: BarChart3 },
    { key: 'landing-pages' as TabType, label: 'Trang đích', icon: FileText },
    { key: 'assets' as TabType, label: 'Tài sản', icon: Image },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back button & header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard/partners')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">Chi tiết đối tác</h1>
            <p className="text-gray-500 mt-1">
              {partner ? `#${partner.partnerId} - ${partner.displayName || partner.nickname}` : 'Đang tải...'}
            </p>
          </div>
          <button
            onClick={fetchPartner}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        {/* Success message */}
        {successMessage && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
              <span className="text-green-700">{successMessage}</span>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && !partner && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 bg-gray-200 rounded-full" />
                <div className="space-y-2 flex-1">
                  <div className="h-5 bg-gray-200 rounded w-48" />
                  <div className="h-4 bg-gray-200 rounded w-32" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 animate-pulse">
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded w-full" />
                ))}
              </div>
            </div>
          </div>
        )}

        {partner && (
          <>
            {/* Profile Card */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex flex-col md:flex-row md:items-start gap-6">
                {/* Avatar */}
                <div className="flex-shrink-0">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center text-white font-bold text-2xl overflow-hidden">
                    {partner.logoUrl ? (
                      <img src={partner.logoUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
                    ) : (
                      partner.nickname?.charAt(0)?.toUpperCase() || 'P'
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <h2 className="text-xl font-bold text-gray-900">
                      {partner.displayName || partner.nickname}
                    </h2>
                    <div className="flex items-center gap-2">
                      {getTierBadge(partner.tier)}
                      {getStatusBadge(partner.status)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Nickname:</span>
                      <span className="ml-2 font-medium text-gray-900">{partner.nickname}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Partner ID:</span>
                      <span className="ml-2 font-medium text-gray-900">#{partner.partnerId}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">User ID:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        <button
                          onClick={() => router.push(`/dashboard/users/${partner.userId}`)}
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          #{partner.userId} <ExternalLink className="h-3 w-3" />
                        </button>
                      </span>
                    </div>
                    {partner.subscriptionExpiresAt && (
                      <div>
                        <span className="text-gray-500">Hết hạn gói:</span>
                        <span className="ml-2 font-medium text-gray-900">{formatDate(partner.subscriptionExpiresAt)}</span>
                      </div>
                    )}
                    {partner.autoRenew !== undefined && (
                      <div>
                        <span className="text-gray-500">Tự động gia hạn:</span>
                        <span className={`ml-2 font-medium ${partner.autoRenew ? 'text-green-600' : 'text-gray-500'}`}>
                          {partner.autoRenew ? 'Bật' : 'Tắt'}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-500">Ngày tạo:</span>
                      <span className="ml-1 text-gray-900">{formatDate(partner.createdAt)}</span>
                    </div>
                  </div>

                  {/* Linked user */}
                  {partner.user && (
                    <div className="border-t pt-4 mt-4">
                      <h3 className="text-sm font-semibold text-gray-700 mb-2">Tài khoản liên kết</h3>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-900">{partner.user.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-900">{partner.user.fullName}</span>
                        </div>
                        <button
                          onClick={() => router.push(`/dashboard/users/${partner.userId}`)}
                          className="text-blue-600 hover:underline text-sm inline-flex items-center gap-1"
                        >
                          Xem user <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 min-w-[200px]">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Trạng thái</label>
                    <button
                      onClick={handleStatusToggle}
                      disabled={actionLoading}
                      className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                        partner.status === 'active'
                          ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                          : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                      }`}
                    >
                      {partner.status === 'active' ? (
                        <>
                          <XCircle className="h-4 w-4" />
                          Tạm ngưng
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          Kích hoạt
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Tier</label>
                    <select
                      value={partner.tier}
                      onChange={(e) => handleTierChange(e.target.value as 'free' | 'pro' | 'ultra')}
                      disabled={actionLoading}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm disabled:opacity-50"
                    >
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="ultra">Ultra</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-lg shadow">
              <div className="border-b border-gray-200">
                <nav className="flex overflow-x-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === tab.key
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <tab.icon className="h-4 w-4" />
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6">
                {/* Tab 1: Thông tin */}
                {activeTab === 'info' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Thông tin chi tiết</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <InfoRow label="Partner ID" value={`#${partner.partnerId}`} />
                      <InfoRow label="Nickname" value={partner.nickname} />
                      <InfoRow label="Tên hiển thị" value={partner.displayName} />
                      <InfoRow label="Tier" value={<>{getTierBadge(partner.tier)}</>} />
                      <InfoRow label="Trạng thái" value={<>{getStatusBadge(partner.status)}</>} />
                      <InfoRow label="User ID" value={
                        <button
                          onClick={() => router.push(`/dashboard/users/${partner.userId}`)}
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          #{partner.userId} <ExternalLink className="h-3 w-3" />
                        </button>
                      } />
                      {partner.user && (
                        <>
                          <InfoRow label="Email" value={partner.user.email} />
                          <InfoRow label="Họ tên" value={partner.user.fullName} />
                        </>
                      )}
                      {partner.description && <InfoRow label="Mô tả" value={partner.description} className="md:col-span-2" />}
                      <InfoRow label="Ngày tạo" value={formatDate(partner.createdAt)} />
                      {partner.updatedAt && <InfoRow label="Cập nhật cuối" value={formatDate(partner.updatedAt)} />}
                    </div>

                    {/* Subscription dates */}
                    {(partner.subscriptionStartsAt || partner.subscriptionExpiresAt) && (
                      <div className="border-t pt-6">
                        <h4 className="text-md font-semibold text-gray-800 mb-4">Thông tin gói đăng ký</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {partner.subscriptionStartsAt && (
                            <InfoRow label="Bắt đầu gói" value={formatDate(partner.subscriptionStartsAt)} />
                          )}
                          {partner.subscriptionExpiresAt && (
                            <InfoRow label="Hết hạn gói" value={formatDate(partner.subscriptionExpiresAt)} />
                          )}
                          <InfoRow label="Tự động gia hạn" value={
                            <span className={partner.autoRenew ? 'text-green-600 font-medium' : 'text-gray-500'}>
                              {partner.autoRenew ? 'Bật' : 'Tắt'}
                            </span>
                          } />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 2: Liên kết */}
                {activeTab === 'links' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Liên kết & Affiliate</h3>

                    {/* Affiliate IDs */}
                    <div>
                      <h4 className="text-md font-semibold text-gray-800 mb-4">Affiliate ID</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InfoRow label="Shopee Affiliate ID" value={partner.shopeeAffiliateId || <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                        <InfoRow label="Lazada Affiliate ID" value={partner.lazadaAffiliateId || <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                        <InfoRow label="TikTok Affiliate ID" value={partner.tiktokAffiliateId || <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                        <InfoRow label="AccessTrade ID" value={partner.accesstradeId || <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                      </div>
                    </div>

                    {/* URLs */}
                    <div className="border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-800 mb-4">URL liên kết</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InfoRow label="Website" value={
                          partner.websiteUrl ? (
                            <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                              {partner.websiteUrl} <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : <span className="text-gray-400 italic">Chưa thiết lập</span>
                        } />
                        <InfoRow label="Fanpage" value={
                          partner.fanpageUrl ? (
                            <a href={partner.fanpageUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                              {partner.fanpageUrl} <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : <span className="text-gray-400 italic">Chưa thiết lập</span>
                        } />
                      </div>
                    </div>

                    {/* API Key */}
                    <div className="border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-800 mb-4">API Key</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InfoRow label="API Key Prefix" value={
                          partner.apiKeyPrefix ? (
                            <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-sm">{partner.apiKeyPrefix}...</span>
                          ) : <span className="text-gray-400 italic">Chưa thiết lập</span>
                        } />
                        <InfoRow label="Ngày tạo API Key" value={partner.apiKeyCreatedAt ? formatDate(partner.apiKeyCreatedAt) : <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                        <InfoRow label="Lần dùng cuối API Key" value={partner.apiKeyLastUsed ? formatDate(partner.apiKeyLastUsed) : <span className="text-gray-400 italic">Chưa sử dụng</span>} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3: Tùy chỉnh (Branding) */}
                {activeTab === 'branding' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Tùy chỉnh & Thương hiệu</h3>

                    {/* Logo & Favicon */}
                    <div>
                      <h4 className="text-md font-semibold text-gray-800 mb-4">Hình ảnh</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex flex-col gap-2">
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Logo</span>
                          {partner.logoUrl ? (
                            <div className="border rounded-lg p-3 bg-gray-50">
                              <img src={partner.logoUrl} alt="Logo" className="h-16 w-auto object-contain rounded" />
                              <p className="text-xs text-gray-500 mt-2 break-all">{partner.logoUrl}</p>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Chưa thiết lập</span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Favicon</span>
                          {partner.faviconUrl ? (
                            <div className="border rounded-lg p-3 bg-gray-50">
                              <img src={partner.faviconUrl} alt="Favicon" className="h-8 w-auto object-contain rounded" />
                              <p className="text-xs text-gray-500 mt-2 break-all">{partner.faviconUrl}</p>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Chưa thiết lập</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* OG Image */}
                    {partner.ogImageUrl && (
                      <div className="border-t pt-6">
                        <h4 className="text-md font-semibold text-gray-800 mb-4">OG Image</h4>
                        <div className="border rounded-lg p-3 bg-gray-50">
                          <img src={partner.ogImageUrl} alt="OG Image" className="max-h-48 w-auto object-contain rounded" />
                          <p className="text-xs text-gray-500 mt-2 break-all">{partner.ogImageUrl}</p>
                        </div>
                      </div>
                    )}

                    {/* SEO */}
                    <div className="border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-800 mb-4">SEO</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InfoRow label="SEO Title" value={partner.seoTitle || <span className="text-gray-400 italic">Chưa thiết lập</span>} />
                        <InfoRow label="SEO Description" value={partner.seoDescription || <span className="text-gray-400 italic">Chưa thiết lập</span>} className="md:col-span-2" />
                      </div>
                    </div>

                    {/* Theme Config */}
                    <div className="border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-800 mb-4">Cấu hình giao diện</h4>
                      {partner.themeConfig && Object.keys(partner.themeConfig).length > 0 ? (
                        <div className="bg-gray-50 border rounded-lg p-4">
                          <pre className="text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap">
                            {JSON.stringify(partner.themeConfig, null, 2)}
                          </pre>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">Chưa thiết lập</span>
                      )}
                    </div>

                    {/* Floating Icons */}
                    <div className="border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-800 mb-4">Floating Icons</h4>
                      {partner.floatingIcons && partner.floatingIcons.length > 0 ? (
                        <div className="bg-gray-50 border rounded-lg p-4">
                          <pre className="text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap">
                            {JSON.stringify(partner.floatingIcons, null, 2)}
                          </pre>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">Chưa thiết lập</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 4: Gói dịch vụ */}
                {activeTab === 'subscription' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Lịch sử gói đăng ký</h3>
                    {partner.subscriptionHistory && partner.subscriptionHistory.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tier</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bắt đầu</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kết thúc</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Số tiền</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {partner.subscriptionHistory.map((sub) => (
                              <tr key={sub.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 text-sm text-gray-500">#{sub.id}</td>
                                <td className="px-6 py-4">{getTierBadge(sub.tier)}</td>
                                <td className="px-6 py-4 text-sm text-gray-900">{formatDate(sub.startDate)}</td>
                                <td className="px-6 py-4 text-sm text-gray-900">{sub.endDate ? formatDate(sub.endDate) : '—'}</td>
                                <td className="px-6 py-4 text-sm font-medium text-gray-900">{formatCurrency(sub.amount)}</td>
                                <td className="px-6 py-4">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    sub.status === 'active' ? 'bg-green-100 text-green-700' :
                                    sub.status === 'expired' ? 'bg-gray-100 text-gray-700' :
                                    sub.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                    'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {sub.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <Activity className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p>Chưa có lịch sử gói đăng ký</p>
                      </div>
                    )}

                    {/* Extension License section */}
                    <div className="border-t pt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Key className="h-5 w-5" />
                        Extension License
                      </h3>
                      {extensionKeysLoading ? (
                        <div className="space-y-3 animate-pulse">
                          {[...Array(3)].map((_, i) => (
                            <div key={i} className="h-10 bg-gray-200 rounded w-full" />
                          ))}
                        </div>
                      ) : extensionKeys.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License Key</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gói</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chu kỳ</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thiết bị</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hết hạn</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {extensionKeys.map((key) => (
                                <tr key={key.id} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-sm font-mono text-gray-900">{key.licenseKey}</td>
                                  <td className="px-4 py-3 text-sm text-gray-900">{key.plan?.displayName || `Plan #${key.planId}`}</td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{key.billingCycle}</td>
                                  <td className="px-4 py-3">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                      key.status === 'active' ? 'bg-green-100 text-green-700' :
                                      key.status === 'revoked' ? 'bg-red-100 text-red-700' :
                                      key.status === 'expired' ? 'bg-gray-100 text-gray-700' :
                                      'bg-yellow-100 text-yellow-700'
                                    }`}>
                                      {key.status}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-900">
                                    <span className="flex items-center gap-1">
                                      <Cpu className="h-3 w-3 text-gray-400" />
                                      {key.activeDevices?.length || 0}/{key.maxDevices}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-500">{key.expiresAt ? formatDate(key.expiresAt) : '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {extensionKeysTotal > extensionKeys.length && (
                            <p className="text-sm text-gray-500 mt-3">Hiển thị {extensionKeys.length}/{extensionKeysTotal} license keys</p>
                          )}
                        </div>
                      ) : extensionKeysLoaded ? (
                        <div className="text-center py-8 text-gray-500">
                          <Key className="h-10 w-10 mx-auto text-gray-300 mb-3" />
                          <p>Chưa có extension license nào</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Tab 5: Sử dụng */}
                {activeTab === 'usage' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Thống kê sử dụng API</h3>
                    {partner.apiUsage ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                          label="Tổng request"
                          value={formatNumber(partner.apiUsage.totalRequests)}
                          icon={BarChart3}
                          color="blue"
                        />
                        <StatCard
                          label="Hôm nay"
                          value={formatNumber(partner.apiUsage.requestsToday)}
                          icon={Activity}
                          color="green"
                        />
                        <StatCard
                          label="Tháng này"
                          value={formatNumber(partner.apiUsage.requestsThisMonth)}
                          icon={BarChart3}
                          color="purple"
                        />
                        <StatCard
                          label="Request cuối"
                          value={partner.apiUsage.lastRequestAt ? formatDate(partner.apiUsage.lastRequestAt) : '—'}
                          icon={Clock}
                          color="orange"
                          small
                        />
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <BarChart3 className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p>Chưa có dữ liệu sử dụng API</p>
                      </div>
                    )}

                    {/* Extension Usage section */}
                    <div className="border-t pt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        Extension Usage (30 ngày gần nhất)
                      </h3>
                      {extensionUsageLoading ? (
                        <div className="space-y-3 animate-pulse">
                          {[...Array(3)].map((_, i) => (
                            <div key={i} className="h-10 bg-gray-200 rounded w-full" />
                          ))}
                        </div>
                      ) : extensionUsage.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thời gian</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hành động</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Từ khóa</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Số lượng</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {extensionUsage.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(log.createdAt)}</td>
                                  <td className="px-4 py-3">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                      {log.action}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-900">
                                    {log.keyword ? (
                                      <span className="flex items-center gap-1">
                                        <Search className="h-3 w-3 text-gray-400" />
                                        {log.keyword}
                                      </span>
                                    ) : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-900">{formatNumber(log.itemsCount)}</td>
                                  <td className="px-4 py-3 text-sm text-gray-500 font-mono">{log.ipAddress || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {extensionUsageTotal > extensionUsage.length && (
                            <p className="text-sm text-gray-500 mt-3">Hiển thị {extensionUsage.length}/{extensionUsageTotal} bản ghi</p>
                          )}
                        </div>
                      ) : extensionUsageLoaded ? (
                        <div className="text-center py-8 text-gray-500">
                          <Activity className="h-10 w-10 mx-auto text-gray-300 mb-3" />
                          <p>Chưa có dữ liệu sử dụng extension</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Tab 6: Trang đích (Landing Pages) */}
                {activeTab === 'landing-pages' && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Trang đích</h3>
                    {partner.landingPages && partner.landingPages.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tiêu đề</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slug</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lượt xem</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lượt click</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày tạo</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hành động</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {partner.landingPages.map((page) => (
                              <tr key={page.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 text-sm text-gray-500">#{page.id}</td>
                                <td className="px-6 py-4 text-sm font-medium text-gray-900">{page.title}</td>
                                <td className="px-6 py-4 text-sm text-gray-500 font-mono">{page.slug}</td>
                                <td className="px-6 py-4">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    page.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                                  }`}>
                                    {page.isActive ? 'Hoạt động' : 'Tắt'}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900">
                                  <div className="flex items-center gap-1">
                                    <Eye className="h-4 w-4 text-gray-400" />
                                    {formatNumber(page.viewCount)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-900">
                                  <div className="flex items-center gap-1">
                                    <MousePointerClick className="h-4 w-4 text-gray-400" />
                                    {formatNumber((page as { clickCount?: number }).clickCount || 0)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">{formatDate(page.createdAt)}</td>
                                <td className="px-6 py-4 text-sm">
                                  <a
                                    href={`/${partner.nickname}/${page.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline inline-flex items-center gap-1"
                                  >
                                    Xem <ExternalLink className="h-3 w-3" />
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <FileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                        <p>Chưa có trang đích nào</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 7: Tài sản */}
                {activeTab === 'assets' && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Tài sản</h3>
                    <div className="text-center py-16 text-gray-500">
                      <Sparkles className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                      <p className="text-lg font-medium text-gray-600">Sắp ra mắt</p>
                      <p className="text-sm text-gray-400 mt-2">Tính năng quản lý tài sản sáng tạo đang được phát triển</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

// Helper components

function InfoRow({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1 ${className || ''}`}>
      <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
      <span className="text-sm text-gray-900">{value}</span>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, small }: {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
  small?: boolean;
}) {
  const colorStyles: Record<string, string> = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
  };

  return (
    <div className="bg-white border rounded-lg p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`font-bold text-gray-900 mt-1 ${small ? 'text-sm' : 'text-2xl'}`}>{value}</p>
        </div>
        <div className={`${colorStyles[color] || 'bg-gray-500'} p-3 rounded-lg`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </div>
  );
}
