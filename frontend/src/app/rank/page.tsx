'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { rankService, RankConfig, UserRankInfo } from '@/lib/api';
import { RankProgressCard, RankList } from '@/components/rank';
import { ChevronRight, Loader2, Trophy, Sparkles, TrendingUp, Gift } from 'lucide-react';
import FadeIn from '@/components/animata/effects/fade-in';

export default function RankPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [allRanks, setAllRanks] = useState<RankConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchRankData() {
      if (!isAuthenticated) return;

      try {
        const [rankRes, allRanksRes] = await Promise.all([
          rankService.getMyRank(),
          rankService.getAllRanks(),
        ]);

        if (rankRes.success) {
          setRankInfo(rankRes.data);
        }
        if (allRanksRes.success) {
          setAllRanks(allRanksRes.data);
        }
      } catch (error) {
        console.error('Failed to fetch rank data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchRankData();
  }, [isAuthenticated]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="bg-canvas min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-canvas min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
          <p className="text-body-md text-vv-textMuted">Đang tải thông tin cấp bậc...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Breadcrumb */}
        <FadeIn>
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-body-sm text-vv-textMuted">
            <button onClick={() => router.push('/dashboard')} className="hover:text-ink transition-colors">
              Tổng quan
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-ink">Cấp bậc</span>
          </nav>
        </FadeIn>

        {/* Page heading */}
        <FadeIn delay={0.05}>
          <div className="mb-6">
            <h1 className="text-display-lg text-ink">Cấp bậc thành viên</h1>
            <p className="mt-1 text-body-md text-vv-textMuted">
              Theo dõi tiến độ đơn hàng và quyền lợi hạt gạo thưởng của bạn.
            </p>
          </div>
        </FadeIn>

        {/* Rank Progress Card */}
        {rankInfo && (
          <FadeIn delay={0.1}>
            <RankProgressCard rankInfo={rankInfo} className="mb-6" />
          </FadeIn>
        )}

        {/* Benefits Section — HostCard grid pattern */}
        <FadeIn delay={0.15}>
          <section className="mb-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-vv-orange" />
              <h2 className="text-display-sm text-ink">Quyền lợi theo cấp bậc</h2>
            </div>
            <p className="mb-4 text-body-sm text-vv-textMuted">
              Cấp bậc càng cao, mức hạt gạo thưởng càng lớn
            </p>
            <div className="grid grid-cols-1 gap-4 tablet:grid-cols-3">
              {[
                {
                  icon: TrendingUp,
                  iconColor: 'text-vv-sprout',
                  title: 'Hạt gạo thưởng cao hơn',
                  desc: 'Lên đến 38% mức hạt gạo thưởng',
                },
                {
                  icon: Gift,
                  iconColor: 'text-vv-orange',
                  title: 'Ưu đãi độc quyền',
                  desc: 'Voucher riêng cho thành viên VIP',
                },
                {
                  icon: Trophy,
                  iconColor: 'text-vv-orange',
                  title: 'Huy hiệu đặc biệt',
                  desc: 'Hiển thị cấp bậc trên profile',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex flex-col items-center gap-3 rounded-md border border-hairline bg-canvas p-6 text-center shadow-card"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-sm bg-surface-soft">
                      <Icon className={`h-5 w-5 ${item.iconColor}`} />
                    </div>
                    <p className="text-title-md text-ink">{item.title}</p>
                    <p className="text-body-sm text-vv-textMuted">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </FadeIn>

        {/* All Ranks — HostCard grid pattern */}
        <FadeIn delay={0.2}>
          <section className="mb-6">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-vv-orange" />
              <h2 className="text-display-sm text-ink">Tất cả cấp bậc</h2>
            </div>
            <p className="mb-4 text-body-sm text-vv-textMuted">
              Hoàn thành đơn hàng để thăng hạng
            </p>
            <RankList
              ranks={allRanks}
              currentRankCode={rankInfo?.currentRank?.code}
            />
          </section>
        </FadeIn>

        {/* How it works */}
        <FadeIn delay={0.25}>
          <section className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
            <h2 className="text-display-sm text-ink mb-4">Cách thức hoạt động</h2>
            <div className="space-y-4">
              {[
                { step: 1, title: 'Mua sắm qua VunVen', desc: 'Tạo link nhận hạt gạo và mua sắm như bình thường' },
                { step: 2, title: 'Đơn hàng được xác nhận', desc: 'Sau khi nhận hàng thành công, đơn sẽ được xác nhận' },
                { step: 3, title: 'Tự động thăng hạng', desc: 'Hệ thống tự động cập nhật cấp bậc khi đủ điều kiện' },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex items-start gap-4">
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-vv-orange text-on-primary text-micro-label font-bold">
                    {step}
                  </div>
                  <div>
                    <p className="text-title-md text-ink">{title}</p>
                    <p className="text-body-sm text-vv-textMuted">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </FadeIn>
      </div>
    </div>
  );
}
