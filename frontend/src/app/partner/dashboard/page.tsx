'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  Rocket,
  Zap,
  Crown,
  FileText,
  Key,
  Settings,
  BarChart3,
  CreditCard,
  Loader2,
  ArrowRight,
} from 'lucide-react';

interface PartnerProfile {
  partnerId: number;
  nickname: string;
  displayName: string;
  tier: string;
}

interface PartnerAnalytics {
  currentMonth: {
    requests: number;
    converts: number;
    views: number;
    clicks: number;
  };
  tier: string;
  limit: number;
}

const tierConfig: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  free: { icon: Rocket, color: 'text-gray-700', bg: 'bg-gray-100', label: 'Free' },
  pro: { icon: Zap, color: 'text-orange-700', bg: 'bg-orange-100', label: 'Pro' },
  ultra: { icon: Crown, color: 'text-purple-700', bg: 'bg-purple-100', label: 'Ultra' },
};

export default function PartnerDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [analytics, setAnalytics] = useState<PartnerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [notRegistered, setNotRegistered] = useState(false);
  const [error, setError] = useState('');

  // Registration form
  const [nickname, setNickname] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=/partner/dashboard');
      return;
    }
    loadProfile();
  }, [isAuthenticated, authLoading]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/partner/profile');
      setProfile(res.data.data || res.data);
      setNotRegistered(false);
      // Load analytics
      try {
        const analyticsRes = await api.get('/partner/analytics');
        setAnalytics(analyticsRes.data.data || analyticsRes.data);
      } catch {
        // analytics optional
      }
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 403) {
        setNotRegistered(true);
      } else {
        setError('Không thể tải thông tin partner.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !displayName.trim()) {
      setRegError('Vui lòng nhập đầy đủ thông tin.');
      return;
    }
    setRegistering(true);
    setRegError('');
    try {
      await api.post('/partner/register', { nickname: nickname.trim(), displayName: displayName.trim() });
      await loadProfile();
    } catch (err: any) {
      setRegError(err?.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.');
    } finally {
      setRegistering(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto mt-20 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <button onClick={loadProfile} className="text-orange-600 hover:underline">
          Thử lại
        </button>
      </div>
    );
  }

  // Registration form
  if (notRegistered) {
    return (
      <div className="max-w-lg mx-auto mt-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center mx-auto mb-4">
              <Rocket className="w-8 h-8 text-orange-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Đăng ký Partner</h1>
            <p className="text-gray-500 mt-2">Tạo tài khoản partner để sử dụng các công cụ affiliate</p>
          </div>
          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nickname</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="vd: vunven-partner"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition"
              />
              <p className="text-xs text-gray-400 mt-1">Định danh đối tác: <strong>{nickname || 'nickname'}</strong></p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên hiển thị</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="vd: VunVen Deals"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition"
              />
            </div>
            {regError && <p className="text-red-500 text-sm">{regError}</p>}
            <button
              type="submit"
              disabled={registering}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-orange-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {registering ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
              {registering ? 'Đang đăng ký...' : 'Đăng ký Partner'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Dashboard overview
  const tier = tierConfig[profile?.tier || 'free'] || tierConfig.free;
  const TierIcon = tier.icon;

  const quickActions = [
    { label: 'Landing Pages', href: '/partner/dashboard/pages', icon: FileText, color: 'text-blue-600 bg-blue-50' },
    { label: 'API Keys', href: '/partner/dashboard/api-keys', icon: Key, color: 'text-green-600 bg-green-50' },
    { label: 'Cài đặt', href: '/partner/dashboard/settings', icon: Settings, color: 'text-gray-600 bg-gray-50' },
    { label: 'Gói dịch vụ', href: '/partner/dashboard/subscription', icon: CreditCard, color: 'text-orange-600 bg-orange-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Xin chào, {profile?.displayName}</h1>
          <p className="text-gray-500 mt-1">Tổng quan tài khoản partner của bạn</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${tier.color} ${tier.bg}`}>
            <TierIcon className="w-4 h-4" />
            {tier.label}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm text-gray-500">API Requests tháng này</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {analytics?.currentMonth?.requests ?? 0}
            <span className="text-sm font-normal text-gray-400">/{analytics?.limit ?? 500}</span>
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Truy cập nhanh</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickActions.map((action) => (
            <button
              key={action.href}
              onClick={() => router.push(action.href)}
              className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-gray-200 hover:border-orange-300 hover:shadow-md transition-all group"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${action.color}`}>
                <action.icon className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-gray-700 group-hover:text-orange-600">{action.label}</span>
              <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-orange-400 transition-colors" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
