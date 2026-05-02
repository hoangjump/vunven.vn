'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Gift, Check, Coins, Sparkles, Calendar, ExternalLink, RefreshCw, ShoppingBag } from 'lucide-react';
import { eventsApi, type CheckinStatus } from '@/lib/events-api';
import { useAuthStore } from '@/lib/store/auth.store';

export default function DailyCheckin() {
  const [status, setStatus] = useState<CheckinStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [affiliateLink, setAffiliateLink] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    show: boolean;
    pendingXu: number;
    bonusXu: number;
    streakCount: number;
  } | null>(null);

  const { isAuthenticated } = useAuthStore();

  const fetchStatus = useCallback(async () => {
    try {
      const data = await eventsApi.getCheckinStatus();
      setStatus(data);
      if (data.clickLink) {
        setAffiliateLink(data.clickLink);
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
      const res = await eventsApi.generateCheckinLink();
      if (res.affiliateLink) {
        setAffiliateLink(res.affiliateLink);
        window.open(res.affiliateLink, '_blank');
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
      const res = await eventsApi.verifyCheckin();
      if (res.confirmed) {
        setResult({
          show: true,
          pendingXu: res.pendingXu || 5,
          bonusXu: res.bonusXu || 0,
          streakCount: res.streakCount || 1,
        });
        // Reset link for next mission
        setAffiliateLink(null);
        await fetchStatus();
      } else {
        setVerifyMsg(res.message || 'Lỗi xác nhận. Thử lại sau.');
      }
    } catch {
      setVerifyMsg('Lỗi xác nhận. Thử lại sau.');
    } finally {
      setVerifying(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800">Nhiệm vụ hàng ngày</h3>
            <p className="text-sm text-gray-400">Đăng nhập để nhận nhiệm vụ</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !status) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-pulse">
        <div className="h-6 bg-gray-100 rounded w-1/3 mb-4" />
        <div className="flex gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex-1 h-16 bg-gray-100 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const streakMilestones = Object.entries(status.streakBonuses)
    .map(([day, xu]) => ({ day: Number(day), xu: Number(xu) }))
    .sort((a, b) => a.day - b.day);

  const isPending = status.clickStatus === 'pending';
  const isMaxed = status.completedToday >= status.maxMissions;
  const hasCompleted = status.completedToday > 0;
  const canDoMore = !isMaxed && !isPending;

  return (
    <>
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-50 to-transparent rounded-bl-full" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center shadow-lg shadow-orange-200">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Nhiệm vụ hàng ngày</h3>
              <p className="text-xs text-gray-400">Lướt Shopee nhận <span className="text-orange-500 font-semibold">{status?.missionXu || 5} hạt gạo</span>/lần</p>
            </div>
          </div>

          {/* Streak badge */}
          {status.currentStreak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 rounded-full">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-bold text-orange-600">{status.currentStreak} ngày</span>
            </div>
          )}
        </div>

        {/* Week days grid */}
        <div className="grid grid-cols-7 gap-1.5 mb-4">
          {status.weekDays.map((day) => (
            <div
              key={day.date}
              className={`flex flex-col items-center py-2 px-1 rounded-xl transition-all ${
                day.isToday
                  ? day.checked
                    ? 'bg-gradient-to-b from-green-50 to-emerald-50 ring-2 ring-green-400 shadow-sm'
                    : 'bg-gradient-to-b from-orange-50 to-amber-50 ring-2 ring-orange-400 shadow-sm'
                  : day.checked
                    ? 'bg-green-50'
                    : 'bg-gray-50'
              }`}
            >
              <span className={`text-[10px] font-medium mb-1 ${
                day.isToday ? 'text-orange-600' : 'text-gray-400'
              }`}>
                {day.dayLabel}
              </span>

              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                day.checked
                  ? 'bg-gradient-to-br from-green-400 to-emerald-500 shadow-md shadow-green-200'
                  : day.isToday
                    ? 'bg-gradient-to-br from-orange-300 to-amber-400 shadow-md shadow-orange-200'
                    : 'bg-gray-200'
              }`}>
                {day.checked ? (
                  <Check className="w-4 h-4 text-white" strokeWidth={3} />
                ) : day.isToday ? (
                  <Coins className="w-4 h-4 text-white" />
                ) : (
                  <span className="text-[10px] text-gray-400">
                    {new Date(day.date).getDate()}
                  </span>
                )}
              </div>

              {day.checked && day.xu > 0 && (
                <span className="text-[10px] font-bold text-green-600 mt-1">
                  +{day.xu + day.bonusXu}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {hasCompleted && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-gray-500">{status.completedToday}/{status.maxMissions} nhiệm vụ</span>
              <span className="text-amber-600 font-medium">⏳ +{status.pendingXu} hạt gạo chờ duyệt</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-400 to-amber-400 rounded-full transition-all"
                style={{ width: `${(status.completedToday / status.maxMissions) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Action area — 4 states */}
        {isMaxed ? (
          /* ✅ Đạt max */
          <div className="text-center py-2">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 rounded-xl text-sm font-medium">
              <Check className="w-4 h-4" /> Hoàn thành {status.maxMissions}/{status.maxMissions} nhiệm vụ ✓
            </div>
            <p className="text-xs text-gray-400 mt-1">⏳ {status.pendingXu} hạt gạo chờ Shopee duyệt (24-48h)</p>
          </div>
        ) : isPending ? (
          /* 🔄 Link generated, waiting for verify */
          <div className="space-y-2">
            {affiliateLink && (
              <a
                href={affiliateLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2.5 bg-orange-50 rounded-xl text-sm text-orange-700 hover:bg-orange-100 transition-colors"
              >
                <ExternalLink className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Bấm để lướt Shopee Flash Sale</span>
              </a>
            )}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleVerify}
              disabled={verifying}
              className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-green-200 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {verifying ? (
                <>
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                    <RefreshCw className="w-5 h-5" />
                  </motion.div>
                  Đang xác nhận...
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  Xác nhận hoàn thành
                </>
              )}
            </motion.button>
            {verifyMsg && (
              <p className="text-xs text-center text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
                ⏳ {verifyMsg}
              </p>
            )}
          </div>
        ) : (
          /* 🆕 No link yet — generate */
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleGenerateLink}
            disabled={generating}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-xl shadow-lg shadow-orange-200 hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1 }}
                >
                  <Sparkles className="w-5 h-5" />
                </motion.div>
                Đang tạo link...
              </>
            ) : (
              <>
                <ShoppingBag className="w-5 h-5" />
                Lướt Shopee nhận +{status?.missionXu || 5} hạt gạo ({(status?.completedToday || 0) + 1}/{status?.maxMissions || 8})
              </>
            )}
          </motion.button>
        )}

        {/* Streak milestones */}
        <div className="mt-4 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
            <Gift className="w-3 h-3" /> Bonus streak liên tiếp
          </p>
          <div className="flex gap-2 overflow-x-auto">
            {streakMilestones.map(({ day, xu }) => {
              const reached = status.currentStreak >= day;
              return (
                <div
                  key={day}
                  className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-lg text-xs ${
                    reached
                      ? 'bg-gradient-to-b from-orange-50 to-amber-50 text-orange-600'
                      : 'bg-gray-50 text-gray-400'
                  }`}
                >
                  <span className="font-bold">{day} ngày</span>
                  <span className={`font-medium ${reached ? 'text-orange-500' : ''}`}>
                    +{xu} hạt gạo
                  </span>
                  {reached && <Check className="w-3 h-3 text-green-500 mt-0.5" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Success popup */}
      <AnimatePresence>
        {result?.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: 50 }}
              className="bg-white rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="text-6xl mb-4"
              >
                {result.bonusXu > 0 ? '🔥' : '⏳'}
              </motion.div>

              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                Hạt gạo chờ duyệt!
              </h3>

              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-3xl font-bold text-orange-500">
                  +{result.pendingXu} hạt gạo
                </span>
              </div>

              {result.bonusXu > 0 && (
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="mb-2 px-4 py-2 bg-orange-50 rounded-xl inline-flex items-center gap-2"
                >
                  <Flame className="w-5 h-5 text-orange-500" />
                  <span className="text-orange-600 font-bold">
                    Streak {result.streakCount} ngày: +{result.bonusXu} hạt gạo bonus!
                  </span>
                </motion.div>
              )}

              <p className="text-gray-400 text-sm mt-3">
                Hạt gạo sẽ được duyệt sau 24-48h từ Shopee
              </p>

              <button
                onClick={() => setResult(null)}
                className="mt-6 px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
              >
                Tuyệt vời! 🎉
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
