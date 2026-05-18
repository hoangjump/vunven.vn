'use client';

import { useState, useEffect } from 'react';
import { Trophy, Target, ChevronRight, Gift, Ticket } from 'lucide-react';
import Link from 'next/link';
import DailyCheckinMini from '@/components/DailyCheckinMini';
import { useAuthStore } from '@/lib/store';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

interface Mission {
  missionId: number;
  title: string;
  description: string;
  rewardXu: number;
  category: string;
  userStatus: string;
  maxPerUser: number;
  userSubmissions: number;
}

interface RankUser {
  userId: number;
  fullName: string;
  avatar?: string;
  rankCode: string;
  totalOrders: number;
  coinBalance: number;
}

export default function VoucherPageClient() {
  const { isAuthenticated } = useAuthStore();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [topUsers, setTopUsers] = useState<RankUser[]>([]);
  const [loadingMissions, setLoadingMissions] = useState(true);
  const [loadingRank, setLoadingRank] = useState(true);

  useEffect(() => {
    fetchMissions();
    fetchLeaderboard();
  }, []);

  const fetchMissions = async () => {
    try {
      const res = await api.get('/missions?limit=5&status=active');
      const data = res.data?.data || res.data || [];
      setMissions(Array.isArray(data) ? data : data.missions || []);
    } catch {
      // ignore
    } finally {
      setLoadingMissions(false);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await api.get('/users/leaderboard?limit=10');
      setTopUsers(res.data?.data || []);
    } catch {
      // ignore
    } finally {
      setLoadingRank(false);
    }
  };

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'social': return '📱';
      case 'shopping': return '🛒';
      case 'referral': return '👥';
      default: return '⭐';
    }
  };

  const rankMedal = (index: number) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `${index + 1}`;
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Page Header */}
      <section className="border-b border-hairline bg-canvas py-10 tablet:py-12">
        <div className="mx-auto max-w-[1280px] px-4">
          <h1 className="text-display-xl text-ink mb-2">Voucher & Nhiệm vụ</h1>
          <p className="text-body-md text-vv-textMuted">
            Điểm danh, hoàn thành nhiệm vụ, nhận hạt gạo thưởng
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-8 space-y-6">
        {/* Section 1: Điểm danh */}
        <FadeInView>
          {isAuthenticated ? (
            <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
              <DailyCheckinMini />
            </div>
          ) : (
            <div className="rounded-md border border-hairline bg-canvas p-8 text-center">
              <Target className="h-10 w-10 text-vv-textMuted mx-auto mb-3" />
              <h3 className="text-title-md text-ink">Điểm danh nhận hạt gạo</h3>
              <p className="text-body-sm text-vv-textMuted mt-1 mb-4">
                Đăng nhập để điểm danh và nhận hạt gạo mỗi ngày
              </p>
              <Button variant="primary" size="md" className="rounded-full" asChild>
                <Link href="/login">Đăng nhập</Link>
              </Button>
            </div>
          )}
        </FadeInView>

        {/* Section 2: Nhiệm vụ mở rộng */}
        <FadeInView delay={0.1}>
          <div className="rounded-md border border-hairline bg-canvas p-5 tablet:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-title-md text-ink flex items-center gap-2">
                <Gift className="h-5 w-5 text-[var(--vv-primary)]" />
                Nhiệm vụ mở rộng
              </h2>
              <Link
                href="/dashboard/missions"
                className="text-body-sm text-[var(--vv-primary)] font-medium flex items-center gap-1 hover:underline"
              >
                Xem tất cả <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            {loadingMissions ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-surface-soft rounded-md animate-pulse" />
                ))}
              </div>
            ) : missions.length === 0 ? (
              <p className="text-body-sm text-vv-textMuted text-center py-8">Chưa có nhiệm vụ nào</p>
            ) : (
              <div className="space-y-2">
                {missions.slice(0, 5).map((mission) => (
                  <Link
                    key={mission.missionId}
                    href="/dashboard/missions"
                    className="flex items-center gap-3 p-3 rounded-md hover:bg-surface-soft transition group"
                  >
                    <span className="text-2xl">{categoryIcon(mission.category)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-medium text-ink truncate">{mission.title}</p>
                      <p className="text-body-sm text-vv-textMuted truncate">{mission.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-body-sm text-[var(--vv-primary)] font-semibold">+{mission.rewardXu} hạt gạo</p>
                      {mission.userStatus === 'completed' ? (
                        <span className="text-body-sm text-[var(--vv-success)] font-medium">Hoàn thành</span>
                      ) : (
                        <span className="text-body-sm text-vv-textMuted group-hover:text-[var(--vv-primary)] transition">Làm →</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </FadeInView>

        {/* Section 3: Bảng xếp hạng */}
        <FadeInView delay={0.2}>
          <div className="rounded-md border border-hairline bg-canvas p-5 tablet:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-title-md text-ink flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[var(--vv-primary)]" />
                Bảng xếp hạng
              </h2>
              <Link
                href="/rank"
                className="text-body-sm text-[var(--vv-primary)] font-medium flex items-center gap-1 hover:underline"
              >
                Xem tất cả <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            {loadingRank ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 bg-surface-soft rounded-md animate-pulse" />
                ))}
              </div>
            ) : topUsers.length === 0 ? (
              <p className="text-body-sm text-vv-textMuted text-center py-8">Chưa có dữ liệu xếp hạng</p>
            ) : (
              <div className="space-y-1">
                {topUsers.slice(0, 10).map((user, index) => (
                  <div
                    key={user.userId}
                    className={`flex items-center gap-3 p-3 rounded-md ${
                      index < 3 ? 'bg-surface-soft' : ''
                    }`}
                  >
                    <span className={`text-body-md font-semibold w-8 text-center ${
                      index < 3 ? 'text-[var(--vv-primary)]' : 'text-vv-textMuted'
                    }`}>
                      {rankMedal(index)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-medium text-ink truncate">{user.fullName}</p>
                      <p className="text-body-sm text-vv-textMuted">{user.totalOrders} đơn hàng</p>
                    </div>
                    <p className="text-body-sm text-[var(--vv-primary)] font-semibold shrink-0">
                      {Number(user.coinBalance).toLocaleString('vi-VN')} hạt gạo
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </FadeInView>

        {/* Section 4: Link đến Mã giảm giá */}
        <FadeInView delay={0.3}>
          <Link
            href="/coupons"
            className="flex items-center gap-4 rounded-md border border-hairline bg-canvas p-5 hover:shadow-card transition group"
          >
            <div className="w-12 h-12 bg-surface-soft rounded-md flex items-center justify-center">
              <Ticket className="h-6 w-6 text-[var(--vv-primary)]" />
            </div>
            <div className="flex-1">
              <h3 className="text-title-md text-ink">Mã giảm giá hot</h3>
              <p className="text-body-sm text-vv-textMuted">Shopee, Lazada, TikTok Shop</p>
            </div>
            <ChevronRight className="h-5 w-5 text-vv-textMuted group-hover:text-[var(--vv-primary)] transition" />
          </Link>
        </FadeInView>
      </div>
    </div>
  );
}
