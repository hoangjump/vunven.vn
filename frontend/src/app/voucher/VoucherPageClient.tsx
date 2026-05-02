'use client';

import { useState, useEffect } from 'react';
import { Trophy, Target, ChevronRight, Gift, Star, Medal, Ticket } from 'lucide-react';
import Link from 'next/link';
import DailyCheckinMini from '@/components/DailyCheckinMini';
import { useAuthStore } from '@/lib/store';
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
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white px-4 pt-12 pb-6">
        <h1 className="text-2xl font-bold">Voucher & Nhiệm vụ</h1>
        <p className="text-orange-100 text-sm mt-1">Điểm danh, hoàn thành nhiệm vụ, nhận hạt gạo thưởng</p>
      </div>

      <div className="px-4 -mt-3 space-y-4">
        {/* Section 1: Điểm danh */}
        {isAuthenticated && (
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <DailyCheckinMini />
          </div>
        )}

        {!isAuthenticated && (
          <div className="bg-white rounded-2xl shadow-sm p-6 text-center">
            <Target className="h-10 w-10 text-orange-500 mx-auto mb-3" />
            <h3 className="font-semibold text-lg">Điểm danh nhận hạt gạo</h3>
            <p className="text-gray-500 text-sm mt-1 mb-4">Đăng nhập để điểm danh và nhận hạt gạo mỗi ngày</p>
            <Link
              href="/login"
              className="inline-block bg-orange-500 text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-orange-600 transition"
            >
              Đăng nhập
            </Link>
          </div>
        )}

        {/* Section 2: Nhiệm vụ mở rộng */}
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-orange-500" />
              <h2 className="font-semibold text-lg">Nhiệm vụ mở rộng</h2>
            </div>
            <Link
              href="/dashboard/missions"
              className="text-orange-500 text-sm font-medium flex items-center gap-1 hover:underline"
            >
              Xem tất cả <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingMissions ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : missions.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">Chưa có nhiệm vụ nào</p>
          ) : (
            <div className="space-y-2">
              {missions.slice(0, 5).map((mission) => (
                <Link
                  key={mission.missionId}
                  href="/dashboard/missions"
                  className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-orange-50 transition group"
                >
                  <span className="text-2xl">{categoryIcon(mission.category)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{mission.title}</p>
                    <p className="text-gray-500 text-xs truncate">{mission.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-orange-500 font-bold text-sm">+{mission.rewardXu} hạt gạo</p>
                    {mission.userStatus === 'completed' ? (
                      <span className="text-xs text-green-600 font-medium">Hoàn thành</span>
                    ) : (
                      <span className="text-xs text-gray-400 group-hover:text-orange-500 transition">Làm →</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Bảng xếp hạng */}
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              <h2 className="font-semibold text-lg">Bảng xếp hạng</h2>
            </div>
            <Link
              href="/rank"
              className="text-orange-500 text-sm font-medium flex items-center gap-1 hover:underline"
            >
              Xem tất cả <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingRank ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : topUsers.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">Chưa có dữ liệu xếp hạng</p>
          ) : (
            <div className="space-y-1">
              {topUsers.slice(0, 10).map((user, index) => (
                <div
                  key={user.userId}
                  className={`flex items-center gap-3 p-3 rounded-xl ${
                    index < 3 ? 'bg-yellow-50' : 'bg-gray-50'
                  }`}
                >
                  <span className={`text-lg font-bold w-8 text-center ${
                    index < 3 ? '' : 'text-gray-400 text-sm'
                  }`}>
                    {rankMedal(index)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{user.fullName}</p>
                    <p className="text-gray-500 text-xs">{user.totalOrders} đơn hàng</p>
                  </div>
                  <p className="text-orange-500 font-bold text-sm shrink-0">
                    {Number(user.coinBalance).toLocaleString('vi-VN')} hạt gạo
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 4: Link đến Mã giảm giá */}
        <Link
          href="/coupons"
          className="flex items-center gap-4 bg-white rounded-2xl shadow-sm p-4 hover:bg-orange-50 transition group"
        >
          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
            <Ticket className="h-6 w-6 text-orange-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Mã giảm giá hot</h3>
            <p className="text-gray-500 text-sm">Shopee, Lazada, TikTok Shop</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-orange-500 transition" />
        </Link>
      </div>
    </div>
  );
}
