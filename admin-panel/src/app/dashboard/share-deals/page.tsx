'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import { 
  Share2, 
  Users, 
  ShoppingBag, 
  Coins, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Loader2,
  TrendingUp,
  Eye,
  Trophy,
  RefreshCw,
  Clock,
  Gift,
  Calendar,
  Settings,
  Zap,
  Target,
  Award,
  ArrowUpRight,
  BarChart3,
  Play,
} from 'lucide-react';

interface ShareDealStats {
  totalShareDeals: number;
  activeShareDeals: number;
  totalClicks: number;
  totalConversions: number;
  pendingConversions: number;
  approvedConversions: number;
  rejectedConversions: number;
  flaggedConversions: number;
  totalBonusXuPaid: number;
}

interface FlaggedConversion {
  id: number;
  shareCode: string;
  orderId: string;
  orderSn: string;
  orderAmount: number;
  bonusXu: number;
  fraudScore: number;
  fraudReasons: string[];
  status: string;
  createdAt: string;
  sharer: {
    id: number;
    name: string;
    refCode: string;
  };
  buyer?: {
    id: number;
    name: string;
  };
  productName?: string;
}

interface CronSettings {
  enabled: boolean;
  day: number;
  hour: number;
  minute: number;
  cronExpression: string;
  lastRun: string | null;
  nextRun: string | null;
}

interface FeatureSettings {
  enabled: boolean;
  bonusRate: number;
  ttlDays: number;
}

// Helper function to format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

// Format number with K, M suffix
function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export default function ShareDealsAdminPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<ShareDealStats | null>(null);
  const [flaggedConversions, setFlaggedConversions] = useState<FlaggedConversion[]>([]);
  const [cronSettings, setCronSettings] = useState<CronSettings | null>(null);
  const [featureSettings, setFeatureSettings] = useState<FeatureSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [triggeringCron, setTriggeringCron] = useState(false);
  const [togglingFeature, setTogglingFeature] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'flagged' | 'settings'>('overview');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [isAuthenticated, router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, flaggedRes, cronRes, featureRes] = await Promise.all([
        api.get('/admin/share-deals/stats'),
        api.get('/admin/share-deals/flagged'),
        api.get('/admin/share-deals/cron-settings').catch(() => ({ data: null })),
        api.get('/admin/share-deals/feature-settings').catch(() => ({ data: null })),
      ]);
      setStats(statsRes.data.data || statsRes.data);
      // Handle flagged response which returns { items: [], total: number }
      const flaggedData = flaggedRes.data.data || flaggedRes.data;
      setFlaggedConversions(flaggedData?.items || flaggedData || []);
      setCronSettings(cronRes.data?.data || cronRes.data || null);
      setFeatureSettings(featureRes.data?.data || featureRes.data || null);
    } catch (error) {
      console.error('Failed to fetch share deals data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!confirm('Bạn có chắc muốn DUYỆT conversion này? hạt gạo sẽ được cộng cho người chia sẻ.')) return;
    
    try {
      setProcessing(id);
      await api.post(`/admin/share-deals/${id}/approve`, {
        reviewNote: 'Approved by admin',
      });
      await fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể duyệt conversion');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id: number) => {
    const reason = prompt('Nhập lý do từ chối:');
    if (!reason) return;

    try {
      setProcessing(id);
      await api.post(`/admin/share-deals/${id}/reject`, {
        reviewNote: reason,
      });
      await fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể từ chối conversion');
    } finally {
      setProcessing(null);
    }
  };

  const handleRecalculateLeaderboard = async () => {
    if (!confirm('Bạn có chắc muốn tính lại bảng xếp hạng tháng này?')) return;

    try {
      setRecalculating(true);
      await api.post('/admin/share-deals/recalculate-leaderboard');
      alert('Đã tính lại bảng xếp hạng thành công!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể tính lại bảng xếp hạng');
    } finally {
      setRecalculating(false);
    }
  };

  const handleToggleCron = async () => {
    if (!cronSettings) return;
    
    const newEnabled = !cronSettings.enabled;
    const action = newEnabled ? 'BẬT' : 'TẮT';
    if (!confirm(`Bạn có chắc muốn ${action} auto-distribute rewards?`)) return;

    try {
      const res = await api.put('/admin/share-deals/cron-settings', {
        enabled: newEnabled,
      });
      setCronSettings(res.data.data || res.data);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể cập nhật cài đặt');
    }
  };

  const handleTriggerRewardDistribution = async () => {
    const month = prompt('Nhập tháng cần phát thưởng (ví dụ: 2026-01):', 
      new Date(Date.now() - 30*24*60*60*1000).toISOString().slice(0, 7)
    );
    if (!month) return;

    try {
      setTriggeringCron(true);
      const res = await api.post(`/admin/share-deals/trigger-cron?month=${month}`);
      const result = res.data.data || res.data;
      alert(`Đã phát thưởng thành công!\n\nTháng: ${result.periodMonth}\nSố người: ${result.totalDistributed}\nTổng hạt gạo: ${result.totalXu.toLocaleString()}`);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể phát thưởng');
    } finally {
      setTriggeringCron(false);
    }
  };

  const handleToggleFeature = async () => {
    const newEnabled = !featureSettings?.enabled;
    const action = newEnabled ? 'BẬT' : 'TẮT';
    const warning = newEnabled 
      ? 'Khi BẬT: Hệ thống sẽ tính bonus cho người chia sẻ khi có đơn hàng từ link Share Deal.' 
      : 'Khi TẮT: Đơn hàng vẫn được sync nhưng KHÔNG tính bonus Share Deal. Người chia sẻ sẽ không nhận thưởng.';
    
    if (!confirm(`${action} tính năng Share Deal?\n\n${warning}`)) return;

    try {
      setTogglingFeature(true);
      const res = await api.put('/admin/share-deals/feature-settings', {
        enabled: newEnabled,
      });
      setFeatureSettings(res.data.settings || res.data.data || res.data);
      alert(res.data.message || `Đã ${action} tính năng Share Deal`);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể cập nhật cài đặt');
    } finally {
      setTogglingFeature(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700">Đã duyệt</span>;
      case 'pending':
        return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-700">Chờ duyệt</span>;
      case 'flagged':
        return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-700">Nghi ngờ</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700">Từ chối</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">{status}</span>;
    }
  };

  const getFraudScoreColor = (score: number) => {
    if (score >= 70) return 'text-red-600 bg-red-50 border-red-200';
    if (score >= 40) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-emerald-600 bg-emerald-50 border-emerald-200';
  };

  // Calculate conversion rate
  const conversionRate = stats?.totalClicks 
    ? ((stats.totalConversions / stats.totalClicks) * 100).toFixed(1) 
    : '0';

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-blue-500 mx-auto mb-4" />
            <p className="text-gray-500">Đang tải dữ liệu...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
              <Share2 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Share Deal Dashboard</h1>
              <p className="text-blue-100 mt-1">
                Quản lý và theo dõi hiệu suất chương trình chia sẻ kiếm hạt gạo
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchData}
              className="px-4 py-2.5 bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-xl flex items-center gap-2 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Làm mới
            </button>
            <button
              onClick={handleRecalculateLeaderboard}
              disabled={recalculating}
              className="px-4 py-2.5 bg-white text-blue-600 rounded-xl hover:bg-blue-50 flex items-center gap-2 font-medium transition-all disabled:opacity-50"
            >
              {recalculating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trophy className="w-4 h-4" />
              )}
              Tính lại BXH
            </button>
          </div>
        </div>

        {/* Quick Stats in Header */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-blue-100 text-sm">Tổng Links</span>
              <Share2 className="w-5 h-5 text-blue-200" />
            </div>
            <p className="text-3xl font-bold mt-2">{formatNumber(stats?.totalShareDeals || 0)}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-blue-100 text-sm">Tổng Clicks</span>
              <Users className="w-5 h-5 text-blue-200" />
            </div>
            <p className="text-3xl font-bold mt-2">{formatNumber(stats?.totalClicks || 0)}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-blue-100 text-sm">Conversions</span>
              <ShoppingBag className="w-5 h-5 text-blue-200" />
            </div>
            <p className="text-3xl font-bold mt-2">{formatNumber(stats?.totalConversions || 0)}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-blue-100 text-sm">Hạt gạo đã phát</span>
              <Coins className="w-5 h-5 text-yellow-300" />
            </div>
            <p className="text-3xl font-bold mt-2 text-yellow-300">{formatNumber(stats?.totalBonusXuPaid || 0)}</p>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-amber-100 rounded-lg">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
              Pending
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.pendingConversions || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Chờ xử lý</p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-orange-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
              Flagged
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.flaggedConversions || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Cần xem xét</p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-emerald-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              Approved
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.approvedConversions || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Đã duyệt</p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-red-100 rounded-lg">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full">
              Rejected
            </span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.rejectedConversions || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Từ chối</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-6">
          <nav className="flex gap-1 -mb-px">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Tổng quan
              </div>
            </button>
            <button
              onClick={() => setActiveTab('flagged')}
              className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'flagged'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Eye className="w-4 h-4" />
              Cần xem xét
              {(stats?.flaggedConversions || 0) > 0 && (
                <span className="px-2 py-0.5 text-xs rounded-full bg-orange-500 text-white font-bold">
                  {stats?.flaggedConversions}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'settings'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Cài đặt Cron
              </div>
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 gap-6">
              {/* Performance Metrics */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-500" />
                  Hiệu suất
                </h3>
                
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-600">Tỷ lệ chuyển đổi</span>
                    <div className="flex items-center gap-1 text-emerald-600">
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-sm font-medium">+2.4%</span>
                    </div>
                  </div>
                  <p className="text-4xl font-bold text-blue-600">{conversionRate}%</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {stats?.totalConversions || 0} / {stats?.totalClicks || 0} clicks
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-gray-600">Links Active</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">{stats?.activeShareDeals || 0}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Gift className="w-4 h-4 text-purple-500" />
                      <span className="text-sm text-gray-600">Bonus Rate</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">10%</p>
                  </div>
                </div>
              </div>

              {/* Program Info */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-500" />
                  Thông tin chương trình
                </h3>

                <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Share2 className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="text-gray-700">Link TTL</span>
                    </div>
                    <span className="font-semibold text-gray-900">14 ngày</span>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Coins className="w-4 h-4 text-green-600" />
                      </div>
                      <span className="text-gray-700">Commission Rate</span>
                    </div>
                    <span className="font-semibold text-gray-900">10% of buyer's cashback</span>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Trophy className="w-4 h-4 text-purple-600" />
                      </div>
                      <span className="text-gray-700">Leaderboard Rewards</span>
                    </div>
                    <span className="font-semibold text-orange-600">Top 100</span>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-yellow-100 rounded-lg">
                        <Calendar className="w-4 h-4 text-yellow-600" />
                      </div>
                      <span className="text-gray-700">Reward Day</span>
                    </div>
                    <span className="font-semibold text-gray-900">Mỗi tháng ngày 4</span>
                  </div>
                </div>

                {/* Reward Tiers */}
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200">
                  <h4 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
                    <Gift className="w-4 h-4" />
                    Phần thưởng hàng tháng
                  </h4>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div className="bg-white rounded-lg p-2 border border-amber-200">
                      <div className="text-lg">🥇</div>
                      <p className="text-xs text-gray-600">Top 1</p>
                      <p className="font-bold text-amber-600">50K hạt gạo</p>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-gray-200">
                      <div className="text-lg">🥈</div>
                      <p className="text-xs text-gray-600">Top 2</p>
                      <p className="font-bold text-gray-600">30K hạt gạo</p>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-gray-200">
                      <div className="text-lg">🥉</div>
                      <p className="text-xs text-gray-600">Top 3</p>
                      <p className="font-bold text-gray-600">20K hạt gạo</p>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-gray-200">
                      <div className="text-sm">4-10</div>
                      <p className="text-xs text-gray-600">Top 4-10</p>
                      <p className="font-bold text-gray-600">5.5K hạt gạo</p>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-gray-200">
                      <div className="text-sm">11-100</div>
                      <p className="text-xs text-gray-600">Top 11-100</p>
                      <p className="font-bold text-gray-600">1K hạt gạo</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'flagged' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Conversions cần xem xét
                  </h3>
                  <p className="text-sm text-gray-500">
                    {flaggedConversions.length} conversion(s) bị nghi ngờ gian lận
                  </p>
                </div>
              </div>

              {flaggedConversions.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-10 h-10 text-emerald-500" />
                  </div>
                  <h4 className="text-lg font-medium text-gray-900 mb-2">Tất cả đã được xử lý!</h4>
                  <p className="text-gray-500">Không có conversions nào cần xem xét</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {flaggedConversions.map((conversion) => (
                    <div 
                      key={conversion.id} 
                      className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-200 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between gap-6">
                        <div className="flex-1">
                          {/* Header */}
                          <div className="flex items-center gap-3 mb-4">
                            {getStatusBadge(conversion.status)}
                            <span className={`px-3 py-1 text-xs font-medium rounded-full border ${getFraudScoreColor(conversion.fraudScore)}`}>
                              🎯 Fraud Score: {conversion.fraudScore}
                            </span>
                            <span className="text-sm text-gray-400">
                              {new Date(conversion.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>

                          {/* Info Grid */}
                          <div className="grid grid-cols-4 gap-4 mb-4">
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Người chia sẻ</p>
                              <p className="font-medium text-gray-900 truncate">
                                {conversion.sharer?.name || 'Unknown'}
                              </p>
                              <p className="text-xs text-blue-600">{conversion.sharer?.refCode}</p>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Người mua</p>
                              <p className="font-medium text-gray-900 truncate">
                                {conversion.buyer?.name || 'Không xác định'}
                              </p>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Order ID</p>
                              <p className="font-mono text-sm text-gray-900">{conversion.orderSn}</p>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Giá trị đơn</p>
                              <p className="font-medium text-gray-900">{formatCurrency(conversion.orderAmount)}</p>
                            </div>
                          </div>

                          {/* Fraud Reasons */}
                          {conversion.fraudReasons && conversion.fraudReasons.length > 0 && (
                            <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                              <p className="text-sm font-medium text-red-800 mb-2 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" />
                                Lý do nghi ngờ:
                              </p>
                              <ul className="text-sm text-red-700 space-y-1">
                                {conversion.fraudReasons.map((reason, index) => (
                                  <li key={index} className="flex items-start gap-2">
                                    <span className="text-red-400 mt-1">•</span>
                                    {reason}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Footer Info */}
                          <div className="flex items-center gap-4 mt-4 text-sm">
                            <span className="flex items-center gap-1 text-gray-500">
                              <Share2 className="w-3.5 h-3.5" />
                              {conversion.shareCode}
                            </span>
                            <span className="flex items-center gap-1 text-yellow-600 font-semibold">
                              <Coins className="w-3.5 h-3.5" />
                              +{conversion.bonusXu} hạt gạo
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col gap-2 flex-shrink-0">
                          <button
                            onClick={() => handleApprove(conversion.id)}
                            disabled={processing === conversion.id}
                            className="px-5 py-2.5 text-sm bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50 flex items-center gap-2 font-medium transition-colors"
                          >
                            {processing === conversion.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle className="w-4 h-4" />
                            )}
                            Duyệt
                          </button>
                          <button
                            onClick={() => handleReject(conversion.id)}
                            disabled={processing === conversion.id}
                            className="px-5 py-2.5 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center gap-2 font-medium transition-colors"
                          >
                            {processing === conversion.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
                            Từ chối
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-8">
              {/* Feature Toggle Section */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-gray-500" />
                  Tính năng Share Deal
                </h3>

                <div className={`rounded-xl p-5 border-2 ${
                  featureSettings?.enabled 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-red-50 border-red-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-lg ${
                        featureSettings?.enabled ? 'bg-green-500' : 'bg-red-500'
                      }`}>
                        <Share2 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          Share Deal: {featureSettings?.enabled ? 'Đang BẬT' : 'Đang TẮT'}
                        </h4>
                        <p className="text-sm text-gray-500">
                          {featureSettings?.enabled 
                            ? 'Người chia sẻ được nhận bonus khi có đơn hàng' 
                            : 'Tạm tắt - Đơn hàng được sync nhưng không tính bonus'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleToggleFeature}
                      disabled={togglingFeature}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 ${
                        featureSettings?.enabled
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-500 text-white hover:bg-green-600'
                      }`}
                    >
                      {togglingFeature ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : featureSettings?.enabled ? (
                        'Tắt'
                      ) : (
                        'Bật'
                      )}
                    </button>
                  </div>
                  
                  {!featureSettings?.enabled && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        <AlertTriangle className="w-4 h-4 inline mr-1" />
                        <strong>Lưu ý:</strong> Khi tắt tính năng, người chia sẻ sẽ KHÔNG nhận được bonus từ các đơn hàng mới.
                        Tính năng này phù hợp khi website mới mở và chưa có nhiều traffic.
                      </p>
                    </div>
                  )}
                  
                  {featureSettings && (
                    <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Bonus Rate:</span>
                        <span className="ml-2 font-medium">{featureSettings.bonusRate}%</span>
                      </div>
                      <div>
                        <span className="text-gray-500">TTL:</span>
                        <span className="ml-2 font-medium">{featureSettings.ttlDays} ngày</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Cron Settings Section */}
              <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5 text-gray-500" />
                Cài đặt Auto-Distribute Rewards
              </h3>

              {cronSettings ? (
                <div className="space-y-6">
                  {/* Status Card */}
                  <div className={`rounded-xl p-5 border-2 ${
                    cronSettings.enabled 
                      ? 'bg-emerald-50 border-emerald-200' 
                      : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-lg ${
                          cronSettings.enabled ? 'bg-emerald-500' : 'bg-gray-400'
                        }`}>
                          <Zap className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            Auto-Distribute: {cronSettings.enabled ? 'Đang BẬT' : 'Đang TẮT'}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {cronSettings.enabled 
                              ? 'Hệ thống sẽ tự động phát thưởng theo lịch' 
                              : 'Bạn cần phát thưởng thủ công'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handleToggleCron}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                          cronSettings.enabled
                            ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            : 'bg-emerald-500 text-white hover:bg-emerald-600'
                        }`}
                      >
                        {cronSettings.enabled ? 'Tắt' : 'Bật'}
                      </button>
                    </div>
                  </div>

                  {/* Schedule Info */}
                  <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Calendar className="w-4 h-4 text-blue-600" />
                        </div>
                        <span className="text-gray-700">Lịch chạy</span>
                      </div>
                      <code className="px-3 py-1 bg-gray-100 rounded-lg text-sm font-mono">
                        {cronSettings.cronExpression}
                      </code>
                    </div>
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <Clock className="w-4 h-4 text-purple-600" />
                        </div>
                        <span className="text-gray-700">Ngày phát thưởng</span>
                      </div>
                      <span className="font-medium text-gray-900">
                        Ngày {cronSettings.day} mỗi tháng, lúc {String(cronSettings.hour).padStart(2, '0')}:{String(cronSettings.minute).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        </div>
                        <span className="text-gray-700">Lần chạy trước</span>
                      </div>
                      <span className="font-medium text-gray-900">
                        {cronSettings.lastRun 
                          ? new Date(cronSettings.lastRun).toLocaleString('vi-VN')
                          : 'Chưa từng chạy'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <ArrowUpRight className="w-4 h-4 text-orange-600" />
                        </div>
                        <span className="text-gray-700">Lần chạy tiếp</span>
                      </div>
                      <span className="font-medium text-orange-600">
                        {cronSettings.nextRun 
                          ? new Date(cronSettings.nextRun).toLocaleString('vi-VN')
                          : '-'}
                      </span>
                    </div>
                  </div>

                  {/* Manual Trigger */}
                  <div className="bg-amber-50 rounded-xl p-5 border border-amber-200">
                    <h4 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
                      <Play className="w-4 h-4" />
                      Phát thưởng thủ công
                    </h4>
                    <p className="text-sm text-amber-700 mb-4">
                      Sử dụng chức năng này để phát thưởng cho một tháng cụ thể (thường dùng khi auto-distribute bị tắt hoặc cần chạy lại)
                    </p>
                    <button
                      onClick={handleTriggerRewardDistribution}
                      disabled={triggeringCron}
                      className="px-5 py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {triggeringCron ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Gift className="w-4 h-4" />
                      )}
                      Phát thưởng ngay
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>Không thể tải cài đặt cron</p>
                </div>
              )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </AdminLayout>
  );
}
