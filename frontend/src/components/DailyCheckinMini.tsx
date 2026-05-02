'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Check, Coins, Sparkles, Calendar, ChevronRight, ExternalLink, RefreshCw, ShoppingBag } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';

interface CheckinWeekDay {
  date: string;
  dayLabel: string;
  checked: boolean;
  isToday: boolean;
  xu: number;
  bonusXu: number;
}

interface CheckinStatus {
  today: string;
  checkedInToday: boolean;
  currentStreak: number;
  clickStatus: string | null;
  clickLink: string | null;
  completedToday: number;
  maxMissions: number;
  missionXu: number;
  pendingXu: number;
  weekDays: CheckinWeekDay[];
  nextMilestone: { day: number; xu: number } | null;
  streakBonuses: Record<number, number>;
}

/**
 * Mini daily mission widget for main dashboard.
 * Mobile-only (hidden on md+).
 * Flow: Generate Link → Click Shopee → Verify Click → Get hạt gạo
 */
export default function DailyCheckinMini() {
  const [status, setStatus] = useState<CheckinStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [affiliateLink, setAffiliateLink] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{ pendingXu: number; bonusXu: number; streakCount: number } | null>(null);

  const { isAuthenticated } = useAuthStore();

  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await api.get('/daily-checkin/status');
      setStatus(data.data);
      if (data.data.clickLink) {
        setAffiliateLink(data.data.clickLink);
      }
    } catch {
      // Not logged in or error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchStatus();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, fetchStatus]);

  // Step 1: Generate Shopee link
  const handleGenerateLink = async () => {
    if (generating) return;
    setGenerating(true);
    setVerifyMsg(null);
    try {
      const { data } = await api.post('/daily-checkin/generate-link');
      if (data.success && data.data?.affiliateLink) {
        setAffiliateLink(data.data.affiliateLink);
        // Auto open link
        window.open(data.data.affiliateLink, '_blank');
        await fetchStatus();
      }
    } catch {
      // Error
    } finally {
      setGenerating(false);
    }
  };

  // Step 2: Xác nhận đã click → hạt gạo chờ duyệt
  const handleVerify = async () => {
    if (verifying) return;
    setVerifying(true);
    setVerifyMsg(null);
    try {
      const { data } = await api.post('/daily-checkin/verify');
      if (data.data?.confirmed) {
        setResult({
          pendingXu: data.data.pendingXu || 5,
          bonusXu: data.data.bonusXu || 0,
          streakCount: data.data.streakCount || 1,
        });
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 4000);
        // Reset link state for next mission
        setAffiliateLink(null);
        await fetchStatus();
      } else {
        setVerifyMsg(data.message || 'Lỗi xác nhận. Thử lại sau.');
      }
    } catch {
      setVerifyMsg('Lỗi xác nhận. Thử lại sau.');
    } finally {
      setVerifying(false);
    }
  };

  if (!isAuthenticated || loading || !status) return null;

  const isPending = status.clickStatus === 'pending';
  const isMaxed = status.completedToday >= status.maxMissions;
  const hasCompleted = status.completedToday > 0;
  const canDoMore = !isMaxed && !isPending;

  return (
    <div className="block md:hidden">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Background */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-50 to-transparent rounded-bl-full" />

        {/* Header */}
        <div className="flex items-center justify-between mb-3 relative">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center shadow-md shadow-orange-200">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-800">Nhiệm vụ hàng ngày</h3>
              <p className="text-[10px] text-gray-400">
                Lướt Shopee nhận <span className="text-orange-500 font-semibold">+{status?.missionXu || 5} hạt gạo</span>/lần
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status.currentStreak > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 bg-orange-50 rounded-full">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-xs font-bold text-orange-600">{status.currentStreak}</span>
              </div>
            )}
            <Link
              href="https://events.vunven.vn"
              className="flex items-center gap-0.5 text-[10px] text-gray-400 hover:text-orange-500 transition-colors"
            >
              <span>Thêm</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Week days - compact */}
        <div className="grid grid-cols-7 gap-1 mb-3">
          {status.weekDays.map((day) => (
            <div
              key={day.date}
              className={`flex flex-col items-center py-1.5 rounded-lg transition-all ${
                day.isToday
                  ? day.checked
                    ? 'bg-green-50 ring-1.5 ring-green-400'
                    : 'bg-orange-50 ring-1.5 ring-orange-400'
                  : day.checked
                    ? 'bg-green-50'
                    : 'bg-gray-50'
              }`}
            >
              <span className={`text-[9px] font-medium mb-0.5 ${
                day.isToday ? 'text-orange-600' : 'text-gray-400'
              }`}>
                {day.dayLabel}
              </span>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                day.checked
                  ? 'bg-gradient-to-br from-green-400 to-emerald-500'
                  : day.isToday
                    ? 'bg-gradient-to-br from-orange-300 to-amber-400'
                    : 'bg-gray-200'
              }`}>
                {day.checked ? (
                  <Check className="w-3 h-3 text-white" strokeWidth={3} />
                ) : day.isToday ? (
                  <Coins className="w-3 h-3 text-white" />
                ) : (
                  <span className="text-[8px] text-gray-400">
                    {new Date(day.date).getDate()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {hasCompleted && (
          <div className="mb-2">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-gray-500">{status.completedToday}/{status.maxMissions} nhiệm vụ</span>
              <span className="text-amber-600 font-medium">⏳ +{status.pendingXu} hạt gạo chờ duyệt</span>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-400 to-amber-400 rounded-full transition-all"
                style={{ width: `${(status.completedToday / status.maxMissions) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Action area */}
        {isMaxed ? (
          /* ✅ Đạt max */
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-600 rounded-lg text-xs font-medium">
              <Check className="w-3.5 h-3.5" /> Hoàn thành {status.maxMissions}/{status.maxMissions} nhiệm vụ ✓
            </div>
            <p className="text-[10px] text-gray-400 mt-1">⏳ {status.pendingXu} hạt gạo chờ Shopee duyệt</p>
          </div>
        ) : isPending ? (
          /* 🔄 Đã có link, chờ verify */
          <div className="space-y-2">
            {affiliateLink && (
              <a
                href={affiliateLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 bg-orange-50 rounded-lg text-xs text-orange-700 hover:bg-orange-100 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">Bấm để lướt Shopee Flash Sale</span>
              </a>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleVerify}
              disabled={verifying}
              className="w-full py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold rounded-xl shadow-md shadow-green-200 active:shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-1.5 text-sm"
            >
              {verifying ? (
                <>
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                    <RefreshCw className="w-4 h-4" />
                  </motion.div>
                  Đang xác nhận...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Xác nhận hoàn thành
                </>
              )}
            </motion.button>
            {verifyMsg && (
              <p className="text-[11px] text-center text-amber-600 bg-amber-50 rounded-lg px-2 py-1.5">
                ⏳ {verifyMsg}
              </p>
            )}
          </div>
        ) : (
          /* 🆕 Chưa có link — bấm để tạo */
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleGenerateLink}
            disabled={generating}
            className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-xl shadow-md shadow-orange-200 active:shadow-sm transition-all disabled:opacity-60 flex items-center justify-center gap-1.5 text-sm"
          >
            {generating ? (
              <>
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                  <Sparkles className="w-4 h-4" />
                </motion.div>
                Đang tạo link...
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                Lướt Shopee nhận +{status?.missionXu || 5} hạt gạo ({(status?.completedToday || 0) + 1}/{status?.maxMissions || 8})
              </>
            )}
          </motion.button>
        )}
      </div>

      {/* Success toast */}
      <AnimatePresence>
        {showSuccess && result && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-20 left-4 right-4 z-50"
          >
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl p-4 shadow-2xl flex items-center gap-3">
              <div className="text-3xl">{result.bonusXu > 0 ? '🔥' : '⏳'}</div>
              <div className="flex-1">
                <p className="font-bold text-sm">Hạt gạo chờ duyệt ⏳</p>
                <p className="text-xs text-white/90">
                  +{result.pendingXu} hạt gạo
                  {result.bonusXu > 0 && (
                    <span className="ml-1">🎁 Streak {result.streakCount} ngày: +{result.bonusXu} bonus</span>
                  )}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
