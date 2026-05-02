'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { rankService, RankConfig, UserRankInfo } from '@/lib/api';
import { RankProgressCard, RankList } from '@/components/rank';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
      <div className="container py-10 flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="h-8 w-8 text-primary" />
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container py-10 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-gray-500">Đang tải thông tin cấp bậc...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <FadeIn>
        <div className="mb-6 border-b border-gray-200 pb-5">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-sm text-gray-500">
            <button onClick={() => router.push('/dashboard')} className="hover:text-gray-900">Tổng quan</button>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-gray-900">Cấp bậc</span>
          </nav>
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950 md:text-3xl">Cấp bậc thành viên</h1>
              <p className="mt-1 text-sm text-gray-500">Theo dõi tiến độ đơn hàng và quyền lợi hạt gạo thưởng của bạn.</p>
            </div>
            {rankInfo && (
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm shadow-sm">
                <p className="text-xs text-gray-500">Cấp hiện tại</p>
                <p className="font-semibold text-gray-950">{rankInfo.currentRank.name}</p>
              </div>
            )}
          </div>
        </div>
      </FadeIn>

      {/* Rank Progress Card */}
      {rankInfo && (
        <FadeIn delay={0.1}>
          <RankProgressCard rankInfo={rankInfo} className="mb-6" />
        </FadeIn>
      )}

      {/* Benefits Section */}
      <FadeIn delay={0.2}>
        <Card className="mb-6 rounded-xl border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-950">
              <Sparkles className="h-5 w-5 text-orange-500" />
              Quyền lợi theo cấp bậc
            </CardTitle>
            <CardDescription>
              Cấp bậc càng cao, mức hạt gạo thưởng càng lớn
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-white/60">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-green-50">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Hạt gạo thưởng cao hơn</p>
                  <p className="text-sm text-gray-500">Lên đến 38% mức hạt gạo thưởng</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-white/60">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50">
                  <Gift className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Ưu đãi độc quyền</p>
                  <p className="text-sm text-gray-500">Voucher riêng cho thành viên VIP</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-white/60">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-purple-50">
                  <Trophy className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Huy hiệu đặc biệt</p>
                  <p className="text-sm text-gray-500">Hiển thị cấp bậc trên profile</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </FadeIn>

      {/* All Ranks */}
      <FadeIn delay={0.3}>
        <Card className="rounded-xl border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Tất cả cấp bậc
            </CardTitle>
            <CardDescription>
              Hoàn thành đơn hàng để thăng hạng
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RankList 
              ranks={allRanks} 
              currentRankCode={rankInfo?.currentRank?.code}
            />
          </CardContent>
        </Card>
      </FadeIn>

      {/* How it works */}
      <FadeIn delay={0.4}>
        <Card className="mt-6 rounded-xl border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle>Cách thức hoạt động</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">
                  1
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Mua sắm qua VunVen</p>
                  <p className="text-sm text-gray-500">Tạo link nhận hạt gạo và mua sắm như bình thường</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">
                  2
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Đơn hàng được xác nhận</p>
                  <p className="text-sm text-gray-500">Sau khi nhận hàng thành công, đơn sẽ được xác nhận</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white">
                  3
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Tự động thăng hạng</p>
                  <p className="text-sm text-gray-500">Hệ thống tự động cập nhật cấp bậc khi đủ điều kiện</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}
