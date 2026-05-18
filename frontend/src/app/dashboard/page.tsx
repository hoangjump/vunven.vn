'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import {
  transactionService,
  shopeeService,
  tiktokShopService,
  lazadaService,
  urlShortenerService,
  rankService,
  UserRankInfo,
  coinsService,
  CoinBalance,
  merchantService,
} from '@/lib/api';
import api from '@/lib/api';
import { Transaction, Merchant } from '@/types';
import { formatXu, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { BalanceDisplay } from '@/components/ui/balance-display';
import { FadeInView } from '@/components/ui/fade-in-view';

import SavedProductsWidget from '@/components/SavedProductsWidget';
import {
  ArrowUpRight,
  Gift,
  ShoppingBag,
  History,
  Users,

  Loader2,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  X,
  Zap,
  ClipboardPaste,
  ClipboardList,
  Target,
  Star,
} from 'lucide-react';
import dynamic from 'next/dynamic';

const PriceHistoryInline = dynamic(() => import('@/components/PriceHistoryInline'), {
  ssr: false,
  loading: () => null,
});

/* ─── Merchant Logo Helpers (same pattern as HomePageClient) ─── */
const MERCHANT_LOGO_TOKEN = 'pk_X-1ZO13GSgeOoUrIuJ6GMQ';

const LOGO_OVERRIDES: Record<string, string> = {
  shopee: `https://img.logo.dev/shopee.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  lazada: `https://img.logo.dev/lazada.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  tiki: `https://img.logo.dev/tiki.vn?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
  tiktok: `https://img.logo.dev/tiktok.com?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`,
};

function resolveLogoUrl(m: Merchant): string {
  const name = (m.merchantName || m.name || '').toLowerCase();
  for (const [key, url] of Object.entries(LOGO_OVERRIDES)) {
    if (name.includes(key)) return url;
  }
  if (m.logoUrl) {
    try {
      const parsed = new URL(m.logoUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return m.logoUrl;
    } catch { /* noop */ }
  }
  if (m.websiteUrl) {
    try {
      const domain = new URL(m.websiteUrl).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=${MERCHANT_LOGO_TOKEN}&size=400&format=png`;
    } catch { /* noop */ }
  }
  return `https://ui-avatars.com/api/?name=${encodeURIComponent((m.merchantName || m.name || 'M').charAt(0))}&background=f7f7f7&color=222222&size=128`;
}

/* ─── Category data for "Khám phá theo danh mục" ─── */
const DASHBOARD_CATEGORIES = [
  { label: 'Thời trang', href: '/categories?slug=thoi-trang', icon: '👗' },
  { label: 'Mỹ phẩm', href: '/categories?slug=my-pham-suc-khoe', icon: '💄' },
  { label: 'Điện tử', href: '/categories?slug=dien-tu', icon: '📱' },
  { label: 'Mẹ & Bé', href: '/categories?slug=me-be', icon: '🍼' },
  { label: 'Nhà cửa', href: '/categories?slug=nha-cua', icon: '🏠' },
  { label: 'Du lịch', href: '/categories?slug=du-lich', icon: '✈️' },
];


export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [productLink, setProductLink] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [normalShortUrl, setNormalShortUrl] = useState('');
  const [facebookShortUrl, setFacebookShortUrl] = useState('');
  const [useFacebookMode, setUseFacebookMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [showLinkOptions, setShowLinkOptions] = useState(false);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [isTikTokLink, setIsTikTokLink] = useState(false);
  const [isLazadaLink, setIsLazadaLink] = useState(false);
  const [tiktokProductInfo, setTiktokProductInfo] = useState<{
    productName: string;
    productImage: string;
    productPrice: { minimum_amount: string; maximum_amount: string; currency: string };
    commission: { amount: string; currency: string; rate: number };
    estimatedCashback: number;
  } | null>(null);
  const [savedRefreshKey, setSavedRefreshKey] = useState(0);
  const [featuredMerchants, setFeaturedMerchants] = useState<Merchant[]>([]);

  const displayLink = useFacebookMode
    ? facebookShortUrl || generatedLink
    : normalShortUrl || generatedLink;

  const userInitial = (user?.fullName || user?.email || 'U').trim().charAt(0).toUpperCase();
  const avatarSrc = user?.avatar || (user?.fullName
    ? `https://api.dicebear.com/9.x/notionists-neutral/svg?seed=${encodeURIComponent(user.fullName)}&radius=50&backgroundColor=ffffff`
    : user?.email
      ? `https://api.dicebear.com/9.x/notionists-neutral/svg?seed=${encodeURIComponent(user.email)}&radius=50&backgroundColor=ffffff`
      : '');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      try {
        const res = await transactionService.getMyTransactions({ limit: 5 });
        const txData = res?.data?.data || res?.data || [];
        setTransactions(Array.isArray(txData) ? txData : []);

        try {
          const rankRes = await rankService.getMyRank();
          if (rankRes.success) setRankInfo(rankRes.data);
        } catch { /* ignore */ }

        try {
          const coinData = await coinsService.getBalance();
          setCoinBalance(coinData);
        } catch { /* ignore */ }

        try {
          const merchantRes = await merchantService.getMerchants({ featured: true, limit: 12 });
          const merchantData = merchantRes?.data || merchantRes || [];
          setFeaturedMerchants(Array.isArray(merchantData) ? merchantData : []);
        } catch { /* ignore */ }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="container py-10 flex items-center justify-center min-h-[60vh]">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
          <Loader2 className="h-8 w-8 text-vv-orange" />
        </motion.div>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="success" className="text-[10px] px-1.5 py-0">Đã xác nhận</Badge>;
      case 'pending':
        return <Badge variant="warning" className="text-[10px] px-1.5 py-0">Đang chờ</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Từ chối</Badge>;
      case 'approved':
        return <Badge variant="success" className="text-[10px] px-1.5 py-0">Đã duyệt</Badge>;
      case 'paid':
        return <Badge variant="success" className="text-[10px] px-1.5 py-0">Đã trả</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{status}</Badge>;
    }
  };


  const handleGetCashback = async () => {
    if (!productLink) return;

    const lowerLink = productLink.toLowerCase();
    const isShopee = lowerLink.includes('shopee') || lowerLink.includes('shp.ee');
    const isTikTok = lowerLink.includes('tiktok') || lowerLink.includes('vt.tiktok');
    const isLazada = lowerLink.includes('lazada.vn') || lowerLink.includes('s.lazada.vn');

    if (!isShopee && !isTikTok && !isLazada) {
      setLinkError('Hiện tại chỉ hỗ trợ link Shopee, TikTok Shop và Lazada. Các sàn khác sẽ sớm được hỗ trợ!');
      return;
    }

    setGenerating(true);
    setLinkError('');
    setGeneratedLink('');
    setNormalShortUrl('');
    setFacebookShortUrl('');
    setUseFacebookMode(false);
    setIsTikTokLink(false);
    setIsLazadaLink(false);
    setTiktokProductInfo(null);
    setShowLinkOptions(false);
    setShowPriceHistory(false);

    try {
      let affiliateLink = '';
      let shortenedUrl = '';
      let platformName = '';
      let tiktokSaveData: { name?: string; imageUrl?: string; price?: number } | null = null;

      if (isShopee) {
        const response = await shopeeService.generateAffiliateLink(productLink, 'vn');
        if (response.success && response.shortLink) {
          affiliateLink = response.shortLink;
          shortenedUrl = response.shortLink;
          platformName = 'Shopee';
        } else {
          setLinkError(response.message || 'Không thể tạo link Shopee. Vui lòng thử lại.');
          return;
        }
      } else if (isTikTok) {
        const response = await tiktokShopService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLink = response.data.shortUrl;
          platformName = 'TikTok Shop';
          setIsTikTokLink(true);
          const tiktokInfo = {
            productName: response.data.productName || '',
            productImage: response.data.productImage || '',
            productPrice: response.data.productPrice || { minimum_amount: '0', maximum_amount: '0', currency: 'VND' },
            commission: response.data.commission || { amount: '0', currency: 'VND', rate: 0 },
            estimatedCashback: response.data.estimatedCashback || 0,
          };
          setTiktokProductInfo(tiktokInfo);
          tiktokSaveData = {
            name: tiktokInfo.productName || undefined,
            imageUrl: tiktokInfo.productImage || undefined,
            price: tiktokInfo.productPrice?.minimum_amount
              ? parseFloat(tiktokInfo.productPrice.minimum_amount) : undefined,
          };
        } else {
          setLinkError(response.message || 'Không thể tạo link TikTok Shop. Vui lòng thử lại.');
          return;
        }
      } else if (isLazada) {
        const response = await lazadaService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLink = response.data.shortUrl;
          platformName = 'Lazada';
          setIsLazadaLink(true);
          tiktokSaveData = {
            name: `Sản phẩm Lazada - ${new Date().toLocaleString('vi-VN')}`,
            imageUrl: 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
          };
        } else {
          setLinkError(response.message || 'Không thể tạo link Lazada. Vui lòng thử lại.');
          return;
        }
      }

      if (affiliateLink) {
        setGeneratedLink(affiliateLink);

        if (shortenedUrl) {
          setNormalShortUrl(shortenedUrl);
        } else {
          try {
            const normalResponse = await urlShortenerService.createShortUrl({
              originalUrl: affiliateLink,
              title: `${platformName} Hoàn Tiền - ${new Date().toLocaleDateString('vi-VN')}`,
            });
            if (normalResponse.success && normalResponse.data?.shortUrl) {
              setNormalShortUrl(normalResponse.data.shortUrl);
            }
          } catch { /* ignore */ }
        }

        if (isShopee) {
          try {
            const facebookWrappedLink = `https://www.facebook.com/flx/warn/?u=${encodeURIComponent(affiliateLink)}`;
            const facebookResponse = await urlShortenerService.createShortUrl({
              originalUrl: facebookWrappedLink,
              title: `${platformName} FB - ${new Date().toLocaleDateString('vi-VN')}`,
            });
            if (facebookResponse.success && facebookResponse.data?.shortUrl) {
              setFacebookShortUrl(facebookResponse.data.shortUrl);
            }
          } catch { /* ignore */ }
        }

        const savePlatform = isShopee ? 'shopee' : isTikTok ? 'tiktok' : 'lazada';
        const savePayload: Record<string, unknown> = {
          platform: savePlatform,
          productUrl: productLink,
          affiliateUrl: affiliateLink,
          shortUrl: shortenedUrl || '',
        };
        if (tiktokSaveData) Object.assign(savePayload, tiktokSaveData);
        api.post('/saved-products', savePayload).then(() => {
          setTimeout(() => setSavedRefreshKey((k) => k + 1), 1500);
        }).catch(() => {});
      }
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { message?: string } } };
      if (error.response?.status === 401) {
        router.push('/login');
        return;
      }
      setLinkError(error.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (displayLink) {
      await navigator.clipboard.writeText(displayLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };


  return (
    <div className="bg-canvas text-ink">
      <div className="container mx-auto px-4 py-8 max-w-[1280px]">

        {/* ═══ PAGE TITLE (display-lg) ═══ */}
        <FadeInView direction="up">
          <h1 className="text-display-lg text-ink">Tổng quan hạt gạo</h1>
        </FadeInView>

        {/* ═══ HERO CARD — compact gradient (smaller padding) ═══ */}
        <FadeInView direction="up" delay={0.05}>
          <section className="mt-6 rounded-md overflow-hidden shadow-card bg-gradient-to-br from-vv-orange via-[#e86a10] to-[#c85a08]">
            <div className="px-4 py-3 md:px-5 md:py-4">
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-white/15">
                  {avatarSrc ? (
                    <img src={avatarSrc} alt={user?.fullName || 'User'} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-body-md font-semibold text-white">{userInitial}</span>
                  )}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h2 className="text-title-md text-white">Xin chào, {user?.fullName || 'User'}!</h2>
                  <p className="text-caption-sm text-white/80">
                    Rank <span className="font-semibold text-white">{rankInfo?.currentRank?.nameVi || 'Tập Sự'}</span>
                    {' · '}Hoàn <span className="font-semibold">60%</span> thưởng
                    {' · '}Hoa hồng ngày đổi 1, 15, 25 hàng tháng.
                  </p>
                </div>
                {/* CTA buttons */}
                <div className="hidden md:flex items-center gap-2 shrink-0">
                  <Button variant="secondary" size="xs" asChild className="bg-white/20 border-white/30 text-white hover:bg-white/30">
                    <Link href="/referral"><Users className="mr-1.5 h-3.5 w-3.5" />Mời Bạn Thêm %</Link>
                  </Button>
                  <Button variant="secondary" size="xs" asChild className="bg-white text-vv-orange border-white hover:bg-white/90">
                    <Link href="/merchants"><ExternalLink className="mr-1.5 h-3.5 w-3.5" />Lấy Link Hoàn Tiền</Link>
                  </Button>
                </div>
                {/* Rank badge — desktop */}
                <div className="hidden desktop:flex items-center gap-3 shrink-0 pl-4 border-l border-white/20">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 border border-white/30">
                    <Star className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="text-caption font-bold text-white">{rankInfo?.currentRank?.nameVi || 'TẬP SỰ'}</p>
                    <p className="text-caption-sm text-white/70">Đơn: {rankInfo?.totalOrders ?? 0}/{rankInfo?.nextRank?.minOrders ?? 10} · Còn {rankInfo?.ordersToNextRank ?? 10} đơn lên {rankInfo?.nextRank?.nameVi || 'Cao Thủ'}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </FadeInView>

        {/* ═══ BALANCE + LINK GENERATOR — compact row ═══ */}
        <FadeInView direction="up" delay={0.1}>
          <section className="mt-6 grid grid-cols-1 gap-4 desktop:grid-cols-[auto_1fr]">
            {/* Balance — compact */}
            <div className="flex items-center gap-4 rounded-md border border-hairline bg-canvas p-4 shadow-card">
              <div className="text-center">
                <p className="text-display-md text-ink tabular-nums">{(coinBalance?.coinBalance ?? 0).toLocaleString('vi-VN')}</p>
                <p className="text-caption-sm text-vv-textMuted">hạt gạo khả dụng</p>
              </div>
              {(coinBalance?.pendingCoins ?? 0) > 0 && (
                <div className="border-l border-hairline pl-4 text-center">
                  <p className="text-title-md text-vv-orange tabular-nums">+{(coinBalance?.pendingCoins ?? 0).toLocaleString('vi-VN')}</p>
                  <p className="text-caption-sm text-vv-textMuted">đang chờ</p>
                </div>
              )}
            </div>

            {/* Link Generator — inline */}
            <div className="rounded-md border border-hairline shadow-card overflow-hidden border-l-4 border-l-vv-orange">
              <div className="p-4">
                <div className="mb-2">
                  <p className="text-title-md text-ink">Dán link để nhận hạt gạo</p>
                  <p className="text-caption-sm text-vv-textMuted">Hỗ trợ Shopee, TikTok Shop và Lazada</p>
                </div>
                <div className="flex flex-col gap-2 md:flex-row">
                  <div className="relative flex-1">
                    <Input
                      type="url"
                      placeholder="Dán link sản phẩm vào đây..."
                      className="h-11 rounded-sm border-hairline bg-surface-soft pr-12 text-body-sm text-ink placeholder:text-vv-textMuted"
                      value={productLink}
                      onChange={(e) => {
                        setProductLink(e.target.value);
                        setGeneratedLink('');
                        setNormalShortUrl('');
                        setFacebookShortUrl('');
                        setLinkError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleGetCashback()}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const text = await navigator.clipboard.readText();
                          if (text) {
                            setProductLink(text);
                            setGeneratedLink('');
                            setNormalShortUrl('');
                            setFacebookShortUrl('');
                            setLinkError('');
                          }
                        } catch { /* clipboard permission denied */ }
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-vv-textMuted transition-all hover:bg-surface-strong hover:text-vv-orange"
                      title="Dán từ clipboard"
                    >
                      <ClipboardPaste className="h-4 w-4" />
                    </button>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleGetCashback}
                    disabled={!productLink || generating}
                  >
                    {generating ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <ExternalLink className="mr-1 h-4 w-4" />
                    )}
                    {generating ? 'Tạo...' : 'Lấy link'}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </FadeInView>

        {/* ═══ STAT CARDS ROW — 4 cards ═══ */}
        <FadeInView direction="up" delay={0.2}>
          <section className="mt-6 grid grid-cols-2 gap-3 tablet:grid-cols-4">
            <div className="rounded-md border border-hairline bg-canvas p-4 shadow-card flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vv-orange/10">
                <ShoppingBag className="h-5 w-5 text-vv-orange" />
              </div>
              <div>
                <p className="text-caption-sm text-vv-textMuted">Đơn Thành Công</p>
                <p className="text-display-sm text-ink">{rankInfo?.totalOrders ?? 0}</p>
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-canvas p-4 shadow-card flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vv-success/10">
                <span className="text-title-md text-vv-success">$</span>
              </div>
              <div>
                <p className="text-caption-sm text-vv-textMuted">Tổng Tích Lũy</p>
                <p className="text-display-sm text-ink">{(coinBalance?.totalEarned ?? 0).toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-canvas p-4 shadow-card flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-legal-link/10">
                <Target className="h-5 w-5 text-legal-link" />
              </div>
              <div>
                <p className="text-caption-sm text-vv-textMuted">Khả Dụng</p>
                <p className="text-display-sm text-ink">{(coinBalance?.coinBalance ?? 0).toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-canvas p-4 shadow-card flex items-center gap-3 relative">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vv-orange/10">
                <Gift className="h-5 w-5 text-vv-orange" />
              </div>
              <div>
                <p className="text-caption-sm text-vv-textMuted">Mời Thành Công</p>
                <p className="text-display-sm text-ink">0</p>
              </div>
              <Link href="/referral" className="absolute right-3 top-3 text-caption-sm text-vv-orange hover:underline">Chi tiết →</Link>
            </div>
          </section>
        </FadeInView>

        {/* ═══ QUICK ACTIONS — compact row ═══ */}
        <FadeInView direction="up" delay={0.22}>
          <section className="mt-6">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <Link href="/transactions" className="flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-body-sm text-ink hover:bg-surface-soft transition-colors shrink-0">
                <History className="h-4 w-4 text-vv-textMuted" />Lịch sử gạo
              </Link>
              <Link href="/nhap-don" className="flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-body-sm text-ink hover:bg-surface-soft transition-colors shrink-0">
                <ClipboardList className="h-4 w-4 text-vv-textMuted" />Báo đơn thiếu
              </Link>
              <Link href="/rewards" className="flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-body-sm text-ink hover:bg-surface-soft transition-colors shrink-0">
                <Target className="h-4 w-4 text-vv-textMuted" />Hũ mục tiêu
              </Link>
              <Link href="/rank" className="flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-body-sm text-ink hover:bg-surface-soft transition-colors shrink-0">
                <Star className="h-4 w-4 text-vv-textMuted" />Xem hạng
              </Link>
              <Link href="/saved" className="flex items-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-body-sm text-ink hover:bg-surface-soft transition-colors shrink-0">
                <ShoppingBag className="h-4 w-4 text-vv-textMuted" />Đã lưu
              </Link>
            </div>
          </section>
        </FadeInView>

        {/* ═══ 2-COL: Transactions + Community ═══ */}
        <div className="mt-6 grid grid-cols-1 gap-6 desktop:grid-cols-2">
          <FadeInView direction="up" delay={0.24}>
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-title-md text-ink">Giao dịch gần đây</h2>
                <Button variant="ghost" size="xs" asChild>
                  <Link href="/transactions">Xem tất cả</Link>
                </Button>
              </div>
              <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
                {loading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-5 w-5 animate-spin text-vv-textMuted" />
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="text-center py-8">
                    <ShoppingBag className="h-8 w-8 mx-auto text-vv-textMuted mb-2" />
                    <p className="text-body-sm text-vv-textMuted">Chưa có giao dịch nào</p>
                  </div>
                ) : (
                  <div>
                    {transactions.map((tx) => (
                      <div
                        key={tx.transactionId}
                        className="flex items-center justify-between py-3 px-4 hover:bg-surface-soft transition-colors border-b border-hairline last:border-b-0"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-sm bg-surface-soft flex items-center justify-center flex-shrink-0 overflow-hidden border border-hairline">
                            <ShoppingBag className="h-3.5 w-3.5 text-vv-textMuted" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-body-sm font-medium text-ink truncate">
                              {tx.itemName || tx.merchant?.merchantName || 'Cửa hàng'}
                            </p>
                            <p className="text-caption-sm text-vv-textMuted">{formatDate(tx.createdAt)}</p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 ml-3">
                          <p className="text-body-sm font-bold text-vv-success">+{formatXu(tx.cashbackAmount)}</p>
                          {getStatusBadge(tx.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </FadeInView>
          <FadeInView direction="up" delay={0.26}>
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-title-md text-ink">Cộng đồng săn deal</h2>
                <Button variant="ghost" size="xs" asChild>
                  <Link href="/community">Xem thêm</Link>
                </Button>
              </div>
              <div className="rounded-md border border-hairline bg-canvas shadow-card p-4 h-[200px] flex flex-col">
                <div className="flex-1 flex items-center justify-center text-center">
                  <div>
                    <Users className="h-8 w-8 mx-auto text-vv-textMuted mb-2" />
                    <p className="text-body-sm text-vv-textMuted">Chia sẻ deal hot với cộng đồng</p>
                    <Button variant="primary" size="xs" asChild className="mt-3">
                      <Link href="/community">Tham gia ngay</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          </FadeInView>
        </div>

        {/* ═══ "Mua sắm nhận hạt gạo" — Rakuten-style list rows (3-col grid of rows) ═══ */}
        {featuredMerchants.length > 0 && (
          <FadeInView direction="up" delay={0.25}>
            <section className="mt-10">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-display-md text-ink">Mua sắm nhận hạt gạo</h2>
                  <p className="text-body-sm text-vv-textMuted mt-1">Chọn cửa hàng yêu thích, mua sắm qua link để tích gạo</p>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/merchants">Xem tất cả →</Link>
                </Button>
              </div>
              <div className="marquee-fade overflow-hidden">
                <div className="animate-marquee flex gap-3">
                  {[...featuredMerchants.slice(0, 9), ...featuredMerchants.slice(0, 9)].map((merchant, i) => {
                    const mId = merchant.id ?? merchant.merchantId;
                    const mName = merchant.name ?? merchant.merchantName;
                    const mSlug = merchant.slug ?? String(mId);
                    const cashback = merchant.cashbackRate ?? merchant.commissionRate;
                    const logoSrc = resolveLogoUrl(merchant);
                    const desc = merchant.description || 'Tích hạt gạo khi mua sắm';
                    return (
                      <div
                        key={`${mId}-${i}`}
                        className="flex-shrink-0 w-[260px] flex items-center gap-3 rounded-md border border-hairline bg-canvas p-4 hover:shadow-card transition-shadow"
                      >
                        {/* Logo */}
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-surface-soft border border-hairline overflow-hidden">
                          <img
                            src={logoSrc}
                            alt={mName}
                            className="h-10 w-10 object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(mName.charAt(0))}&background=f7f7f7&color=222222&size=128`;
                            }}
                          />
                        </div>
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-body-sm font-semibold text-ink truncate">{mName}</p>
                          <p className="text-body-sm text-vv-orange font-medium">Đến {cashback}% hạt gạo</p>
                          <p className="text-caption-sm text-vv-textMuted truncate">{desc}</p>
                        </div>
                        {/* Shop button */}
                        <Link
                          href={`/merchants/${mSlug}`}
                          className="shrink-0 rounded-full border border-vv-orange px-4 py-1.5 text-button-sm font-medium text-vv-orange hover:bg-vv-orange hover:text-on-primary transition-colors"
                        >
                          Shop
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </FadeInView>
        )}

        {/* ═══ NEW: "Deal hot hôm nay" — Horizontal scroll cards (Rakuten-style) ═══ */}
        <FadeInView direction="up" delay={0.3}>
          <section className="mt-10">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-display-md text-ink">Deal hot hôm nay</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/coupons">Xem thêm →</Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
              {/* Deal card 1: Flash Deal 1K */}
              <Link href="/deals/1k" className="rounded-md border border-hairline bg-gradient-to-br from-vv-orange/5 to-canvas shadow-card overflow-hidden hover:shadow-card-rest transition-shadow group">
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-vv-orange/10">
                      <Zap className="h-6 w-6 text-vv-orange" fill="currentColor" />
                    </div>
                    <Badge variant="hot" size="sm">HOT</Badge>
                  </div>
                  <p className="text-title-md text-ink group-hover:text-vv-orange transition-colors">Flash Deal 1K</p>
                  <p className="text-body-sm text-vv-textMuted mt-1">Săn deal đồng giá 1K, 9K, 29K từ Shopee mỗi ngày</p>
                  <div className="mt-4 flex items-center gap-1 text-button-sm text-vv-orange font-medium">
                    Săn ngay <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>

              {/* Deal card 2: Mã giảm giá */}
              <Link href="/coupons" className="rounded-md border border-hairline bg-gradient-to-br from-vv-success/5 to-canvas shadow-card overflow-hidden hover:shadow-card-rest transition-shadow group">
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-vv-success/10">
                      <Gift className="h-6 w-6 text-vv-success" />
                    </div>
                    <Badge variant="success" size="sm">MỚI</Badge>
                  </div>
                  <p className="text-title-md text-ink group-hover:text-vv-success transition-colors">Mã giảm giá</p>
                  <p className="text-body-sm text-vv-textMuted mt-1">Tổng hợp mã giảm giá Shopee, Lazada, TikTok Shop</p>
                  <div className="mt-4 flex items-center gap-1 text-button-sm text-vv-success font-medium">
                    Xem mã <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>

              {/* Deal card 3: Mời bạn */}
              <Link href="/referral" className="rounded-md border border-hairline bg-gradient-to-br from-legal-link/5 to-canvas shadow-card overflow-hidden hover:shadow-card-rest transition-shadow group">
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-legal-link/10">
                      <Star className="h-6 w-6 text-legal-link" />
                    </div>
                    <Badge variant="secondary" size="sm">x2 GẠO</Badge>
                  </div>
                  <p className="text-title-md text-ink group-hover:text-legal-link transition-colors">Mời bạn nhận gạo</p>
                  <p className="text-body-sm text-vv-textMuted mt-1">Rủ bạn bè tham gia, cả hai cùng nhận 50.000 hạt gạo</p>
                  <div className="mt-4 flex items-center gap-1 text-button-sm text-legal-link font-medium">
                    Mời ngay <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>

              {/* Deal card 4: Nhập đơn */}
              <Link href="/nhap-don" className="rounded-md border border-hairline bg-gradient-to-br from-vv-orange/5 to-canvas shadow-card overflow-hidden hover:shadow-card-rest transition-shadow group">
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-vv-orange/10">
                      <ClipboardList className="h-6 w-6 text-vv-orange" />
                    </div>
                  </div>
                  <p className="text-title-md text-ink group-hover:text-vv-orange transition-colors">Báo đơn thiếu gạo</p>
                  <p className="text-body-sm text-vv-textMuted mt-1">Nhập mã đơn hàng để kiểm tra và nhận hạt gạo bị thiếu</p>
                  <div className="mt-4 flex items-center gap-1 text-button-sm text-vv-orange font-medium">
                    Nhập đơn <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>
            </div>
          </section>
        </FadeInView>

        {/* ═══ NEW: "Khám phá theo danh mục" — Category Icons Row (Rakuten-style) ═══ */}
        <FadeInView direction="up" delay={0.35}>
          <section className="mt-10">
            <h2 className="text-display-md text-ink mb-5">Khám phá theo danh mục</h2>
            <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide -mx-4 px-4">
              {DASHBOARD_CATEGORIES.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  className="flex-shrink-0 flex flex-col items-center gap-2 rounded-md border border-hairline bg-canvas p-4 w-[110px] shadow-card hover:shadow-card-rest hover:border-vv-orange/30 transition-all group"
                >
                  <span className="text-3xl group-hover:scale-110 transition-transform">{cat.icon}</span>
                  <span className="text-body-sm font-medium text-ink text-center whitespace-nowrap">{cat.label}</span>
                </Link>
              ))}
            </div>
          </section>
        </FadeInView>

        {/* ═══ EVENT BANNER — referral CTA ═══ */}
        <FadeInView direction="up" delay={0.4}>
          <section className="mt-8 rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
            <Link href="/referral" className="flex items-center gap-4 p-4 hover:bg-surface-soft transition-colors">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-vv-orange/10">
                <Gift className="h-6 w-6 text-vv-orange" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="hot" size="sm">SỰ KIỆN</Badge>
                  <span className="text-body-sm text-vv-textMuted">Rủ ngay hội bạn</span>
                </div>
                <p className="text-title-md text-ink mt-0.5">Rủ bạn nhập hội, xẻng về cả đôi</p>
                <p className="text-body-sm text-vv-textMuted">Mở sự kiện để xem thể lệ và nhận thưởng.</p>
              </div>
              <ArrowUpRight className="h-5 w-5 text-vv-orange shrink-0" />
            </Link>
          </section>
        </FadeInView>

        {/* ═══ SAVED PRODUCTS ═══ */}
        <FadeInView direction="up" delay={0.6}>
          <section className="mt-6">
            <SavedProductsWidget refreshKey={savedRefreshKey} />
          </section>
        </FadeInView>

      </div>
    </div>
  );
}
