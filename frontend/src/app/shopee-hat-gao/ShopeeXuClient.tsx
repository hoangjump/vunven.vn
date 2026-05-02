'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchEcosystemJson } from '@/lib/ecosystem-client';
import { getApiBaseUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Coins,
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Loader2,
  Store,
  TrendingUp,
  RefreshCw,
  Sparkles,
  Eye,
  Star,
  Search,
  X,
  ShoppingCart,
  Zap,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────

interface ShopeeXuItem {
  drawId: number;
  sessionId: number;
  userId: number;
  shopId: string;
  userName: string;
  startTime: number;
  slot: number;
  maxcoin: number;
  viewer_count: string | number;
}

interface ShopeeXuPayload {
  success: boolean;
  data?: ShopeeXuItem[];
  meta?: {
    nextToken?: string;
    [key: string]: unknown;
  };
}

interface ShopeeXuClientProps {
  initialToken: string;
  initialItems: ShopeeXuItem[];
}

// ─── Helpers ────────────────────────────────────────

function formatCoin(coin: number): string {
  return coin.toLocaleString('vi-VN');
}

function formatCoinShort(coin: number): string {
  if (coin >= 1000) {
    const k = coin / 1000;
    return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return coin.toLocaleString('vi-VN');
}

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Ho_Chi_Minh',
});

function formatTime(ms: number): string {
  return timeFormatter.format(new Date(ms));
}

function getCoinTier(coin: number): { label: string; color: string; bgCard: string; badgeClass: string } {
  if (coin >= 10000) return {
    label: '🔥 KHỦNG',
    color: 'text-yellow-600',
    bgCard: 'border-yellow-200 bg-gradient-to-br from-yellow-50 to-orange-50',
    badgeClass: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white',
  };
  if (coin >= 5000) return {
    label: '⚡ CAO',
    color: 'text-orange-600',
    bgCard: 'border-orange-200 bg-gradient-to-br from-orange-50 to-red-50',
    badgeClass: 'bg-gradient-to-r from-orange-500 to-red-500 text-white',
  };
  if (coin >= 2000) return {
    label: '✨ KHÁ',
    color: 'text-blue-600',
    bgCard: 'border-blue-200 bg-gradient-to-br from-blue-50 to-purple-50',
    badgeClass: 'bg-gradient-to-r from-blue-500 to-purple-500 text-white',
  };
  return {
    label: '',
    color: 'text-gray-600',
    bgCard: 'border-gray-200 bg-white',
    badgeClass: 'bg-gray-100 text-gray-600',
  };
}

type SortKey = 'maxcoin' | 'startTime';
type CoinFilter = 'ALL' | '5K+' | '2K+' | '1K+';

const COIN_FILTERS: { key: CoinFilter; label: string; min: number; color: string }[] = [
  { key: 'ALL', label: 'Tất cả', min: 0, color: 'from-gray-600 to-gray-800' },
  { key: '1K+', label: '1K+', min: 1000, color: 'from-green-500 to-emerald-500' },
  { key: '2K+', label: '2K+', min: 2000, color: 'from-blue-500 to-purple-500' },
  { key: '5K+', label: '5K+', min: 5000, color: 'from-orange-500 to-red-500' },
];

// ─── Page Component ─────────────────────────────────

export default function ShopeeXuPage({
  initialToken,
  initialItems,
}: ShopeeXuClientProps) {
  const apiUrl = getApiBaseUrl();
  const router = useRouter();
  const [items, setItems] = useState<ShopeeXuItem[]>(initialItems);
  const [loading, setLoading] = useState(initialItems.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('maxcoin');
  const [coinFilter, setCoinFilter] = useState<CoinFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const ecosystemTokenRef = useRef(initialToken);

  const handleNextToken = useCallback((nextToken: string) => {
    ecosystemTokenRef.current = nextToken;
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const json = await fetchEcosystemJson<ShopeeXuPayload>(
        '/api/internal/shopee-hat-gao',
        ecosystemTokenRef.current,
        handleNextToken,
      );
      setItems(json.data || []);
      setLastUpdated(new Date());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  }, [handleNextToken]);

  useEffect(() => {
    if (initialItems.length === 0) {
      fetchData();
    } else {
      setLastUpdated(new Date());
    }
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchData, initialItems.length]);

  // Filter + Sort
  const minCoin = COIN_FILTERS.find(f => f.key === coinFilter)?.min ?? 0;
  const filteredItems = items
    .filter(i => i.maxcoin >= minCoin)
    .filter(i => !searchQuery || i.userName.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => sortBy === 'maxcoin' ? b.maxcoin - a.maxcoin : b.startTime - a.startTime);

  // Stats
  const totalCoins = items.reduce((s: number, i: ShopeeXuItem) => s + i.maxcoin, 0);
  const avgCoins = items.length > 0 ? Math.round(totalCoins / items.length) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 via-orange-50 to-white">
      {/* ─── Header ─── */}
      <div className="bg-gradient-to-r from-red-500 via-orange-500 to-yellow-400 text-white">
        <div className="container py-3 md:py-5 px-4">
          {/* Title row */}
          <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20 h-9 w-9 md:h-10 md:w-10"
              onClick={() => router.back()}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <motion.div
                  animate={{ rotate: [0, -15, 15, 0], scale: [1, 1.2, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1 }}
                >
                  <Coins className="h-5 w-5 md:h-7 md:w-7" />
                </motion.div>
                <h1 className="text-xl md:text-3xl font-black tracking-tight">BÀN CÀO XU</h1>
                <motion.span
                  className="px-1.5 py-0.5 md:px-2 md:py-1 bg-white/25 backdrop-blur-sm rounded-lg text-[10px] md:text-xs font-bold"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  🎁 FREE
                </motion.span>
              </div>
              <p className="text-white/80 text-xs md:text-sm mt-0.5">Cào hạt gạo livestream Shopee dễ dàng mỗi ngày</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={fetchData}
              disabled={loading}
              className="text-white hover:bg-white/20 h-9 w-9"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* Stats bar */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <div className="flex-shrink-0 flex flex-col items-center px-4 py-1.5 md:py-2 rounded-xl bg-white/20 backdrop-blur-sm min-w-[90px]">
              <span className="font-bold text-sm md:text-base">{formatCoinShort(totalCoins)}</span>
              <span className="text-[10px] text-white/70">Tổng hạt gạo</span>
            </div>
            <div className="flex-shrink-0 flex flex-col items-center px-4 py-1.5 md:py-2 rounded-xl bg-white/20 backdrop-blur-sm min-w-[90px]">
              <span className="font-bold text-sm md:text-base">{items.length}</span>
              <span className="text-[10px] text-white/70">Số shop</span>
            </div>
            <div className="flex-shrink-0 flex flex-col items-center px-4 py-1.5 md:py-2 rounded-xl bg-white/20 backdrop-blur-sm min-w-[90px]">
              <span className="font-bold text-sm md:text-base">{formatCoinShort(avgCoins)}</span>
              <span className="text-[10px] text-white/70">TB/shop</span>
            </div>
            {lastUpdated && (
              <div className="flex-shrink-0 flex flex-col items-center px-4 py-1.5 md:py-2 rounded-xl bg-white/20 backdrop-blur-sm min-w-[90px]">
                <span className="font-bold text-sm md:text-base">{lastUpdated.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="text-[10px] text-white/70">Cập nhật</span>
              </div>
            )}
          </div>

          {/* Info bar */}
          <div className="flex items-center gap-2 mt-2 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-2">
            <Sparkles className="h-4 w-4 text-yellow-200" />
            <span className="text-xs text-white/90">Vào live → cào hạt gạo miễn phí • Tự động cập nhật mỗi 5 phút</span>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div className="container py-4 md:py-5 px-4">
        {/* Hướng dẫn */}
        <div className="mb-4 md:mb-5 p-3 md:p-4 bg-white rounded-2xl shadow-sm border border-orange-100">
          <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2 text-sm md:text-base">
            <Star className="h-4 w-4 md:h-5 md:w-5 text-orange-500" />
            Cách cào hạt gạo
          </h3>
          <div className="flex md:grid md:grid-cols-3 gap-3 overflow-x-auto scrollbar-hide text-xs md:text-sm">
            <div className="flex items-center md:items-start gap-2 whitespace-nowrap md:whitespace-normal flex-shrink-0">
              <span className="flex-shrink-0 w-5 h-5 md:w-6 md:h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-[10px] md:text-xs font-bold">1</span>
              <span className="text-gray-600">Chọn shop hạt gạo nhiều</span>
            </div>
            <div className="flex items-center md:items-start gap-2 whitespace-nowrap md:whitespace-normal flex-shrink-0">
              <span className="flex-shrink-0 w-5 h-5 md:w-6 md:h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-[10px] md:text-xs font-bold">2</span>
              <span className="text-gray-600">Nhấn <strong>Vào Live</strong></span>
            </div>
            <div className="flex items-center md:items-start gap-2 whitespace-nowrap md:whitespace-normal flex-shrink-0">
              <span className="flex-shrink-0 w-5 h-5 md:w-6 md:h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-[10px] md:text-xs font-bold">3</span>
              <span className="text-gray-600">Cào hạt gạo miễn phí</span>
            </div>
          </div>
        </div>

        {/* ─── Coin Filter Tabs ─── */}
        <div className="flex gap-1.5 md:gap-2 mb-3 md:mb-4 overflow-x-auto scrollbar-hide">
          {COIN_FILTERS.map((tab) => (
            <motion.button
              key={tab.key}
              whileTap={{ scale: 0.95 }}
              onClick={() => setCoinFilter(tab.key)}
              className={`px-3.5 md:px-5 py-2 md:py-2.5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all ${
                coinFilter === tab.key
                  ? `bg-gradient-to-r ${tab.color} text-white shadow-lg`
                  : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              {tab.label}
            </motion.button>
          ))}

          {/* Sort toggle */}
          <div className="ml-auto flex gap-1.5">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setSortBy('maxcoin')}
              className={`px-3 md:px-4 py-2 md:py-2.5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all ${
                sortBy === 'maxcoin'
                  ? 'bg-orange-500 text-white shadow-lg'
                  : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              <TrendingUp className="inline h-3 w-3 mr-1" />
              Hạt gạo nhiều
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setSortBy('startTime')}
              className={`px-3 md:px-4 py-2 md:py-2.5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all ${
                sortBy === 'startTime'
                  ? 'bg-orange-500 text-white shadow-lg'
                  : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              <Clock className="inline h-3 w-3 mr-1" />
              Mới nhất
            </motion.button>
          </div>
        </div>

        {/* ─── Search Box ─── */}
        <div className="relative mb-4 md:mb-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm shop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 md:py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent shadow-sm transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="text-xs text-gray-500 mt-1.5 ml-1">
              Tìm thấy <strong className="text-orange-600">{filteredItems.length}</strong> shop cho &ldquo;{searchQuery}&rdquo;
            </p>
          )}
        </div>

        {/* ─── Products Grid ─── */}
        {(() => {
          if (loading && items.length === 0) return (
            <div className="flex flex-col items-center justify-center py-16">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <Loader2 className="h-8 w-8 text-red-500" />
              </motion.div>
              <p className="text-gray-500 mt-3 text-sm">Đang tải bàn cào hạt gạo...</p>
            </div>
          );

          if (error) return (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <Coins className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 mb-2">{error}</p>
              <button
                onClick={fetchData}
                className="mt-3 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
              >
                Thử lại
              </button>
            </motion.div>
          );

          if (filteredItems.length === 0) return (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {searchQuery ? (
                <>
                  <Search className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 mb-2">Không tìm thấy shop nào cho &ldquo;{searchQuery}&rdquo;</p>
                  <button
                    onClick={() => setSearchQuery('')}
                    className="mt-3 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                  >
                    Xoá tìm kiếm
                  </button>
                </>
              ) : (
                <>
                  <Coins className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 mb-2">Chưa có bàn cào nào ở mức hạt gạo này</p>
                  <p className="text-gray-400 text-sm">Thử chọn mức lọc khác</p>
                </>
              )}
            </motion.div>
          );

          return (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, index) => {
                  const tier = getCoinTier(item.maxcoin);
                  const isTop3 = index < 3 && sortBy === 'maxcoin' && coinFilter === 'ALL' && !searchQuery;

                  return (
                    <motion.div
                      key={item.drawId}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: Math.min(index * 0.03, 0.3) }}
                    >
                      <a
                        href={`${apiUrl}/flash-deals/go?url=${encodeURIComponent(item.shopId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Card className={`overflow-hidden hover:shadow-lg transition-all duration-300 group border shadow-sm h-full flex flex-col rounded-2xl ${tier.bgCard}`}>
                          {/* Top section with coin display */}
                          <div className={`relative px-3 pt-3 pb-2 ${isTop3 ? 'bg-gradient-to-br from-orange-500/5 to-yellow-500/5' : ''}`}>
                            {/* Rank badge for top 3 */}
                            {isTop3 && (
                              <div className={`absolute top-2 left-2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm ${
                                index === 0 ? 'bg-yellow-400 text-yellow-900' :
                                index === 1 ? 'bg-gray-300 text-gray-700' :
                                'bg-orange-300 text-orange-800'
                              }`}>
                                {index + 1}
                              </div>
                            )}

                            {/* Coin amount */}
                            <div className="flex flex-col items-center py-3">
                              <motion.div
                                animate={item.maxcoin >= 5000 ? { scale: [1, 1.1, 1] } : {}}
                                transition={{ duration: 2, repeat: Infinity }}
                              >
                                <Coins className={`h-8 w-8 md:h-10 md:w-10 ${
                                  item.maxcoin >= 10000 ? 'text-yellow-500' :
                                  item.maxcoin >= 5000 ? 'text-orange-500' :
                                  item.maxcoin >= 2000 ? 'text-blue-500' :
                                  'text-gray-400'
                                }`} />
                              </motion.div>
                              <span className={`text-xl md:text-2xl font-black mt-1 ${tier.color}`}>
                                {formatCoin(item.maxcoin)}
                              </span>
                              <span className="text-[10px] text-gray-400">hạt gạo</span>
                            </div>

                            {/* Tier badge */}
                            {tier.label && (
                              <div className="absolute top-2 right-2">
                                <Badge className={`text-[9px] md:text-[10px] px-1.5 py-0 ${tier.badgeClass} border-0`}>
                                  {tier.label}
                                </Badge>
                              </div>
                            )}
                          </div>

                          <CardContent className="p-2.5 md:p-3 flex flex-col flex-1 pt-0">
                            {/* Shop name */}
                            <div className="flex items-start gap-1.5 mb-2">
                              <Store className="h-3.5 w-3.5 text-gray-400 shrink-0 mt-0.5" />
                              <p className="text-xs md:text-sm font-semibold text-gray-800 line-clamp-2 min-h-[32px]">
                                {item.userName}
                              </p>
                            </div>

                            {/* Time */}
                            <div className="flex items-center gap-1 text-[10px] md:text-xs text-gray-500 mb-2.5 mt-auto">
                              <Clock className="h-3 w-3" />
                              <span>{formatTime(item.startTime)}</span>
                              {item.viewer_count && (
                                <>
                                  <span className="text-gray-300 mx-0.5">•</span>
                                  <Eye className="h-3 w-3" />
                                  <span>{item.viewer_count}</span>
                                </>
                              )}
                            </div>

                            {/* Action button */}
                            <motion.div
                              whileTap={{ scale: 0.97 }}
                              className="w-full py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center justify-center gap-1 md:gap-1.5 bg-gradient-to-r from-red-500 to-orange-500 text-white hover:from-red-600 hover:to-orange-600 shadow-md shadow-red-200/50 cursor-pointer"
                            >
                              <Sparkles className="h-4 w-4" />
                              Vào Live
                            </motion.div>
                          </CardContent>
                        </Card>
                      </a>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          );
        })()}

        {/* Already loaded all */}
        {!loading && filteredItems.length > 0 && (
          <div className="py-8 flex justify-center">
            <p className="text-gray-400 text-sm">Đã hiển thị tất cả {filteredItems.length} shop 🎉</p>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="mt-4 p-4 md:p-6 bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl text-white text-center">
          <h3 className="text-base md:text-lg font-bold mb-1 md:mb-2">Muốn kiếm thêm hạt gạo?</h3>
          <p className="text-gray-300 text-xs md:text-sm mb-3 md:mb-4">
            Mua sắm qua Vun Vén để nhận thêm hạt gạo thưởng
          </p>
          <div className="flex gap-2 md:gap-3 justify-center flex-wrap">
            <Button asChild className="bg-white text-gray-900 hover:bg-gray-100 font-bold">
              <Link href="/deals/1k">
                <Zap className="mr-2 h-4 w-4" />
                Deal 1K
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-white/30 text-white hover:bg-white/10">
              <Link href="/merchants">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Công cụ nhận hạt gạo
              </Link>
            </Button>
          </div>
        </div>

        {/* SEO */}
        <div className="mt-6 text-center text-xs text-gray-400 max-w-2xl mx-auto">
          <p>
            Bàn Cào Hạt Gạo — Tổng hợp hạt gạo từ các shop đang livestream trên Shopee.
            Vào cào hạt gạo miễn phí dễ dàng. Dữ liệu cập nhật tự động mỗi 5 phút.
          </p>
        </div>
      </div>
    </div>
  );
}
