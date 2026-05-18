'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store';
import { shopeeService, tiktokShopService, lazadaService, tikiService, urlShortenerService, merchantService } from '@/lib/api';
import api from '@/lib/api';
import { TedPageLoader } from '@/components/ui/ted-loader';
import { SearchBarPill, type SearchBarSegment } from '@/components/ui/search-bar-pill';
import { MerchantGrid } from '@/components/merchants/MerchantGrid';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Merchant } from '@/types';
import {
  AlertTriangle,
  Trash2,
  MousePointer2,
  CheckCircle,
  Zap,
  Clock,
  ExternalLink,
  Loader2,
  Copy,
  Check,
  Sparkles,
  QrCode,
  X,
  ClipboardPaste,
  FolderOpen,
} from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';

// Dynamic import để tránh SSR issues với recharts
const PriceHistoryInline = dynamic(() => import('@/components/PriceHistoryInline'), {
  ssr: false,
  loading: () => null,
});

// Category filter chips
const CATEGORY_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'shopping', label: 'Mua sắm' },
  { key: 'food', label: 'Đồ ăn' },
  { key: 'travel', label: 'Du lịch' },
  { key: 'fashion', label: 'Thời trang' },
  { key: 'tech', label: 'Công nghệ' },
  { key: 'beauty', label: 'Làm đẹp' },
];

// Platform detection based on URL
const detectPlatform = (url: string): {
  platform: string;
  icon: string;
  color: string;
  timeNote: string;
} | null => {
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.includes('shopee') || lowerUrl.includes('shp.ee')) {
    return { platform: 'Shopee', icon: '🛒', color: 'bg-orange-500', timeNote: 'Ghi nhận: Trong 24h' };
  }
  if (lowerUrl.includes('shopeefood') || lowerUrl.includes('now.vn')) {
    return { platform: 'ShopeeFood', icon: '🍔', color: 'bg-orange-600', timeNote: 'Ghi nhận: Trong 24h' };
  }
  if (lowerUrl.includes('tiktok.com')) {
    return { platform: 'TikTok Shop', icon: '🎵', color: 'bg-black', timeNote: 'Ghi nhận: Trong 24h' };
  }
  if (lowerUrl.includes('lazada.vn')) {
    return { platform: 'Lazada', icon: '🛍️', color: 'bg-blue-600', timeNote: 'Ghi nhận: Tối đa 48h' };
  }
  if (lowerUrl.includes('tiki.vn')) {
    return { platform: 'Tiki', icon: '📦', color: 'bg-blue-500', timeNote: 'Ghi nhận: Tối đa 48h' };
  }
  if (lowerUrl.includes('sendo.vn')) {
    return { platform: 'Sendo', icon: '🔴', color: 'bg-red-500', timeNote: 'Ghi nhận: Tối đa 48h' };
  }

  return null;
};

export default function MerchantsPageClient() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();

  // Search & filter state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loadingMerchants, setLoadingMerchants] = useState(true);

  // Link generator state
  const [productLink, setProductLink] = useState('');
  const [affiliateLink, setAffiliateLink] = useState('');
  const [normalShortUrl, setNormalShortUrl] = useState('');
  const [facebookShortUrl, setFacebookShortUrl] = useState('');
  const [useFacebookMode, setUseFacebookMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [isTikTokLink, setIsTikTokLink] = useState(false);
  const [isLazadaLink, setIsLazadaLink] = useState(false);
  const [tiktokProductInfo, setTiktokProductInfo] = useState<{
    productName: string;
    productImage: string;
    productPrice: { minimum_amount: string; maximum_amount: string; currency: string };
    commission: { amount: string; currency: string; rate: number };
    estimatedCashback: number;
  } | null>(null);

  // Link hiển thị dựa trên mode
  const displayLink = useFacebookMode
    ? (facebookShortUrl || affiliateLink)
    : (normalShortUrl || affiliateLink);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/merchants');
    }
  }, [authLoading, isAuthenticated, router]);

  // Load merchants
  const loadMerchants = useCallback(async () => {
    setLoadingMerchants(true);
    try {
      const params: { search?: string; category?: string; limit?: number } = { limit: 40 };
      if (query) params.search = query;
      if (category) params.category = category;
      const res = await merchantService.getMerchants(params);
      const data: Merchant[] = res?.data?.data ?? res?.data ?? res?.merchants ?? [];
      setMerchants(data);
    } catch {
      setMerchants([]);
    } finally {
      setLoadingMerchants(false);
    }
  }, [query, category]);

  useEffect(() => {
    if (isAuthenticated) {
      loadMerchants();
    }
  }, [isAuthenticated, loadMerchants]);

  const detectedPlatform = productLink ? detectPlatform(productLink) : null;

  // Show loading while checking auth
  if (authLoading || !isAuthenticated) {
    return <TedPageLoader text="Đang kiểm tra đăng nhập..." />;
  }

  const handleSearch = () => {
    loadMerchants();
  };

  const handleCategoryFilter = (key: string) => {
    setActiveCategory(key);
    setCategory(key === 'all' ? '' : key);
  };

  const handleGenerateLink = async () => {
    if (!productLink) return;

    if (!detectedPlatform) {
      setError('Không nhận diện được nền tảng. Vui lòng nhập link từ Shopee, TikTok Shop...');
      return;
    }

    const supportedPlatforms = ['Shopee', 'TikTok Shop', 'Lazada', 'Tiki'];
    if (!supportedPlatforms.includes(detectedPlatform.platform)) {
      setError(`Hiện tại hỗ trợ Shopee, TikTok Shop, Lazada và Tiki. ${detectedPlatform.platform} sẽ sớm được hỗ trợ!`);
      return;
    }

    setLoading(true);
    setError('');
    setNormalShortUrl('');
    setFacebookShortUrl('');
    setUseFacebookMode(false);
    setIsTikTokLink(false);
    setIsLazadaLink(false);
    setTiktokProductInfo(null);

    try {
      let affiliateLinkResult = '';
      let shortenedUrl = '';
      const platformName = detectedPlatform.platform;
      let tiktokSaveData: { name?: string; imageUrl?: string; price?: number } | null = null;

      if (platformName === 'Shopee') {
        const response = await shopeeService.generateAffiliateLink(productLink, 'vn');
        if (response.success && response.shortLink) {
          affiliateLinkResult = response.shortLink;
          shortenedUrl = response.shortLink;
        } else {
          setError(response.message || 'Không thể tạo link Shopee. Vui lòng thử lại.');
          return;
        }
      } else if (platformName === 'TikTok Shop') {
        const response = await tiktokShopService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLinkResult = response.data.shortUrl;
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
          setError(response.message || 'Không thể tạo link TikTok Shop. Vui lòng thử lại.');
          return;
        }
      } else if (platformName === 'Lazada') {
        const response = await lazadaService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLinkResult = response.data.shortUrl;
          setIsLazadaLink(true);
          tiktokSaveData = {
            name: `Sản phẩm Lazada - ${new Date().toLocaleString('vi-VN')}`,
            imageUrl: 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
          };
        } else {
          setError(response.message || 'Không thể tạo link Lazada. Vui lòng thử lại.');
          return;
        }
      } else if (platformName === 'Tiki') {
        const response = await tikiService.generateAffiliateLink(productLink);
        if (response.success && response.shortLink) {
          affiliateLinkResult = response.shortLink;
          shortenedUrl = response.shortLink;
          tiktokSaveData = {
            name: `Sản phẩm Tiki - ${new Date().toLocaleString('vi-VN')}`,
            imageUrl: 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
          };
        } else {
          setError(response.message || 'Không thể tạo link Tiki. Vui lòng thử lại.');
          return;
        }
      }

      if (affiliateLinkResult) {
        setAffiliateLink(affiliateLinkResult);

        if (shortenedUrl) {
          setNormalShortUrl(shortenedUrl);
        } else {
          try {
            const normalResponse = await urlShortenerService.createShortUrl({
              originalUrl: affiliateLinkResult,
              title: `${platformName} Hoàn Tiền - ${new Date().toLocaleDateString('vi-VN')}`,
            });
            if (normalResponse.success && normalResponse.data?.shortUrl) {
              setNormalShortUrl(normalResponse.data.shortUrl);
            }
          } catch (shortErr) {
            console.log('Could not shorten links:', shortErr);
          }
        }

        if (platformName === 'Shopee') {
          try {
            const facebookWrappedLink = `https://www.facebook.com/flx/warn/?u=${encodeURIComponent(affiliateLinkResult)}`;
            const facebookResponse = await urlShortenerService.createShortUrl({
              originalUrl: facebookWrappedLink,
              title: `${platformName} FB - ${new Date().toLocaleDateString('vi-VN')}`,
            });
            if (facebookResponse.success && facebookResponse.data?.shortUrl) {
              setFacebookShortUrl(facebookResponse.data.shortUrl);
            }
          } catch (shortErr) {
            console.log('Could not create FB link:', shortErr);
          }
        }

        const savePlatform = platformName === 'Shopee' ? 'shopee'
          : platformName === 'TikTok Shop' ? 'tiktok'
          : platformName === 'Tiki' ? 'tiki'
          : 'lazada';
        const savePayload: Record<string, unknown> = {
          platform: savePlatform,
          productUrl: productLink,
          affiliateUrl: affiliateLinkResult,
          shortUrl: shortenedUrl || '',
        };
        if (tiktokSaveData) {
          Object.assign(savePayload, tiktokSaveData);
        }
        api.post('/saved-products', savePayload).catch(() => {});
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      if (axiosErr.response?.status === 401) {
        router.push('/login?redirect=/merchants');
        return;
      }
      setError(axiosErr.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAndGo = async () => {
    if (displayLink) {
      await navigator.clipboard.writeText(displayLink);
      setCopied(true);
      setTimeout(() => {
        window.open(displayLink, '_blank');
        setCopied(false);
      }, 500);
    }
  };

  // SearchBarPill segments
  const segments: SearchBarSegment[] = [
    { key: 'store', label: 'CỬA HÀNG', placeholder: 'Tìm cửa hàng...', value: query, onChange: setQuery },
    { key: 'category', label: 'DANH MỤC', placeholder: 'Chọn danh mục...', value: category, onChange: setCategory },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* ── Search bar section — anchored/sticky top ── */}
      <section className="sticky top-0 z-30 border-b border-hairline bg-canvas py-4">
        <div className="mx-auto max-w-[1280px] px-4">
          <SearchBarPill
            segments={segments}
            onSearch={handleSearch}
            ariaLabel="Tìm kiếm cửa hàng trên Vun Vén"
            className="max-w-2xl"
          />
        </div>
      </section>

      {/* ── Category filter chips ── */}
      <section className="border-b border-hairline-soft bg-canvas py-3">
        <div className="mx-auto max-w-[1280px] overflow-x-auto px-4">
          <div className="flex gap-2 pb-1">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleCategoryFilter(cat.key)}
                className={cn(
                  'whitespace-nowrap rounded-full px-4 py-2 text-button-sm transition-colors',
                  activeCategory === cat.key
                    ? 'bg-ink text-on-primary'
                    : 'border border-hairline bg-canvas text-vv-textMuted hover:bg-surface-soft',
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Merchant grid ── */}
      <section className="mx-auto max-w-[1280px] px-4 py-8">
        <FadeInView>
          <h2 className="mb-6 text-display-md text-ink">
            {activeCategory === 'all' ? 'Tất cả cửa hàng' : CATEGORY_FILTERS.find((c) => c.key === activeCategory)?.label}
          </h2>

          {loadingMerchants ? (
            <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square rounded-md bg-surface-strong" />
                  <div className="mt-3 space-y-2">
                    <div className="h-4 w-3/4 rounded bg-surface-strong" />
                    <div className="h-3 w-1/2 rounded bg-surface-strong" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <MerchantGrid
              merchants={merchants}
              emptyMessage="Không tìm thấy cửa hàng nào. Thử tìm kiếm khác nhé!"
            />
          )}
        </FadeInView>
      </section>

      {/* ── Link generator section ── */}
      <section className="border-t border-hairline bg-surface-soft py-12">
        <div className="mx-auto max-w-[1280px] px-4">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-2 text-display-md text-ink">Tạo link nhận hạt gạo</h2>
            <p className="mb-6 text-body-md text-vv-textMuted">
              Dán link sản phẩm từ Shopee, Lazada, TikTok Shop để nhận hạt gạo thưởng.
            </p>

            {/* Greeting */}
            {isAuthenticated && user && (
              <p className="mb-4 text-body-sm text-vv-textMuted">
                Xin chào, <span className="font-medium text-ink">{user.fullName}</span>! 🎉
              </p>
            )}

            {/* Link Input */}
            <div className="flex gap-3 rounded-full border border-hairline bg-canvas px-4 py-2 shadow-card">
              <div className="flex flex-1 items-center gap-3">
                <ExternalLink className="h-5 w-5 flex-shrink-0 text-vv-textMuted" />
                <Input
                  type="url"
                  placeholder="Dán link sản phẩm Shopee, Lazada, Tiki..."
                  className="h-12 border-0 bg-transparent text-body-md shadow-none focus-visible:ring-0"
                  value={productLink}
                  onChange={(e) => {
                    setProductLink(e.target.value);
                    setAffiliateLink('');
                    setNormalShortUrl('');
                    setFacebookShortUrl('');
                    setError('');
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateLink()}
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      if (text) {
                        setProductLink(text);
                        setAffiliateLink('');
                        setNormalShortUrl('');
                        setFacebookShortUrl('');
                        setError('');
                      }
                    } catch { /* clipboard permission denied */ }
                  }}
                  className="flex-shrink-0 rounded-full p-2 text-vv-textMuted transition-colors hover:bg-surface-soft hover:text-vv-orange"
                  title="Dán từ clipboard"
                >
                  <ClipboardPaste className="h-5 w-5" />
                </button>
              </div>
              <Button
                size="md"
                className="h-12 rounded-full px-6"
                onClick={handleGenerateLink}
                disabled={!productLink || loading}
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Lấy hạt gạo thưởng
                  </>
                )}
              </Button>
            </div>

            {/* Supported Platforms */}
            <div className="mt-6 flex items-center justify-center gap-4">
              {[
                { src: 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ', alt: 'Shopee' },
                { src: 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ', alt: 'Lazada' },
                { src: 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ', alt: 'TikTok' },
                { src: 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ', alt: 'Tiki' },
              ].map((p) => (
                <div key={p.alt} className="group cursor-pointer">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-canvas shadow-flat transition-all duration-200 group-hover:shadow-card">
                    <img src={p.src} alt={p.alt} className="h-7 w-7 object-contain" />
                  </div>
                </div>
              ))}
              <div className="cursor-not-allowed opacity-40">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-canvas">
                  <img src="https://img.logo.dev/sendo.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="Sendo" className="h-7 w-7 object-contain grayscale" />
                </div>
              </div>
            </div>

            {/* Detected Platform */}
            {detectedPlatform && !affiliateLink && (
              <Card className="mt-6 border border-hairline bg-canvas shadow-card">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-vv-success" />
                    <span className="text-body-sm text-ink">
                      Đã nhận diện: <strong>{detectedPlatform.platform}</strong>
                    </span>
                    <Badge variant="neutral" className="ml-auto">
                      {detectedPlatform.icon} {detectedPlatform.platform}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Error */}
            {error && (
              <Card className="mt-6 border border-hairline bg-canvas shadow-card">
                <CardContent className="p-4 text-vv-error">
                  {error}
                </CardContent>
              </Card>
            )}

            {/* Generated Link */}
            {affiliateLink && (
              <Card className="mt-6 border border-hairline bg-canvas shadow-card">
                <CardContent className="p-4 md:p-6">
                  {/* TikTok Product Info */}
                  {isTikTokLink && tiktokProductInfo && (
                    <div className="mb-4 rounded-md border border-hairline-soft bg-surface-soft p-3">
                      <div className="flex gap-3">
                        {tiktokProductInfo.productImage && (
                          <img
                            src={tiktokProductInfo.productImage}
                            alt={tiktokProductInfo.productName}
                            className="h-16 w-16 flex-shrink-0 rounded-md object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="mb-1 line-clamp-2 text-body-sm font-medium text-ink">
                            {tiktokProductInfo.productName}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body-sm font-semibold text-vv-orange">
                              {parseInt(tiktokProductInfo.productPrice.minimum_amount).toLocaleString('vi-VN')}₫
                              {tiktokProductInfo.productPrice.maximum_amount !== tiktokProductInfo.productPrice.minimum_amount && (
                                <span> - {parseInt(tiktokProductInfo.productPrice.maximum_amount).toLocaleString('vi-VN')}₫</span>
                              )}
                            </span>
                            <Badge variant="success">
                              🎁 Hoàn ~{tiktokProductInfo.estimatedCashback.toLocaleString('vi-VN')}₫
                            </Badge>
                          </div>
                          <p className="mt-1 text-caption-sm text-vv-textMuted italic">
                            * Giá trị hạt gạo thưởng chỉ là ước tính
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Lazada Product Info */}
                  {isLazadaLink && (
                    <div className="mb-4 rounded-md border border-hairline-soft bg-surface-soft p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src="https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ"
                          alt="Lazada"
                          className="h-12 w-12 flex-shrink-0 rounded-md bg-canvas object-contain p-1"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-body-sm font-medium text-ink">Sản phẩm Lazada</p>
                          <p className="mt-0.5 text-caption-sm text-vv-textMuted">Hạt gạo thưởng sẽ được ghi nhận sau khi đơn hàng hoàn tất</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Header với toggle */}
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="flex items-center gap-2 text-body-sm font-semibold text-ink">
                      <CheckCircle className="h-5 w-5 text-vv-success" />
                      Link nhận hạt gạo {isTikTokLink ? 'TikTok Shop' : isLazadaLink ? 'Lazada' : ''} của bạn:
                    </h3>

                    {/* Facebook Mode Toggle - Chỉ cho Shopee */}
                    {!isTikTokLink && !isLazadaLink && facebookShortUrl && normalShortUrl && (
                      <button
                        onClick={() => setUseFacebookMode(!useFacebookMode)}
                        className="flex items-center gap-2 self-start sm:self-auto"
                      >
                        <span className="text-caption-sm text-vv-textMuted">Thường</span>
                        <div className={cn(
                          'relative h-6 w-12 rounded-full transition-colors duration-200',
                          useFacebookMode ? 'bg-blue-500' : 'bg-hairline',
                        )}>
                          <div className={cn(
                            'absolute top-0.5 h-5 w-5 rounded-full bg-canvas shadow-card transition-transform duration-200',
                            useFacebookMode ? 'translate-x-6' : 'translate-x-0.5',
                          )} />
                        </div>
                        <span className={cn('text-caption-sm font-medium', useFacebookMode ? 'text-blue-600' : 'text-vv-textMuted')}>
                          Facebook
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Link display */}
                  <a
                    href={displayLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mb-4 block rounded-md border border-hairline bg-surface-soft p-3 transition-colors hover:border-hairline hover:bg-surface-strong"
                  >
                    <p className="mb-1 text-caption-sm text-vv-textMuted">👆 Click để mở link:</p>
                    <p className="break-all font-mono text-body-sm text-ink leading-relaxed">
                      {displayLink}
                    </p>
                  </a>

                  {/* Action buttons */}
                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" onClick={handleCopyAndGo}>
                      {copied ? (
                        <><Check className="mr-1 h-4 w-4" /><span>Đã copy!</span></>
                      ) : (
                        <><Copy className="mr-1 h-4 w-4" /><span>Copy</span></>
                      )}
                    </Button>
                    <Button variant="secondary" size="sm" asChild>
                      <a href={displayLink} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-1 h-4 w-4" />
                        <span>Mở link</span>
                      </a>
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setShowQr(true)}>
                      <QrCode className="mr-1 h-4 w-4" />
                      <span>QR</span>
                    </Button>
                  </div>

                  {/* Lưu vào bộ sưu tập */}
                  <Link
                    href="/saved"
                    className="mt-3 flex items-center justify-center gap-1.5 py-2 text-caption-sm text-vv-textMuted transition-colors hover:text-vv-orange"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Lưu vào bộ sưu tập
                  </Link>

                  {/* Price History - Chỉ cho Shopee */}
                  {productLink && !isTikTokLink && !isLazadaLink && (
                    <PriceHistoryInline productUrl={productLink} />
                  )}
                </CardContent>
              </Card>
            )}

            {/* QR Modal */}
            {showQr && affiliateLink && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-scrim"
                onClick={() => setShowQr(false)}
              >
                <div
                  className="mx-4 w-full max-w-sm rounded-md bg-canvas p-6 shadow-card"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-title-md text-ink">Quét QR để mua sắm</h3>
                    <button onClick={() => setShowQr(false)} className="text-vv-textMuted hover:text-ink">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex justify-center">
                    <img
                      src={`https://qrcode.tec-it.com/API/QRCode?data=${encodeURIComponent(displayLink)}&size=medium&quietzone=2&errorcorrection=H`}
                      alt="QR Code"
                      className="h-48 w-48"
                    />
                  </div>
                  <p className="mt-4 text-center text-body-sm text-vv-textMuted">
                    Quét mã QR bằng điện thoại để mở link
                  </p>
                </div>
              </div>
            )}

            {/* Important Notes */}
            <Card className="mt-6 border border-hairline bg-canvas shadow-card">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-vv-warning" />
                  <div>
                    <h3 className="mb-2 text-title-md text-ink">LƯU Ý QUAN TRỌNG:</h3>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2">
                        <Trash2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-vv-textMuted" />
                        <span className="text-body-sm text-ink">
                          <strong>Xóa sản phẩm tương tự</strong> đã có trong giỏ hàng trước khi bấm link.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <MousePointer2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-vv-textMuted" />
                        <span className="text-body-sm text-ink">
                          <strong>Không bấm link khác</strong> (live, video, quảng cáo) khi đang mua hàng.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-vv-textMuted" />
                        <span className="text-body-sm text-ink">
                          Hoàn tất mua hàng trong <strong className="underline">cùng một phiên</strong> trình duyệt.
                        </span>
                      </li>
                    </ul>

                    {/* Platform time notes */}
                    <div className="mt-4 flex flex-wrap gap-3 border-t border-hairline-soft pt-4">
                      <div className="flex items-center gap-2 rounded-md border border-hairline bg-canvas px-3 py-2">
                        <Zap className="h-5 w-5 text-vv-orange" />
                        <div>
                          <p className="text-caption-sm text-vv-textMuted">SHOPEE, TIKTOK, FOOD,...</p>
                          <p className="text-caption font-medium text-vv-orange">Ghi nhận: Trong 24h</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 rounded-md border border-hairline bg-canvas px-3 py-2">
                        <Clock className="h-5 w-5 text-vv-textMuted" />
                        <div>
                          <p className="text-caption-sm text-vv-textMuted">LAZADA, TIKI</p>
                          <p className="text-caption font-medium text-ink">Ghi nhận: Tối đa 48h</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
