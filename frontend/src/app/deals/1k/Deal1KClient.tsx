'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { shopeeService } from '@/lib/api';
import { fetchEcosystemJson } from '@/lib/ecosystem-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Zap,
  ArrowLeft,
  ArrowUpRight,
  Clock,
  ShoppingCart,
  Flame,
  Check,
  Loader2,
  Tag,
  Star,
  Search,
  X,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────

interface TimeSlot {
  startTime: number;
  endTime: number;
  startTimeDisplay: string;
  endTimeDisplay: string;
}

interface FlashDealProduct {
  id: number;
  itemId: string;
  shopId: string;
  productName: string;
  stock: number;
  imageUrl: string;
  discountPercent: number;
  priceBeforeDiscount: number;
  priceAfterDiscount: number;
  price: string;
  ratingStar: number;
  startTime: number;
  endTime: number;
}

type PriceRange = '1K' | '9K' | '29K' | 'ALL';

const PRICE_TABS: { key: PriceRange; label: string; color: string }[] = [
  { key: '1K', label: '1K', color: 'from-red-500 to-orange-500' },
  { key: '9K', label: '9K', color: 'from-orange-500 to-yellow-500' },
  { key: '29K', label: '29K', color: 'from-blue-500 to-purple-500' },
  { key: 'ALL', label: 'Tất cả', color: 'from-gray-600 to-gray-800' },
];

/**
 * Helper: Build Shopee image URL từ imageUrl trả về
 * Piggi trả imageUrl dạng hash hoặc path, cần prefix CDN
 */
function getShopeeImageUrl(imageUrl: string): string {
  if (!imageUrl) return 'https://placehold.co/300x300/f3f4f6/9ca3af?text=Deal';
  // Nếu đã là URL đầy đủ
  if (imageUrl.startsWith('http')) return imageUrl;
  // Shopee CDN format
  return `https://down-vn.img.susercontent.com/file/${imageUrl}`;
}

/**
 * Helper: Build Shopee product URL từ shopId + itemId
 */
function buildShopeeUrl(shopId: string, itemId: string): string {
  return `https://shopee.vn/product/${shopId}/${itemId}`;
}

interface DealPayload<T> {
  success: boolean;
  data?: T;
  meta?: {
    nextToken?: string;
    [key: string]: unknown;
  };
}

interface TimeSlotsPayload {
  timeSlots: TimeSlot[];
  defaultStartTime?: number;
}

interface ProductsPayload {
  products: FlashDealProduct[];
  hasNext: boolean;
}

interface Deal1KClientProps {
  initialToken: string;
  initialTimeSlots: TimeSlot[];
  initialActiveSlot: number | null;
  initialProducts: FlashDealProduct[];
  initialHasNext: boolean;
}

export default function Deal1KPage({
  initialToken,
  initialTimeSlots,
  initialActiveSlot,
  initialProducts,
  initialHasNext,
}: Deal1KClientProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  // ─── State ──────────────────────────────────────
  type DealMode = 'flash-sale' | 'super-cheap';
  const [dealMode, setDealMode] = useState<DealMode>('flash-sale');
  const [ecosystemToken, setEcosystemToken] = useState(initialToken);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(initialTimeSlots);
  const [activeSlot, setActiveSlot] = useState<number | null>(initialActiveSlot); // startTime
  const [activePriceRange, setActivePriceRange] = useState<PriceRange>('1K');
  const [products, setProducts] = useState<FlashDealProduct[]>(initialProducts);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [loadingSlots, setLoadingSlots] = useState(initialTimeSlots.length === 0);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [slotCountdown, setSlotCountdown] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Refs để track state mới nhất cho Intersection Observer (tránh stale closure)
  const observerRef = useRef<IntersectionObserver | null>(null);
  const pageRef = useRef(page);
  const hasNextRef = useRef(hasNext);
  const loadingMoreRef = useRef(loadingMore);
  const activeSlotRef = useRef(activeSlot);
  const activePriceRangeRef = useRef(activePriceRange);
  const dealModeRef = useRef(dealMode);
  const skipInitialFlashFetchRef = useRef(initialProducts.length > 0);

  // Sync refs
  useEffect(() => { pageRef.current = page; }, [page]);
  useEffect(() => { hasNextRef.current = hasNext; }, [hasNext]);
  useEffect(() => { loadingMoreRef.current = loadingMore; }, [loadingMore]);
  useEffect(() => { activeSlotRef.current = activeSlot; }, [activeSlot]);
  useEffect(() => { activePriceRangeRef.current = activePriceRange; }, [activePriceRange]);
  useEffect(() => { dealModeRef.current = dealMode; }, [dealMode]);

  // Callback ref: khi div xuất hiện trong DOM → tạo observer observe nó
  const loadMoreRef = useCallback((node: HTMLDivElement | null) => {
    // Cleanup observer cũ
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
    if (!node) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          !loadingMoreRef.current &&
          hasNextRef.current
        ) {
          if (dealModeRef.current === 'super-cheap') {
            fetchSuperCheap(pageRef.current + 1, activePriceRangeRef.current, false);
          } else if (activeSlotRef.current) {
            fetchProducts(activeSlotRef.current, pageRef.current + 1, activePriceRangeRef.current, false);
          }
        }
      },
      { threshold: 0.1, rootMargin: '300px' },
    );
    observerRef.current.observe(node);
  }, []);

  const fetchDealJson = useCallback(
    async <T,>(url: string) =>
      fetchEcosystemJson<DealPayload<T>>(url, ecosystemToken, setEcosystemToken),
    [ecosystemToken],
  );

  const fetchTimeSlots = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const res = await fetchDealJson<TimeSlotsPayload>(
        '/api/internal/deals/1k/time-slots',
      );
      if (res.success && res.data) {
        setTimeSlots(res.data.timeSlots || []);
        setActiveSlot(res.data.defaultStartTime || null);
      }
    } catch (err) {
      console.error('Failed to fetch time slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  }, [fetchDealJson]);

  useEffect(() => {
    if (initialTimeSlots.length === 0) {
      fetchTimeSlots();
    }
  }, [fetchTimeSlots, initialTimeSlots.length]);

  // ─── Fetch Products (reset khi đổi slot/priceRange/mode) ──

  // Flash Sale mode
  useEffect(() => {
    if (dealMode === 'flash-sale' && activeSlot) {
      if (skipInitialFlashFetchRef.current) {
        skipInitialFlashFetchRef.current = false;
        return;
      }
      setProducts([]);
      setPage(1);
      setHasNext(true);
      fetchProducts(activeSlot, 1, activePriceRange, true);
    }
  }, [activeSlot, activePriceRange, dealMode]);

  // Super Cheap mode
  useEffect(() => {
    if (dealMode === 'super-cheap') {
      setProducts([]);
      setPage(1);
      setHasNext(true);
      fetchSuperCheap(1, activePriceRange, true);
    }
  }, [activePriceRange, dealMode]);

  const fetchProducts = async (
    startTime: number,
    pageNum: number,
    priceRange: PriceRange,
    isReset: boolean = false,
  ) => {
    if (isReset) {
      setLoadingProducts(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const params = new URLSearchParams({
        startTime: String(startTime),
        page: String(pageNum),
        pageSize: '20',
      });
      if (priceRange !== 'ALL') {
        params.set('priceRange', priceRange);
      }

      const res = await fetchDealJson<ProductsPayload>(
        `/api/internal/deals/1k/products?${params.toString()}`,
      );
      if (res.success && res.data) {
        const { products: newProducts, hasNext: hasMore } = res.data;

        if (isReset) {
          setProducts(newProducts || []);
        } else {
          setProducts(prev => [...prev, ...(newProducts || [])]);
        }
        setHasNext(hasMore);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to fetch products:', err);
    } finally {
      setLoadingProducts(false);
      setLoadingMore(false);
    }
  };

  const fetchSuperCheap = async (
    pageNum: number,
    priceRange: PriceRange,
    isReset: boolean = false,
  ) => {
    if (isReset) {
      setLoadingProducts(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        pageSize: '20',
      });
      if (priceRange !== 'ALL') {
        params.set('priceRange', priceRange);
      }

      const res = await fetchDealJson<ProductsPayload>(
        `/api/internal/deals/1k/super-cheap?${params.toString()}`,
      );
      if (res.success && res.data) {
        const { products: newProducts, hasNext: hasMore } = res.data;

        if (isReset) {
          setProducts(newProducts || []);
        } else {
          setProducts(prev => [...prev, ...(newProducts || [])]);
        }
        setHasNext(hasMore);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to fetch super cheap products:', err);
    } finally {
      setLoadingProducts(false);
      setLoadingMore(false);
    }
  };

  // Cleanup observer khi unmount
  useEffect(() => {
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, []);

  // ─── Countdown đến hết khung giờ hiện tại ──

  useEffect(() => {
    if (!activeSlot || timeSlots.length === 0) return;

    const currentSlot = timeSlots.find(s => s.startTime === activeSlot);
    if (!currentSlot) return;

    const updateCountdown = () => {
      const now = Math.floor(Date.now() / 1000);
      const diff = currentSlot.endTime - now;

      if (diff <= 0) {
        setSlotCountdown('Đã kết thúc');
        return;
      }

      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      setSlotCountdown(
        `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [activeSlot, timeSlots]);

  // ─── Handle Săn Deal ──

  const handleGetDeal = async (product: FlashDealProduct) => {
    const dealId = String(product.id);
    setGeneratingId(dealId);

    // Mở tab ngay trong user gesture để tránh popup blocker
    const newTab = window.open('about:blank', '_blank');

    try {
      const shopeeUrl = buildShopeeUrl(product.shopId, product.itemId);
      let shortLink = '';

      if (isAuthenticated) {
        // Đã đăng nhập: gen link có subid2 (cashback tracking)
        const response = await shopeeService.generateAffiliateLink(shopeeUrl, 'vn', 'Dealweb');
        if (response.success && response.shortLink) {
          shortLink = response.shortLink;
        }
      } else {
        // Chưa đăng nhập: gen link public (không subid2)
        const response = await shopeeService.generatePublicLink(shopeeUrl, 'VunVen', 'Dealweb');
        if (response.success && response.data?.shortLink) {
          shortLink = response.data.shortLink;
        }
      }

      const targetUrl = shortLink || shopeeUrl;

      if (shortLink) {
        try {
          await navigator.clipboard.writeText(shortLink);
          setCopiedId(dealId);
          setTimeout(() => setCopiedId(null), 3000);
        } catch {
          // Clipboard không available (HTTP, iframe...) — bỏ qua
        }
      }

      if (newTab) {
        newTab.location.href = targetUrl;
      } else {
        // Fallback nếu popup vẫn bị block
        window.location.href = targetUrl;
      }
    } catch (err) {
      console.error('Failed to generate deal link:', err);
      const shopeeUrl = buildShopeeUrl(product.shopId, product.itemId);
      if (newTab) {
        newTab.location.href = shopeeUrl;
      } else {
        window.location.href = shopeeUrl;
      }
    } finally {
      setGeneratingId(null);
    }
  };

  // ─── Render ──────────────────────────────────────

  const activeSlotInfo = timeSlots.find(s => s.startTime === activeSlot);
  const isSlotStarted = activeSlotInfo
    ? Math.floor(Date.now() / 1000) >= activeSlotInfo.startTime
    : false;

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
                <Zap className="h-5 w-5 text-vv-orange" fill="currentColor" />
                <h1 className="text-display-md text-ink">Flash Deal</h1>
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
              <p className="mt-1 text-body-sm text-vv-textMuted">Deal rẻ 1K, 9K, 29K và deal hạt gạo cao từ các sàn</p>
            </div>
          </div>

          {/* ─── Mode Toggle: Flash Sale vs Siêu Rẻ ─── */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setDealMode('flash-sale')}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-sm border px-4 text-body-sm font-bold transition-all ${
                dealMode === 'flash-sale'
                  ? 'border-vv-orange bg-vv-orange text-on-primary shadow-card'
                  : 'border-hairline bg-canvas text-ink hover:border-hairline-soft hover:text-vv-orange'
              }`}
            >
              <Zap className="h-4 w-4" fill={dealMode === 'flash-sale' ? 'currentColor' : 'none'} />
              Flash Sale
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setDealMode('super-cheap')}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-sm border px-4 text-body-sm font-bold transition-all ${
                dealMode === 'super-cheap'
                  ? 'border-vv-success bg-vv-success text-on-primary shadow-card'
                  : 'border-hairline bg-canvas text-ink hover:border-hairline-soft hover:text-vv-success'
              }`}
            >
              <Tag className="h-4 w-4" />
              Siêu Rẻ
            </motion.button>
            <Link href="/shopee-hat-gao">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex h-10 shrink-0 items-center gap-2 rounded-sm border border-hairline bg-canvas px-4 text-body-sm font-bold text-ink transition-all hover:border-hairline-soft hover:text-vv-orange"
              >
                <Star className="h-4 w-4" />
                Shopee Xu
                <ArrowUpRight className="h-3.5 w-3.5" />
              </motion.div>
            </Link>
            <Link href="/laz">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex h-10 shrink-0 items-center gap-2 rounded-sm border border-hairline bg-canvas px-4 text-body-sm font-bold text-ink transition-all hover:border-hairline-soft hover:text-vv-orange"
              >
                <ShoppingCart className="h-4 w-4" />
                Deal Lazada
                <ArrowUpRight className="h-3.5 w-3.5" />
              </motion.div>
            </Link>
          </div>

          {/* ─── Time Slot Tabs + Countdown (cùng 1 hàng) ─── */}
          {dealMode === 'flash-sale' && (loadingSlots ? (
            <div className="flex items-center py-2 text-body-sm text-vv-textMuted">
              <Loader2 className="h-4 w-4 animate-spin text-vv-orange" />
              <span className="ml-2">Đang tải khung giờ...</span>
            </div>
          ) : (
            <div className="flex items-center gap-4 flex-wrap">
              {/* Time slots — left */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide flex-1 min-w-0">
                {timeSlots.map((slot) => {
                  const isActive = slot.startTime === activeSlot;
                  const now = Math.floor(Date.now() / 1000);
                  const isLive = now >= slot.startTime && now < slot.endTime;
                  const isUpcoming = now < slot.startTime;

                  return (
                    <motion.button
                      key={slot.startTime}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setActiveSlot(slot.startTime)}
                      className={`relative flex min-w-[92px] flex-col rounded-sm border px-3 py-2 text-left text-body-sm transition-all ${
                        isActive
                          ? 'border-vv-orange bg-vv-orange text-on-primary shadow-card'
                          : 'border-hairline bg-canvas/70 text-vv-textMuted hover:border-hairline-soft hover:bg-canvas'
                      }`}
                    >
                      <span className="font-mono text-base font-black">{slot.startTimeDisplay}</span>
                      <span className={`mt-0.5 text-caption-sm font-medium ${isLive ? 'text-vv-error' : isUpcoming ? 'text-vv-textMuted' : 'text-vv-textMutedSoft'}`}>
                        {isLive ? 'Đang diễn ra' : isUpcoming ? 'Sắp tới' : 'Đã qua'}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Countdown — right side, same row */}
              {activeSlotInfo && slotCountdown && (
                <div className="flex items-center gap-2 shrink-0">
                  <Clock className="h-4 w-4 text-vv-orange" />
                  <span className="text-caption-sm text-vv-textMuted hidden md:inline">
                    {isSlotStarted ? 'Kết thúc:' : 'Bắt đầu:'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {slotCountdown.split(':').map((digit, idx) => (
                      <div key={idx} className="flex items-center">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-sm bg-ink text-on-primary font-mono text-body-md font-bold tabular-nums">
                          {digit}
                        </span>
                        {idx < 2 && <span className="mx-0.5 text-body-md text-ink font-bold">:</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Siêu Rẻ description */}
          {dealMode === 'super-cheap' && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-sm border border-hairline bg-canvas px-3 py-2 text-ink shadow-card">
              <Tag className="h-4 w-4 text-vv-success" />
              <span className="text-body-sm">Sản phẩm siêu rẻ - Không giới hạn khung giờ</span>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div className="mx-auto max-w-[1280px] py-6 md:py-8 px-4">
        {/* ─── Price Range Tabs ─── */}
        <div className="flex gap-1.5 md:gap-2 mb-3 md:mb-4 overflow-x-auto scrollbar-hide">
          {PRICE_TABS.map((tab) => (
            <motion.button
              key={tab.key}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActivePriceRange(tab.key)}
              className={`px-3.5 md:px-5 py-2 md:py-2.5 rounded-full text-caption-sm md:text-body-sm font-bold whitespace-nowrap transition-all ${
                activePriceRange === tab.key
                  ? 'bg-vv-orange text-on-primary shadow-card'
                  : 'bg-canvas text-vv-textMuted hover:bg-surface-soft border border-hairline'
              }`}
            >
              {tab.key === 'ALL' ? 'Tất cả' : `${tab.label}`}
            </motion.button>
          ))}
        </div>

        {/* ─── Search Box ─── */}
        <div className="relative mb-4 md:mb-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" />
            <input
              type="text"
              placeholder="Tìm deal..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 md:py-3 bg-canvas border border-hairline rounded-sm text-body-sm text-ink placeholder:text-vv-textMuted focus:outline-none focus:ring-2 focus:ring-ink focus:border-transparent shadow-card transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-vv-textMuted hover:text-ink transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="text-caption-sm text-vv-textMuted mt-1.5 ml-1">
              Tìm thấy <strong className="text-vv-orange">{products.filter(p => p.productName.toLowerCase().includes(searchQuery.toLowerCase())).length}</strong> deal cho &ldquo;{searchQuery}&rdquo;
            </p>
          )}
        </div>

        {/* ─── Products Grid ─── */}
        {(() => {
          const filteredProducts = searchQuery
            ? products.filter(p => p.productName.toLowerCase().includes(searchQuery.toLowerCase()))
            : products;

          if (loadingProducts) return (
            <div className="flex flex-col items-center justify-center py-16">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <Loader2 className="h-8 w-8 text-vv-orange" />
              </motion.div>
              <p className="text-vv-textMuted mt-3 text-body-sm">Đang tải deal...</p>
            </div>
          );

          if (products.length === 0) return (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {/* Large countdown in empty state */}
              {slotCountdown && (
                <div className="mb-8">
                  <div className="flex items-center justify-center gap-3 mb-4">
                    {slotCountdown.split(':').map((digit, idx) => (
                      <div key={idx} className="flex items-center">
                        <span className="inline-flex h-20 w-20 items-center justify-center rounded-md bg-ink text-on-primary font-mono text-[2.5rem] font-bold tabular-nums shadow-card">
                          {digit}
                        </span>
                        {idx < 2 && <span className="mx-2 text-[2rem] text-ink font-bold">:</span>}
                      </div>
                    ))}
                  </div>
                  <p className="text-body-md text-vv-textMuted">
                    {isSlotStarted ? 'Deal kết thúc sau' : 'Deal bắt đầu sau'}
                  </p>
                </div>
              )}
              <Tag className="h-12 w-12 mx-auto text-vv-textMuted mb-3" />
              <p className="text-vv-textMuted mb-2">Chưa có deal nào cho khung giờ này</p>
              <p className="text-vv-textMutedSoft text-body-sm">Thử chọn khung giờ hoặc mức giá khác</p>
            </motion.div>
          );

          if (searchQuery && filteredProducts.length === 0) return (
            <motion.div
              className="text-center py-16"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <Search className="h-12 w-12 mx-auto text-vv-textMuted mb-3" />
              <p className="text-vv-textMuted mb-2">Không tìm thấy deal nào cho &ldquo;{searchQuery}&rdquo;</p>
              <p className="text-vv-textMutedSoft text-body-sm">Thử từ khoá khác hoặc xoá bộ lọc</p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-3 px-4 py-2 bg-vv-orange text-on-primary rounded-sm text-body-sm font-medium hover:bg-vv-orangeHover transition-colors"
              >
                Xoá tìm kiếm
              </button>
            </motion.div>
          );

          return (
          <>
            <div className="grid grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4 gap-2 md:gap-4">
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product, index) => {
                  const dealId = String(product.id);
                  const soldPercent = product.stock <= 0 ? 100 : Math.max(0, 100 - product.stock);

                  return (
                    <motion.div
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: Math.min(index * 0.03, 0.3) }}
                    >
                      <Card className="overflow-hidden hover:shadow-card transition-all duration-300 group border border-hairline shadow-card h-full flex flex-col rounded-md">
                        {/* Image */}
                        <div className="relative aspect-square bg-surface-soft overflow-hidden">
                          <img
                            src={getShopeeImageUrl(product.imageUrl)}
                            alt={product.productName}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            loading="lazy"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://placehold.co/300x300/f7f7f7/929292?text=Deal';
                            }}
                          />
                          {/* Discount badge */}
                          <div className="absolute top-0 right-0 bg-vv-orange text-on-primary px-1.5 md:px-2 py-0.5 md:py-1 text-[10px] md:text-xs font-bold rounded-bl-sm">
                            -{product.discountPercent}%
                          </div>
                          {/* Rating */}
                          {product.ratingStar > 0 && (
                            <div className="absolute bottom-1.5 left-1.5 md:bottom-2 md:left-2">
                              <Badge variant="secondary" className="bg-canvas/90 backdrop-blur-sm text-[10px] md:text-xs gap-0.5 px-1.5 py-0.5">
                                ⭐ {product.ratingStar}
                              </Badge>
                            </div>
                          )}
                          {/* Hết hàng overlay */}
                          {product.stock <= 0 && (
                            <div className="absolute inset-0 bg-scrim flex items-center justify-center">
                              <span className="text-on-primary font-bold text-xs md:text-sm bg-vv-error px-2.5 py-0.5 rounded-full">
                                Hết hàng
                              </span>
                            </div>
                          )}
                        </div>

                        <CardContent className="p-2.5 md:p-3 flex flex-col flex-1">
                          {/* Title */}
                          <p className="text-caption-sm md:text-body-sm font-medium text-ink line-clamp-2 mb-1.5 md:mb-2 min-h-[32px] md:min-h-[40px]">
                            {product.productName}
                          </p>

                          {/* Price */}
                          <div className="flex items-end gap-1.5 md:gap-2 mb-1.5 md:mb-2">
                            <span className="text-base md:text-lg font-black text-vv-orange">
                              {product.price}₫
                            </span>
                            <span className="text-[9px] md:text-[10px] text-vv-textMuted line-through mb-0.5">
                              {(product.priceBeforeDiscount / 100000).toLocaleString('vi-VN')}₫
                            </span>
                          </div>

                          {/* Stock bar */}
                          <div className="mb-2 md:mb-3 mt-auto">
                            <div className="flex items-center justify-between text-[9px] md:text-[10px] text-vv-textMuted mb-0.5 md:mb-1">
                              <span className="flex items-center gap-0.5">
                                <Flame className="h-2.5 w-2.5 md:h-3 md:w-3 text-vv-orange" />
                                Còn {product.stock}
                              </span>
                            </div>
                            <div className="w-full bg-surface-strong rounded-full h-1 md:h-1.5 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full bg-vv-orange"
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(soldPercent, 100)}%` }}
                                transition={{ duration: 0.8 }}
                              />
                            </div>
                          </div>

                          {/* Action button */}
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            onClick={() => handleGetDeal(product)}
                            disabled={generatingId === dealId || product.stock <= 0}
                            className={`w-full py-2 md:py-2.5 rounded-sm text-caption-sm md:text-body-sm font-bold transition-all flex items-center justify-center gap-1 md:gap-1.5 ${
                              product.stock <= 0
                                ? 'bg-surface-strong text-vv-textMuted cursor-not-allowed'
                                : copiedId === dealId
                                  ? 'bg-vv-success text-on-primary'
                                  : 'bg-vv-orange text-on-primary hover:bg-vv-orangeHover shadow-card'
                            }`}
                          >
                            {generatingId === dealId ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Đang tạo link...
                              </>
                            ) : copiedId === dealId ? (
                              <>
                                <Check className="h-4 w-4" />
                                Đã copy &amp; mở!
                              </>
                            ) : product.stock <= 0 ? (
                              'Hết hàng'
                            ) : (
                              <>
                                <ShoppingCart className="h-4 w-4" />
                                Săn Deal
                              </>
                            )}
                          </motion.button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Infinite scroll trigger */}
            <div ref={loadMoreRef} className="py-8 flex justify-center">
              {loadingMore && (
                <motion.div className="flex items-center gap-2 text-vv-textMuted">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-body-sm">Đang tải thêm...</span>
                </motion.div>
              )}
              {!hasNext && products.length > 0 && (
                <p className="text-vv-textMuted text-body-sm">Đã hiển thị tất cả deal 🎉</p>
              )}
            </div>
          </>
          );
        })()}

        {/* Bottom CTA */}
        <div className="mt-4 p-4 md:p-6 bg-ink rounded-md text-on-primary text-center">
          <h3 className="text-title-md md:text-display-sm mb-1 md:mb-2">Muốn hạt gạo thưởng nhiều hơn?</h3>
          <p className="text-on-primary/70 text-caption-sm md:text-body-sm mb-3 md:mb-4">
            Sử dụng công cụ nhận hạt gạo cho mọi đơn hàng Shopee, Lazada, TikTok
          </p>
          <div className="flex gap-2 md:gap-3 justify-center flex-wrap">
            <Button asChild className="bg-canvas text-ink hover:bg-surface-soft font-bold">
              <Link href="/merchants">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Nhận hạt gạo
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-on-primary/30 text-on-primary hover:bg-on-primary/10">
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Về Dashboard
              </Link>
            </Button>
          </div>
        </div>

        {/* SEO */}
        <div className="mt-6 text-center text-caption-sm text-vv-textMuted max-w-2xl mx-auto">
          <p>
            Flash Deal là chương trình deal đồng giá 1K, 9K, 29K từ Shopee.
            Mua qua Vun Vén để nhận thêm hạt gạo thưởng cashback.
            Dữ liệu được cập nhật tự động theo khung giờ flash sale.
          </p>
        </div>
      </div>
    </div>
  );
}
