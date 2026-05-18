'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchEcosystemJson } from '@/lib/ecosystem-client';
import { getApiBaseUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import {
  Coins,
  Clock,
  Loader2,
  Store,
  TrendingUp,
  RefreshCw,
  Sparkles,
  Eye,
  Search,
  X,
  ArrowLeft,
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
    color: 'text-vv-orange',
    bgCard: 'border-hairline bg-canvas',
    badgeClass: 'bg-vv-orange text-on-primary',
  };
  if (coin >= 5000) return {
    label: '⚡ CAO',
    color: 'text-vv-orange',
    bgCard: 'border-hairline bg-canvas',
    badgeClass: 'bg-vv-orange text-on-primary',
  };
  if (coin >= 2000) return {
    label: '✨ KHÁ',
    color: 'text-ink',
    bgCard: 'border-hairline bg-canvas',
    badgeClass: 'bg-surface-strong text-ink',
  };
  return {
    label: '',
    color: 'text-vv-textMuted',
    bgCard: 'border-hairline bg-canvas',
    badgeClass: 'bg-surface-strong text-ink',
  };
}

type SortKey = 'maxcoin' | 'startTime';
type CoinFilter = 'ALL' | '5K+' | '2K+' | '1K+';

const COIN_FILTERS: { key: CoinFilter; label: string; min: number }[] = [
  { key: 'ALL', label: 'Tất cả', min: 0 },
  { key: '1K+', label: '1K+', min: 1000 },
  { key: '2K+', label: '2K+', min: 2000 },
  { key: '5K+', label: '5K+', min: 5000 },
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
    <div className="min-h-screen bg-canvas text-ink">
      {/* ─── Header ─── */}
      <div className="border-b border-hairline bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-4 md:py-5">
          <div className="rounded-md border border-hairline-soft bg-surface-soft p-4 md:p-5 shadow-card">
            {/* Title row */}
            <div className="mb-4 flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Quay lại"
                className="h-9 w-9 text-vv-textMuted hover:bg-canvas hover:text-vv-orange"
                onClick={() => router.back()}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Coins className="h-5 w-5 text-vv-orange" />
                  <h1 className="text-display-md text-ink">Shopee Xu</h1>
                  <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-badge font-bold text-vv-orange">
                    HOT
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-vv-error opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-vv-error"></span>
                  </span>
                  <span className="text-body-sm font-medium text-vv-error">LIVE</span>
                </div>
                <p className="mt-1 text-body-sm text-vv-textMuted">Tổng hợp hạt gạo từ các shop đang livestream trên Shopee</p>
              </div>
            </div>

            {/* Coin Filter Tabs */}
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {COIN_FILTERS.map((tab) => (
                <motion.button
                  key={tab.key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCoinFilter(tab.key)}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-sm border px-4 text-body-sm font-bold transition-all ${
                    coinFilter === tab.key
                      ? 'border-vv-orange bg-vv-orange text-on-primary shadow-card'
                      : 'border-hairline bg-canvas text-ink hover:border-hairline-soft hover:text-vv-orange'
                  }`}
                >
                  {tab.label}
                </motion.button>
              ))}
            </div>

            {/* Sort toggle + Stats inline */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSortBy('maxcoin')}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-sm border px-4 text-body-sm font-bold transition-all ${
                    sortBy === 'maxcoin'
                      ? 'border-vv-orange bg-vv-orange text-on-primary shadow-card'
                      : 'border-hairline bg-canvas text-ink hover:border-hairline-soft hover:text-vv-orange'
                  }`}
                >
                  <TrendingUp className="h-4 w-4" />
                  Nhiều nhất
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSortBy('startTime')}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-sm border px-4 text-body-sm font-bold transition-all ${
                    sortBy === 'startTime'
                      ? 'border-vv-orange bg-vv-orange text-on-primary shadow-card'
                      : 'border-hairline bg-canvas text-ink hover:border-hairline-soft hover:text-vv-orange'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  Mới nhất
                </motion.button>
              </div>

              {/* Compact stats */}
              <div className="ml-auto flex items-center gap-3 text-body-sm text-vv-textMuted">
                <span><strong className="text-ink">{formatCoinShort(totalCoins)}</strong> xu</span>
                <span className="text-hairline">•</span>
                <span><strong className="text-ink">{items.length}</strong> shop</span>
                <span className="text-hairline">•</span>
                <span>TB <strong className="text-ink">{formatCoinShort(avgCoins)}</strong></span>
                {lastUpdated && (
                  <>
                    <span className="text-hairline">•</span>
                    <button onClick={fetchData} disabled={loading} className="inline-flex items-center gap-1 hover:text-vv-orange transition-colors">
                      <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                      {lastUpdated.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div className="mx-auto max-w-[1280px] px-4 py-6 md:py-8">

        {/* ─── Search Box ─── */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" />
          <input
            type="text"
            placeholder="Tìm shop..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-canvas border border-hairline rounded-full text-body-sm text-ink placeholder:text-vv-textMuted focus:outline-none focus:ring-2 focus:ring-ink shadow-card transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-vv-textMuted hover:text-ink transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {searchQuery && (
            <p className="text-body-sm text-vv-textMuted mt-2 ml-1">
              Tìm thấy <strong className="text-ink">{filteredItems.length}</strong> shop cho &ldquo;{searchQuery}&rdquo;
            </p>
          )}
        </div>

        {/* ─── Products Grid ─── */}
        {(() => {
          if (loading && items.length === 0) return (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 text-vv-orange animate-spin" />
              <p className="text-vv-textMuted mt-3 text-body-sm">Đang tải bàn cào hạt gạo...</p>
            </div>
          );

          if (error) return (
            <div className="text-center py-16">
              <Coins className="h-12 w-12 mx-auto text-vv-textMuted mb-3" />
              <p className="text-vv-textMuted mb-2">{error}</p>
              <Button variant="pill" size="pill" onClick={fetchData} className="mt-3">Thử lại</Button>
            </div>
          );

          if (filteredItems.length === 0) return (
            <div className="text-center py-16">
              {searchQuery ? (
                <>
                  <Search className="h-12 w-12 mx-auto text-vv-textMuted mb-3" />
                  <p className="text-vv-textMuted mb-2">Không tìm thấy shop nào cho &ldquo;{searchQuery}&rdquo;</p>
                  <Button variant="pill" size="pill" onClick={() => setSearchQuery('')} className="mt-3">Xoá tìm kiếm</Button>
                </>
              ) : (
                <>
                  <Coins className="h-12 w-12 mx-auto text-vv-textMuted mb-3" />
                  <p className="text-vv-textMuted mb-2">Chưa có bàn cào nào ở mức hạt gạo này</p>
                  <p className="text-vv-textMuted text-body-sm">Thử chọn mức lọc khác</p>
                </>
              )}
            </div>
          );

          return (
            <div className="grid grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4 gap-4">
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
                        <Card className={`overflow-hidden hover:shadow-card transition-all duration-300 group border shadow-card h-full flex flex-col rounded-md ${tier.bgCard}`}>
                          {/* Top section with coin display */}
                          <div className="relative px-3 pt-3 pb-2">
                            {/* Rank badge for top 3 */}
                            {isTop3 && (
                              <div className={`absolute top-2 left-2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                index === 0 ? 'bg-vv-orange text-on-primary' : 'bg-surface-strong text-ink'
                              }`}>
                                {index + 1}
                              </div>
                            )}

                            {/* Coin amount */}
                            <div className="flex flex-col items-center py-3">
                              <Coins className={`h-8 w-8 md:h-10 md:w-10 ${
                                item.maxcoin >= 5000 ? 'text-vv-orange' : 'text-vv-textMuted'
                              }`} />
                              <span className={`text-display-sm mt-1 ${tier.color}`}>
                                {formatCoin(item.maxcoin)}
                              </span>
                              <span className="text-body-sm text-vv-textMuted">hạt gạo</span>
                            </div>

                            {/* Tier badge */}
                            {tier.label && (
                              <div className="absolute top-2 right-2">
                                <Badge className={`text-badge px-1.5 py-0 ${tier.badgeClass} border-0`}>
                                  {tier.label}
                                </Badge>
                              </div>
                            )}
                          </div>

                          <CardContent className="p-3 flex flex-col flex-1 pt-0">
                            {/* Shop name */}
                            <div className="flex items-start gap-1.5 mb-2">
                              <Store className="h-3.5 w-3.5 text-vv-textMuted shrink-0 mt-0.5" />
                              <p className="text-title-md text-ink line-clamp-2 min-h-[32px]">
                                {item.userName}
                              </p>
                            </div>

                            {/* Time */}
                            <div className="flex items-center gap-1 text-body-sm text-vv-textMuted mb-3 mt-auto">
                              <Clock className="h-3 w-3" />
                              <span>{formatTime(item.startTime)}</span>
                              {item.viewer_count && (
                                <>
                                  <span className="text-hairline mx-0.5">•</span>
                                  <Eye className="h-3 w-3" />
                                  <span>{item.viewer_count}</span>
                                </>
                              )}
                            </div>

                            {/* Action button */}
                            <div className="w-full py-2.5 rounded-full text-button-sm font-medium transition-colors flex items-center justify-center gap-1.5 bg-vv-orange text-on-primary hover:bg-vv-orangeHover cursor-pointer">
                              <Sparkles className="h-4 w-4" />
                              Vào Live
                            </div>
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
            <p className="text-vv-textMuted text-body-sm">Đã hiển thị tất cả {filteredItems.length} shop 🎉</p>
          </div>
        )}
      </div>
    </div>
  );
}
