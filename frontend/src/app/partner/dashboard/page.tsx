'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { FadeInView } from '@/components/ui/fade-in-view';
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

const tierConfig: Record<string, { icon: React.ElementType; label: string }> = {
  free: { icon: Rocket, label: 'Free' },
  pro: { icon: Zap, label: 'Pro' },
  ultra: { icon: Crown, label: 'Ultra' },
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
        <Loader2 className="w-8 h-8 animate-spin text-[var(--vv-primary)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto mt-20 text-center">
        <p className="text-body-sm text-[var(--vv-error)] mb-4">{error}</p>
        <Button variant="tertiary" onClick={loadProfile}>
          Thử lại
        </Button>
      </div>
    );
  }

  // Registration form
  if (notRegistered) {
    return (
      <div className="max-w-lg mx-auto mt-12">
        <FadeInView>
          <div className="bg-canvas rounded-md border border-hairline shadow-card p-8">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full bg-surface-soft flex items-center justify-center mx-auto mb-4">
                <Rocket className="w-7 h-7 text-ink" />
              </div>
              <h1 className="text-display-lg text-ink">Đăng ký Partner</h1>
              <p className="text-body-sm text-vv-textMuted mt-2">Tạo tài khoản partner để sử dụng các công cụ affiliate</p>
            </div>
            <form onSubmit={handleRegister} className="space-y-5">
              <TextInput
                label="Nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="vd: vunven-partner"
                helper={`Định danh đối tác: ${nickname || 'nickname'}`}
              />
              <TextInput
                label="Tên hiển thị"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="vd: VunVen Deals"
              />
              {regError && <p className="text-body-sm text-[var(--vv-error)]">{regError}</p>}
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                disabled={registering}
              >
                {registering ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
                {registering ? 'Đang đăng ký...' : 'Đăng ký Partner'}
              </Button>
            </form>
          </div>
        </FadeInView>
      </div>
    );
  }

  // Dashboard overview
  const tier = tierConfig[profile?.tier || 'free'] || tierConfig.free;
  const TierIcon = tier.icon;

  const quickActions = [
    { label: 'Landing Pages', href: '/partner/dashboard/pages', icon: FileText },
    { label: 'API Keys', href: '/partner/dashboard/api-keys', icon: Key },
    { label: 'Cài đặt', href: '/partner/dashboard/settings', icon: Settings },
    { label: 'Gói dịch vụ', href: '/partner/dashboard/subscription', icon: CreditCard },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <FadeInView>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-display-lg text-ink">Xin chào, {profile?.displayName}</h1>
            <p className="text-body-sm text-vv-textMuted mt-1">Tổng quan tài khoản partner của bạn</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-body-sm font-medium bg-surface-soft text-ink">
              <TierIcon className="w-4 h-4" />
              {tier.label}
            </span>
          </div>
        </div>
      </FadeInView>

      {/* Stats Card */}
      <FadeInView delay={0.1}>
        <div className="rounded-md border border-hairline bg-canvas p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-ink" />
            </div>
            <span className="text-body-sm text-vv-textMuted">API Requests tháng này</span>
          </div>
          <p className="text-display-md text-ink">
            {analytics?.currentMonth?.requests ?? 0}
            <span className="text-body-sm font-normal text-vv-textMuted ml-1">/{analytics?.limit ?? 500}</span>
          </p>
        </div>
      </FadeInView>

      {/* Quick Actions */}
      <FadeInView delay={0.2}>
        <div>
          <h2 className="text-title-md text-ink mb-4">Truy cập nhanh</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.map((action) => (
              <button
                key={action.href}
                onClick={() => router.push(action.href)}
                className="flex flex-col items-center gap-2 p-4 bg-canvas rounded-md border border-hairline hover:shadow-card transition-shadow group"
              >
                <div className="w-10 h-10 rounded-full bg-surface-soft flex items-center justify-center">
                  <action.icon className="w-5 h-5 text-ink" />
                </div>
                <span className="text-body-sm font-medium text-ink">{action.label}</span>
                <ArrowRight className="w-4 h-4 text-vv-textMuted group-hover:text-ink transition-colors" />
              </button>
            ))}
          </div>
        </div>
      </FadeInView>
    </div>
  );
}
