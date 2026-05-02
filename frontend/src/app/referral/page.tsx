'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api, { referralTierService } from '@/lib/api';
import { formatXu, copyToClipboard } from '@/lib/utils';
import toast from 'react-hot-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Copy,
  Share2,
  Users,
  Clock,
  CheckCircle2,
  Loader2,
  UserPlus,
  Star,
  ChevronRight,
} from 'lucide-react';
import FadeIn from '@/components/animata/effects/fade-in';

type ReferralTierView = {
  id: number;
  name: string;
  commissionRate?: number;
  commission_rate?: number;
  minReferrals?: number;
  min_referrals?: number;
};

const getTierCommission = (tier?: ReferralTierView | null) =>
  Number(tier?.commissionRate ?? tier?.commission_rate ?? 10);

const getTierMinReferrals = (tier?: ReferralTierView | null) =>
  Number(tier?.minReferrals ?? tier?.min_referrals ?? 0);

async function getReferralStats() {
  const response = await api.get('/referral/stats');
  return response.data.data || response.data;
}

async function getReferralHistory() {
  const response = await api.get('/referral/earnings');
  return response.data?.data?.data || response.data?.data || response.data || [];
}

export default function ReferralPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['referral-stats'],
    queryFn: getReferralStats,
    enabled: isAuthenticated,
  });

  const { data: referrals = [], isLoading: loadingHistory } = useQuery({
    queryKey: ['referral-history'],
    queryFn: getReferralHistory,
    enabled: isAuthenticated,
  });

  const { data: tierData } = useQuery({
    queryKey: ['referral-tier'],
    queryFn: async () => {
      const [tierRes, myTierRes] = await Promise.all([
        referralTierService.getTiers(),
        referralTierService.getMyTier(),
      ]);
      return {
        tiers: tierRes.data || [],
        myTier: myTierRes.data || null,
      };
    },
    enabled: isAuthenticated,
  });

  if (!isAuthenticated || !user) {
    return null;
  }

  const referralCode = user.referralCode || stats?.referralCode || 'N/A';
  const referralLink = typeof window !== 'undefined' 
    ? `${window.location.origin}/register?ref=${referralCode}`
    : '';
  const currentTier = (tierData?.myTier?.currentTier || tierData?.tiers?.[0] || null) as ReferralTierView | null;
  const nextTier = (tierData?.myTier?.nextTier || null) as ReferralTierView | null;
  const totalReferrals = Number(stats?.totalReferrals ?? tierData?.myTier?.totalReferrals ?? tierData?.myTier?.referralCount ?? 0);
  const tierProgress = Number(tierData?.myTier?.progress ?? (
    nextTier ? Math.min(100, Math.floor((totalReferrals / Math.max(1, getTierMinReferrals(nextTier))) * 100)) : 100
  ));

  const handleCopyCode = async () => {
    const success = await copyToClipboard(referralCode);
    if (success) {
      toast.success('Đã sao chép mã giới thiệu!');
    }
  };

  const handleCopyLink = async () => {
    const success = await copyToClipboard(referralLink);
    if (success) {
      toast.success('Đã sao chép link giới thiệu!');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Vun Vén - Nhận hạt gạo mua sắm',
          text: `Đăng ký ngay với mã ${referralCode} để nhận hạt gạo thưởng khi mua sắm!`,
          url: referralLink,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="container max-w-7xl px-4 py-5 md:px-6 md:py-8">
      <FadeIn direction="down" duration={0.5}>
        <div className="mb-5">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <a href="/dashboard" className="hover:text-foreground">Tổng quan</a>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">Giới thiệu bạn bè</span>
          </nav>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950 md:text-3xl">Giới thiệu bạn bè</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Mời bạn bè dùng Vun Vén và nhận hoa hồng khi đơn tích hạt gạo của họ được duyệt.
              </p>
            </div>
            <Button onClick={handleShare} className="h-10 rounded-xl bg-orange-500 hover:bg-orange-600">
              <Share2 className="mr-2 h-4 w-4" />
              Chia sẻ ngay
            </Button>
          </div>
        </div>
      </FadeIn>

      <div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Column - Stats & Referral Code */}
          <div className="space-y-5">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:grid-cols-3">
              {[
                ['Bạn bè đã mời', loadingStats ? '-' : totalReferrals.toLocaleString('vi-VN'), 'người', 'text-gray-950'],
                ['Thưởng đã nhận', loadingStats ? '-' : formatXu(stats?.totalEarnings || 0), '', 'text-green-600'],
                ['Đang chờ', loadingStats ? '-' : formatXu(stats?.pendingEarnings || 0), '', 'text-orange-600'],
              ].map(([label, value, unit, color]) => (
                <div key={label} className="border-b border-gray-100 p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
                  <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
                  {unit && <p className="mt-0.5 text-xs text-gray-400">{unit}</p>}
                </div>
              ))}
            </div>

            {/* Referral Tier Progress */}
            {tierData && (
              <FadeIn direction="up" delay={0.15}>
                <Card className="rounded-xl border-gray-200 shadow-sm">
                  <CardContent className="pt-6">
                    <div className="mb-4 flex items-center gap-3">
                      <Star className="h-5 w-5 text-orange-500" />
                      <div>
                        <h3 className="font-semibold text-gray-900">Hạng giới thiệu: {currentTier?.name || 'Cơ bản'}</h3>
                        <p className="text-sm text-gray-500">
                          Hoa hồng: <span className="font-bold text-orange-600">{getTierCommission(currentTier)}%</span>
                          {nextTier && (
                            <> • Hạng tiếp: <span className="font-medium">{nextTier.name}</span> ({getTierCommission(nextTier)}%)</>
                          )}
                        </p>
                      </div>
                    </div>
                    {nextTier && (
                      <div>
                        <div className="mb-1 flex justify-between text-xs text-gray-500">
                          <span>{totalReferrals} người đã giới thiệu</span>
                          <span>Cần {getTierMinReferrals(nextTier)} để lên {nextTier.name}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-orange-500 transition-all"
                            style={{ width: `${tierProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* All tiers */}
                    {tierData.tiers.length > 0 && (
                      <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
                        {tierData.tiers.map((tier: { id: number; name: string; commission_rate: number; min_referrals: number }) => {
                          const commissionRate = getTierCommission(tier);
                          const minReferrals = getTierMinReferrals(tier);
                          const isCurrent = currentTier?.id === tier.id;
                          return (
                            <div
                              key={tier.id}
                              className={`flex-shrink-0 px-3 py-2 rounded-lg border text-center min-w-[80px] ${
                                isCurrent ? 'border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'
                              }`}
                            >
                              <p className={`text-xs font-medium ${isCurrent ? 'text-orange-700' : 'text-gray-600'}`}>{tier.name}</p>
                              <p className={`text-sm font-bold ${isCurrent ? 'text-orange-600' : 'text-gray-900'}`}>{commissionRate}%</p>
                              <p className="text-[10px] text-gray-400">{minReferrals}+ người</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </FadeIn>
            )}

            {/* Referral Code Card */}
            <FadeIn direction="up" delay={0.2}>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Share2 className="h-5 w-5 text-orange-500" />
                    Mã giới thiệu của bạn
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  {/* Referral Code */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-600">
                      Mã giới thiệu
                    </label>
                    <div className="flex gap-3">
                      <div className="relative flex-1">
                        <Input
                          type="text"
                          readOnly
                          value={referralCode}
                          className="h-12 border-gray-200 bg-white text-center text-lg font-bold tracking-[0.25em] text-gray-950 focus-visible:ring-orange-200"
                        />
                      </div>
                      <Button
                        onClick={handleCopyCode}
                        variant="outline"
                        className="h-12 rounded-xl border-orange-200 px-5 text-orange-600 hover:bg-orange-50"
                      >
                        <Copy className="mr-2 h-4 w-4" />
                        Sao chép
                      </Button>
                    </div>
                  </div>

                  {/* Referral Link */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-600">
                      Link giới thiệu
                    </label>
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <Input
                          type="text"
                          readOnly
                          value={referralLink}
                          className="h-11 border-gray-200 bg-white text-sm text-gray-600 focus-visible:ring-orange-200"
                        />
                      </div>
                      <Button
                        onClick={handleShare}
                        className="h-11 rounded-xl bg-orange-500 px-5 hover:bg-orange-600"
                      >
                        <Share2 className="mr-2 h-4 w-4" />
                        Chia sẻ
                      </Button>
                    </div>
                  </div>

                  {/* Share buttons */}
                  <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full border-gray-200 text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                    >
                      Facebook
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://zalo.me/share/?url=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full border-gray-200 text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                    >
                      Zalo
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(`Đăng ký với mã ${referralCode} để nhận hạt gạo thưởng mua sắm!`)}`, '_blank')}
                      className="rounded-full border-gray-200 text-gray-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-600"
                    >
                      Telegram
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>

            {/* How it works */}
            <FadeIn direction="up" delay={0.3}>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CheckCircle2 className="h-5 w-5 text-orange-500" />
                    Cách hoạt động
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {[
                      { icon: Share2, title: 'Chia sẻ mã', desc: 'Gửi mã hoặc link cho bạn bè.' },
                      { icon: UserPlus, title: 'Bạn bè đăng ký', desc: 'Hệ thống ghi nhận người được bạn mời trực tiếp.' },
                      { icon: CheckCircle2, title: 'Nhận hoa hồng', desc: 'Thưởng được cộng khi đơn tích hạt gạo được duyệt.' },
                    ].map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div key={step.title} className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                          <div className="mb-3 flex items-center gap-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-bold text-orange-600 shadow-sm">
                              {index + 1}
                            </span>
                            <Icon className="h-4 w-4 text-orange-500" />
                          </div>
                          <h4 className="font-semibold text-gray-900">{step.title}</h4>
                          <p className="mt-1 text-sm text-gray-500">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bonus info */}
                  <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50/70 p-4">
                    <div className="flex items-start gap-3">
                      <Star className="mt-0.5 h-4 w-4 flex-shrink-0 text-orange-500" />
                      <div>
                        <h4 className="font-semibold text-gray-900">Thưởng tăng theo hạng</h4>
                        <p className="mt-1 text-sm text-gray-600">
                          Mời càng nhiều bạn bè hoạt động, hạng giới thiệu càng cao và tỷ lệ hoa hồng có thể tốt hơn.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          </div>

          {/* Right Column - History */}
          <div className="lg:col-span-1">
            <FadeIn direction="left" delay={0.4}>
              <Card className="sticky top-4 rounded-xl border-gray-200 shadow-sm">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="h-5 w-5 text-orange-500" />
                    Lịch sử giới thiệu
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  {loadingHistory ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                    </div>
                  ) : Array.isArray(referrals) && referrals.length > 0 ? (
                    <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
                      {referrals.map((ref: {
                        id: number;
                        referredUser?: { fullName?: string };
                        bonusAmount: number;
                        createdAt: string;
                        status: string;
                      }) => (
                        <div
                          key={ref.id}
                          className="rounded-xl border border-gray-200 bg-gray-50/80 p-3 transition hover:border-gray-300"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm">
                                <Users className="h-4 w-4 text-orange-500" />
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {ref.referredUser?.fullName || 'Người dùng mới'}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(ref.createdAt).toLocaleDateString('vi-VN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
                            <Badge className={`${
                              ref.status === 'completed'
                                ? 'bg-green-100 text-green-700 border border-green-200'
                                : 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                            }`}>
                              {ref.status === 'completed' ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Đã nhận
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3 mr-1" />
                                  Chờ xác nhận
                                </>
                              )}
                            </Badge>
                            <span className="font-bold text-green-600">
                              +{formatXu(ref.bonusAmount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-10 text-center">
                      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
                        <Users className="h-6 w-6 text-gray-400" />
                      </div>
                      <p className="font-medium text-gray-700">Chưa có lịch sử giới thiệu</p>
                      <p className="mt-1 text-sm text-gray-400">
                        Chia sẻ mã ngay để nhận thưởng!
                      </p>
                      <Button
                        onClick={handleShare}
                        className="mt-4 rounded-xl bg-orange-500 hover:bg-orange-600"
                      >
                        <Share2 className="mr-2 h-4 w-4" />
                        Chia sẻ ngay
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </div>
      </div>
    </div>
  );
}
