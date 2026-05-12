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
  Sparkles,
  Gift,
  Trophy,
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
  const totalEarnings = Number(stats?.totalEarnings || 0);
  const pendingEarnings = Number(stats?.pendingEarnings || 0);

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
    <div className="min-h-screen vv-cookpad-page">
      <div className="container max-w-7xl px-4 py-6 md:px-6 md:py-8">
        <FadeIn direction="down" duration={0.5}>
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <a href="/dashboard" className="hover:text-foreground">Tổng quan</a>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">Giới thiệu bạn bè</span>
          </nav>
        </FadeIn>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]">
          <div className="space-y-6">
            <FadeIn direction="up" duration={0.55}>
              <section className="relative overflow-hidden rounded-[2rem] border border-vv-border bg-white shadow-sm">
                <div className="absolute right-8 top-8 hidden h-40 w-40 rounded-full bg-orange-100 blur-3xl md:block" />
                <div className="absolute bottom-0 left-10 hidden h-32 w-32 rounded-full bg-amber-100 blur-3xl md:block" />
                <div className="relative grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_300px] md:p-8">
                  <div>
                    <Badge className="mb-4 rounded-full border-vv-border bg-vv-cream px-3 py-1 text-vv-soil hover:bg-vv-cream">
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      Mời bạn, vun thêm hạt gạo
                    </Badge>
                    <h1 className="max-w-2xl text-3xl font-black tracking-tight text-gray-950 md:text-5xl">
                      Rủ bạn mua sắm cùng Vun Vén, bạn nhận thêm hạt gạo.
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-7 text-gray-600 md:text-lg">
                      Chia sẻ mã của bạn. Khi bạn bè đăng ký và đơn tích hạt gạo được duyệt, phần thưởng sẽ tự động cộng vào tài khoản.
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <Button onClick={handleShare} className="h-12 rounded-2xl bg-vv-orange px-6 text-base font-bold text-white hover:bg-vv-orangeHover">
                        <Share2 className="mr-2 h-5 w-5" />
                        Chia sẻ ngay
                      </Button>
                      <Button onClick={handleCopyLink} variant="outline" className="h-12 rounded-2xl border-vv-border bg-white px-6 text-base font-bold text-vv-soil hover:border-vv-orange hover:bg-vv-cream">
                        <Copy className="mr-2 h-5 w-5" />
                        Sao chép link
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-[1.5rem] border border-vv-border bg-vv-cream p-5 shadow-inner">
                    <p className="text-sm font-semibold text-vv-soil">Mã giới thiệu của bạn</p>
                    <div className="mt-3 rounded-2xl border border-vv-border bg-white px-4 py-5 text-center shadow-sm">
                      <p className="font-mono text-2xl font-black tracking-[0.28em] text-gray-950">{referralCode}</p>
                    </div>
                    <Button onClick={handleCopyCode} className="mt-3 h-11 w-full rounded-2xl bg-gray-950 font-bold text-white hover:bg-gray-800">
                      <Copy className="mr-2 h-4 w-4" />
                      Copy mã
                    </Button>
                    <p className="mt-3 text-center text-xs leading-5 text-vv-muted">
                      Gửi mã này cho bạn bè hoặc dùng link mời bên dưới để hệ thống tự ghi nhận.
                    </p>
                  </div>
                </div>
              </section>
            </FadeIn>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Bạn bè đã mời', value: loadingStats ? '-' : totalReferrals.toLocaleString('vi-VN'), note: 'người', icon: Users, color: 'text-gray-950', bg: 'bg-white' },
                { label: 'Thưởng đã nhận', value: loadingStats ? '-' : formatXu(totalEarnings), note: 'đã cộng vào ví gạo', icon: Gift, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'Đang chờ', value: loadingStats ? '-' : formatXu(pendingEarnings), note: 'chờ đơn được duyệt', icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.label} className="rounded-3xl border-orange-100 bg-white/85 shadow-sm backdrop-blur">
                    <CardContent className="p-5">
                      <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${item.bg}`}>
                        <Icon className="h-5 w-5 text-orange-500" />
                      </div>
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{item.label}</p>
                      <p className={`mt-1 text-3xl font-black ${item.color}`}>{item.value}</p>
                      <p className="mt-1 text-sm text-gray-400">{item.note}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <FadeIn direction="up" delay={0.1}>
              <Card className="overflow-hidden rounded-3xl border-orange-100 bg-white/90 shadow-sm">
                <CardHeader className="border-b border-orange-100 bg-orange-50/50">
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Share2 className="h-5 w-5 text-orange-500" />
                    Link mời bạn bè
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-5 md:p-6">
                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <Input
                      type="text"
                      readOnly
                      value={referralLink}
                      className="h-12 rounded-2xl border-orange-100 bg-white px-4 text-sm text-gray-700 focus-visible:ring-orange-200"
                    />
                    <Button onClick={handleCopyLink} variant="outline" className="h-12 rounded-2xl border-orange-200 px-5 font-bold text-orange-700 hover:bg-orange-50">
                      <Copy className="mr-2 h-4 w-4" />
                      Copy link
                    </Button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    {[
                      { icon: Share2, title: 'Chia sẻ link', desc: 'Gửi cho bạn bè qua Facebook, Zalo hoặc Telegram.' },
                      { icon: UserPlus, title: 'Bạn bè đăng ký', desc: 'Mã mời được gắn vào tài khoản của bạn bè.' },
                      { icon: CheckCircle2, title: 'Nhận hạt gạo', desc: 'Thưởng được cộng khi đơn hợp lệ được duyệt.' },
                    ].map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div key={step.title} className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
                          <div className="mb-3 flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-black text-orange-600 shadow-sm">{index + 1}</span>
                            <Icon className="h-4 w-4 text-orange-500" />
                          </div>
                          <h3 className="font-bold text-gray-950">{step.title}</h3>
                          <p className="mt-1 text-sm leading-6 text-gray-500">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full border-blue-100 bg-blue-50/50 text-blue-700 hover:bg-blue-50"
                    >
                      Facebook
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => window.open(`https://zalo.me/share/?url=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full border-sky-100 bg-sky-50/50 text-sky-700 hover:bg-sky-50"
                    >
                      Zalo
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(`Đăng ký với mã ${referralCode} để nhận hạt gạo thưởng mua sắm!`)}`, '_blank')}
                      className="rounded-full border-cyan-100 bg-cyan-50/50 text-cyan-700 hover:bg-cyan-50"
                    >
                      Telegram
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>

            {tierData && (
              <FadeIn direction="up" delay={0.15}>
                <Card className="rounded-3xl border-orange-100 bg-white/90 shadow-sm">
                  <CardContent className="p-5 md:p-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
                          <Trophy className="h-6 w-6 text-orange-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Hạng giới thiệu hiện tại</p>
                          <h3 className="text-xl font-black text-gray-950">{currentTier?.name || 'Cơ bản'}</h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Hoa hồng <span className="font-bold text-orange-600">{getTierCommission(currentTier)}%</span>
                            {nextTier && <> · Hạng tiếp: <span className="font-semibold text-gray-800">{nextTier.name}</span> ({getTierCommission(nextTier)}%)</>}
                          </p>
                        </div>
                      </div>
                      {nextTier && (
                        <Badge className="w-fit rounded-full bg-orange-100 px-3 py-1 text-orange-700 hover:bg-orange-100">
                          Cần {Math.max(0, getTierMinReferrals(nextTier) - totalReferrals)} bạn nữa
                        </Badge>
                      )}
                    </div>

                    {nextTier && (
                      <div className="mt-5">
                        <div className="mb-2 flex justify-between text-xs font-medium text-gray-500">
                          <span>{totalReferrals} người đã giới thiệu</span>
                          <span>{getTierMinReferrals(nextTier)} người</span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-orange-100">
                          <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${tierProgress}%` }} />
                        </div>
                      </div>
                    )}

                    {tierData.tiers.length > 0 && (
                      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
                        {tierData.tiers.map((tier: { id: number; name: string; commission_rate: number; min_referrals: number }) => {
                          const commissionRate = getTierCommission(tier);
                          const minReferrals = getTierMinReferrals(tier);
                          const isCurrent = currentTier?.id === tier.id;
                          return (
                            <div key={tier.id} className={`min-w-[110px] rounded-2xl border px-3 py-3 text-center ${isCurrent ? 'border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                              <p className={`text-sm font-bold ${isCurrent ? 'text-orange-700' : 'text-gray-700'}`}>{tier.name}</p>
                              <p className={`text-xl font-black ${isCurrent ? 'text-orange-600' : 'text-gray-950'}`}>{commissionRate}%</p>
                              <p className="text-[11px] text-gray-400">{minReferrals}+ người</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </FadeIn>
            )}
          </div>

          <FadeIn direction="left" delay={0.25}>
            <Card className="sticky top-4 overflow-hidden rounded-[2rem] border-orange-100 bg-white/90 shadow-sm backdrop-blur">
              <CardHeader className="border-b border-orange-100 bg-white/70">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Users className="h-5 w-5 text-orange-500" />
                  Lịch sử giới thiệu
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {loadingHistory ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                  </div>
                ) : Array.isArray(referrals) && referrals.length > 0 ? (
                  <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
                    {referrals.map((ref: {
                      id: number;
                      referredUser?: { fullName?: string };
                      bonusAmount: number;
                      createdAt: string;
                      status: string;
                    }) => (
                      <div key={ref.id} className="rounded-2xl border border-orange-100 bg-orange-50/30 p-4 transition hover:border-orange-200 hover:bg-orange-50/50">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm">
                            <Users className="h-4 w-4 text-orange-500" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-gray-950">{ref.referredUser?.fullName || 'Người dùng mới'}</p>
                            <p className="text-xs text-gray-500">
                              {new Date(ref.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </p>
                          </div>
                          <span className="font-black text-emerald-600">+{formatXu(ref.bonusAmount)}</span>
                        </div>
                        <Badge className={`mt-3 rounded-full ${ref.status === 'completed' ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50' : 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50'}`}>
                          {ref.status === 'completed' ? (
                            <>
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Đã nhận hạt gạo
                            </>
                          ) : (
                            <>
                              <Clock className="mr-1 h-3 w-3" />
                              Chờ xác nhận
                            </>
                          )}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50">
                      <Users className="h-8 w-8 text-orange-300" />
                    </div>
                    <p className="text-lg font-black text-gray-900">Chưa có lịch sử giới thiệu</p>
                    <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-gray-500">
                      Chia sẻ link cho người thân, bạn bè để cùng tích hạt gạo từ mỗi đơn mua sắm.
                    </p>
                    <Button onClick={handleShare} className="mt-5 rounded-2xl bg-orange-500 px-5 font-bold hover:bg-orange-600">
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
  );
}
