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
  ChevronRight,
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
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Breadcrumb */}
        <FadeIn>
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-body-sm text-vv-textMuted">
            <a href="/dashboard" className="hover:text-ink transition-colors">Tổng quan</a>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-ink">Giới thiệu bạn bè</span>
          </nav>
        </FadeIn>

        {/* Page heading */}
        <FadeIn delay={0.05}>
          <h1 className="text-display-lg text-ink mb-6">Giới thiệu bạn bè</h1>
        </FadeIn>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]">
          <div className="space-y-6">
            {/* Hero / referral code card — HostCard pattern */}
            <FadeIn direction="up" duration={0.55}>
              <section className="rounded-md border border-hairline bg-canvas shadow-card p-6 md:p-8">
                <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
                  <div>
                    <Badge className="mb-4 rounded-full border-hairline bg-surface-soft px-3 py-1 text-ink hover:bg-surface-soft">
                      <Gift className="mr-1.5 h-3.5 w-3.5 text-vv-orange" />
                      Mời bạn, vun thêm hạt gạo
                    </Badge>
                    <h2 className="text-display-md text-ink max-w-2xl">
                      Rủ bạn mua sắm cùng Vun Vén, bạn nhận thêm hạt gạo.
                    </h2>
                    <p className="mt-4 max-w-2xl text-body-md text-vv-textMuted">
                      Chia sẻ mã của bạn. Khi bạn bè đăng ký và đơn tích hạt gạo được duyệt, phần thưởng sẽ tự động cộng vào tài khoản.
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <Button variant="primary" size="md">
                        <Share2 className="mr-2 h-5 w-5" />
                        <span onClick={handleShare}>Chia sẻ ngay</span>
                      </Button>
                      <Button variant="secondary" size="md" onClick={handleCopyLink}>
                        <Copy className="mr-2 h-5 w-5" />
                        Sao chép link
                      </Button>
                    </div>
                  </div>

                  {/* Referral code box — HostCard inner */}
                  <div className="flex flex-col items-center gap-3 rounded-md border border-hairline bg-surface-soft p-5 text-center">
                    <p className="text-caption text-vv-textMuted self-start">Mã giới thiệu của bạn</p>
                    <div className="w-full rounded-md border border-hairline bg-canvas px-4 py-5 text-center shadow-card">
                      <p className="font-mono text-display-md tracking-[0.28em] text-ink">{referralCode}</p>
                    </div>
                    <Button
                      onClick={handleCopyCode}
                      variant="primary"
                      size="sm"
                      className="w-full"
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copy mã
                    </Button>
                    <p className="text-caption-sm text-vv-textMuted">
                      Gửi mã này cho bạn bè hoặc dùng link mời bên dưới để hệ thống tự ghi nhận.
                    </p>
                  </div>
                </div>
              </section>
            </FadeIn>

            {/* Stats row — HostCard pattern */}
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Bạn bè đã mời', value: loadingStats ? '-' : totalReferrals.toLocaleString('vi-VN'), note: 'người', icon: Users },
                { label: 'Thưởng đã nhận', value: loadingStats ? '-' : formatXu(totalEarnings), note: 'đã cộng vào ví gạo', icon: Gift },
                { label: 'Đang chờ', value: loadingStats ? '-' : formatXu(pendingEarnings), note: 'chờ đơn được duyệt', icon: Clock },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center gap-3 rounded-md border border-hairline bg-canvas p-6 text-center shadow-card"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-sm bg-surface-soft">
                      <Icon className="h-5 w-5 text-vv-orange" />
                    </div>
                    <p className="text-caption-sm text-vv-textMuted uppercase tracking-wide">{item.label}</p>
                    <p className="text-display-md text-ink">{item.value}</p>
                    <p className="text-body-sm text-vv-textMuted">{item.note}</p>
                  </div>
                );
              })}
            </div>

            {/* Referral link card */}
            <FadeIn direction="up" delay={0.1}>
              <Card className="rounded-md border-hairline bg-canvas shadow-card overflow-hidden">
                <CardHeader className="border-b border-hairline bg-surface-soft">
                  <CardTitle className="flex items-center gap-2 text-display-sm text-ink">
                    <Share2 className="h-5 w-5 text-vv-orange" />
                    Link mời bạn bè
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-5 md:p-6">
                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <Input
                      type="text"
                      readOnly
                      value={referralLink}
                      className="h-12 rounded-sm border-hairline bg-canvas px-4 text-body-sm text-ink"
                    />
                    <Button
                      onClick={handleCopyLink}
                      variant="outline"
                      size="sm"
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copy link
                    </Button>
                  </div>

                  {/* Steps */}
                  <div className="grid gap-3 md:grid-cols-3">
                    {[
                      { icon: Share2, title: 'Chia sẻ link', desc: 'Gửi cho bạn bè qua Facebook, Zalo hoặc Telegram.' },
                      { icon: UserPlus, title: 'Bạn bè đăng ký', desc: 'Mã mời được gắn vào tài khoản của bạn bè.' },
                      { icon: CheckCircle2, title: 'Nhận hạt gạo', desc: 'Thưởng được cộng khi đơn hợp lệ được duyệt.' },
                    ].map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div key={step.title} className="rounded-md border border-hairline bg-surface-soft p-4">
                          <div className="mb-3 flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-vv-orange text-on-primary text-micro-label font-bold">
                              {index + 1}
                            </span>
                            <Icon className="h-4 w-4 text-vv-orange" />
                          </div>
                          <h3 className="text-title-md text-ink">{step.title}</h3>
                          <p className="mt-1 text-body-sm text-vv-textMuted">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Social share buttons */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full"
                    >
                      Facebook
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://zalo.me/share/?url=${encodeURIComponent(referralLink)}`, '_blank')}
                      className="rounded-full"
                    >
                      Zalo
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(`Đăng ký với mã ${referralCode} để nhận hạt gạo thưởng mua sắm!`)}`, '_blank')}
                      className="rounded-full"
                    >
                      Telegram
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Tier progress — HostCard pattern */}
            {tierData && (
              <FadeIn direction="up" delay={0.15}>
                <section className="rounded-md border border-hairline bg-canvas p-5 shadow-card md:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    {/* HostCard: avatar area + name + stat */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-sm bg-surface-soft">
                        <Trophy className="h-6 w-6 text-vv-orange" />
                      </div>
                      <div>
                        <p className="text-caption text-vv-textMuted">Hạng giới thiệu hiện tại</p>
                        <h3 className="text-display-sm text-ink">{currentTier?.name || 'Cơ bản'}</h3>
                        <p className="mt-1 text-body-sm text-vv-textMuted">
                          Hoa hồng{' '}
                          <span className="font-bold text-vv-orange">{getTierCommission(currentTier)}%</span>
                          {nextTier && (
                            <>
                              {' '}· Hạng tiếp:{' '}
                              <span className="font-semibold text-ink">{nextTier.name}</span>{' '}
                              ({getTierCommission(nextTier)}%)
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    {nextTier && (
                      <Badge variant="neutral" size="sm" className="w-fit rounded-full">
                        Cần {Math.max(0, getTierMinReferrals(nextTier) - totalReferrals)} bạn nữa
                      </Badge>
                    )}
                  </div>

                  {nextTier && (
                    <div className="mt-5">
                      <div className="mb-2 flex justify-between text-caption-sm text-vv-textMuted">
                        <span>{totalReferrals} người đã giới thiệu</span>
                        <span>{getTierMinReferrals(nextTier)} người</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full border border-hairline bg-surface-soft">
                        <div
                          className="h-full rounded-full bg-vv-orange transition-all duration-700 ease-out"
                          style={{ width: `${tierProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Tier cards — HostCard grid */}
                  {tierData.tiers.length > 0 && (
                    <div className="mt-5 grid gap-3 grid-cols-2 tablet:grid-cols-4">
                      {tierData.tiers.map((tier: { id: number; name: string; commission_rate: number; min_referrals: number }) => {
                        const commissionRate = getTierCommission(tier);
                        const minReferrals = getTierMinReferrals(tier);
                        const isCurrent = currentTier?.id === tier.id;
                        return (
                          <div
                            key={tier.id}
                            className={`flex flex-col items-center gap-2 rounded-md border p-4 text-center ${
                              isCurrent
                                ? 'border-vv-orange bg-surface-soft'
                                : 'border-hairline bg-canvas'
                            }`}
                          >
                            <p className={`text-title-md ${isCurrent ? 'text-vv-orange' : 'text-ink'}`}>
                              {tier.name}
                            </p>
                            <p className={`text-display-sm ${isCurrent ? 'text-vv-orange' : 'text-ink'}`}>
                              {commissionRate}%
                            </p>
                            <p className="text-caption-sm text-vv-textMuted">{minReferrals}+ người</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </FadeIn>
            )}
          </div>

          {/* Referral history sidebar — HostCard pattern */}
          <FadeIn direction="left" delay={0.2}>
            <Card className="sticky top-24 rounded-md border-hairline bg-canvas shadow-card overflow-hidden">
              <CardHeader className="border-b border-hairline bg-surface-soft">
                <CardTitle className="flex items-center gap-2 text-display-sm text-ink">
                  <Users className="h-5 w-5 text-vv-orange" />
                  Lịch sử giới thiệu
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {loadingHistory ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-vv-orange" />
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
                      <div
                        key={ref.id}
                        className="rounded-md border border-hairline bg-canvas p-4 transition hover:bg-surface-soft"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-surface-soft">
                            <Users className="h-4 w-4 text-vv-orange" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-title-md text-ink">
                              {ref.referredUser?.fullName || 'Người dùng mới'}
                            </p>
                            <p className="text-caption-sm text-vv-textMuted">
                              {new Date(ref.createdAt).toLocaleDateString('vi-VN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                              })}
                            </p>
                          </div>
                          <span className="text-title-md text-vv-sprout font-bold">
                            +{formatXu(ref.bonusAmount)}
                          </span>
                        </div>
                        <Badge
                          variant={ref.status === 'completed' ? 'success' : 'pending'}
                          size="sm"
                          className="mt-3 rounded-full"
                        >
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
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-md bg-surface-soft">
                      <Users className="h-8 w-8 text-vv-textMuted" />
                    </div>
                    <p className="text-display-sm text-ink">Chưa có lịch sử giới thiệu</p>
                    <p className="mx-auto mt-2 max-w-xs text-body-sm text-vv-textMuted">
                      Chia sẻ link cho người thân, bạn bè để cùng tích hạt gạo từ mỗi đơn mua sắm.
                    </p>
                    <Button
                      onClick={handleShare}
                      variant="primary"
                      size="sm"
                      className="mt-5 rounded-full"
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
  );
}
