'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { transactionService, shopeeService, tiktokShopService, lazadaService, urlShortenerService, rankService, UserRankInfo, coinsService, CoinBalance } from '@/lib/api';
import api from '@/lib/api';
import { Transaction } from '@/types';
import { formatCurrency, formatXu, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import Counter from '@/components/animata/text/counter';
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer } from '@/components/animata/effects/stagger';
import { RankBadge } from '@/components/rank';
import DailyCheckinMini from '@/components/DailyCheckinMini';
import SavedProductsWidget from '@/components/SavedProductsWidget';
import { 
  ArrowUpRight, 
  ArrowDownRight,
  Gift,
  ShoppingBag,
  History,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  X,
  ToggleLeft,
  ToggleRight,
  Zap,
  ClipboardPaste,
  ClipboardList,
  Target,
} from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamic imports for heavy components
const PriceHistoryInline = dynamic(() => import('@/components/PriceHistoryInline'), {
  ssr: false,
  loading: () => null,
});

const SocialChatWidget = dynamic(() => import('@/components/SocialChatWidget'), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse bg-gray-100 rounded-lg" />,
});

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEarned: 0,
    pendingAmount: 0,
    withdrawnAmount: 0,
  });
  const [productLink, setProductLink] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [normalShortUrl, setNormalShortUrl] = useState(''); // Link rút gọn thường
  const [facebookShortUrl, setFacebookShortUrl] = useState(''); // Link rút gọn Facebook
  const [useFacebookMode, setUseFacebookMode] = useState(false); // Toggle hiển thị
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [showLinkOptions, setShowLinkOptions] = useState(false);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [isTikTokLink, setIsTikTokLink] = useState(false); // Track if current link is TikTok
  const [isLazadaLink, setIsLazadaLink] = useState(false); // Track if current link is Lazada
  const [tiktokProductInfo, setTiktokProductInfo] = useState<{
    productName: string;
    productImage: string;
    productPrice: { minimum_amount: string; maximum_amount: string; currency: string };
    commission: { amount: string; currency: string; rate: number };
    estimatedCashback: number;
  } | null>(null);

  // Link hiển thị dựa trên mode
  const displayLink = useFacebookMode 
    ? (facebookShortUrl || generatedLink)
    : (normalShortUrl || generatedLink);
  const userInitial = (user?.fullName || user?.email || 'U').trim().charAt(0).toUpperCase();
  const avatarSrc = user?.avatar || (user?.email
    ? `https://www.gravatar.com/avatar/${encodeURIComponent(user.email.toLowerCase().trim())}?s=96&d=identicon`
    : '');
  const availableRice = coinBalance?.coinBalance || 0;
  const goalJars = [
    {
      name: 'Bữa cơm gia đình',
      target: 120000,
      current: Math.min(availableRice, 72000),
      tone: 'from-orange-100 to-amber-50',
    },
    {
      name: 'Tiết kiệm tháng này',
      target: 200000,
      current: Math.min(Math.floor(availableRice * 0.45), 98000),
      tone: 'from-emerald-100 to-teal-50',
    },
    {
      name: 'Món quà nhỏ',
      target: 80000,
      current: Math.min(Math.floor(availableRice * 0.28), 36000),
      tone: 'from-rose-100 to-pink-50',
    },
  ];

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      
      try {
        // Fetch transactions
        const res = await transactionService.getMyTransactions({ limit: 5 });
        const txData = res?.data?.data || res?.data || [];
        setTransactions(Array.isArray(txData) ? txData : []);
        
        // Calculate stats from transactions
        const allTxRes = await transactionService.getMyTransactions({ limit: 100 });
        const allTx = allTxRes?.data?.data || allTxRes?.data || [];
        const allTxArray = Array.isArray(allTx) ? allTx : [];
        
        const totalEarned = allTxArray
          .filter((t: Transaction) => t.status === 'confirmed')
          .reduce((sum: number, t: Transaction) => sum + t.cashbackAmount, 0);
        
        const pendingAmount = allTxArray
          .filter((t: Transaction) => t.status === 'pending')
          .reduce((sum: number, t: Transaction) => sum + t.cashbackAmount, 0);
          
        setStats({
          totalEarned,
          pendingAmount,
          withdrawnAmount: 0,
        });

        // Fetch rank info
        try {
          const rankRes = await rankService.getMyRank();
          if (rankRes.success) {
            setRankInfo(rankRes.data);
          }
        } catch (rankErr) {
          console.log('Could not fetch rank info:', rankErr);
        }

        // Fetch coin balance
        try {
          const coinData = await coinsService.getBalance();
          setCoinBalance(coinData);
        } catch (coinErr) {
          console.log('Could not fetch coin balance:', coinErr);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated]);

  // Refresh key for widget
  const [savedRefreshKey, setSavedRefreshKey] = useState(0);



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

    // Check if it's a supported link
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
        // Shopee link - Backend now creates ShareDeal record + returns shortened URL
        const response = await shopeeService.generateAffiliateLink(productLink, 'vn');
        if (response.success && response.shortLink) {
          affiliateLink = response.shortLink;
          // shortLink is now vunven.vn/s/xxx (already shortened with Share Deal tracking)
          shortenedUrl = response.shortLink;
          platformName = 'Shopee';
        } else {
          setLinkError(response.message || 'Không thể tạo link Shopee. Vui lòng thử lại.');
          return;
        }
      } else if (isTikTok) {
        // TikTok Shop link - use aff_short_url
        const response = await tiktokShopService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLink = response.data.shortUrl; // Use short URL directly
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
          
          // Store for saving product with real name/image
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
        // Lazada link
        const response = await lazadaService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLink = response.data.shortUrl;
          platformName = 'Lazada';
          setIsLazadaLink(true);
          // Lazada không có API lấy thông tin SP → gen tên tạm + logo Lazada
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
        
        // Shopee: đã có shortenedUrl từ backend (Share Deal tracking tích hợp)
        // TikTok/Lazada: cần tạo link rút gọn riêng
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
          } catch (shortErr) {
            console.log('Could not shorten links:', shortErr);
          }
        }
        
        // Chỉ tạo Facebook wrapper cho Shopee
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
          } catch (shortErr) {
            console.log('Could not create FB link:', shortErr);
          }
        }

        // Auto-save sản phẩm trực tiếp (không dùng useEffect để tránh stale closure)
        const savePlatform = isShopee ? 'shopee' : isTikTok ? 'tiktok' : 'lazada';
        const savePayload: Record<string, unknown> = {
          platform: savePlatform,
          productUrl: productLink,
          affiliateUrl: affiliateLink,
          shortUrl: shortenedUrl || '',
        };
        if (tiktokSaveData) {
          Object.assign(savePayload, tiktokSaveData);
        }
        api.post('/saved-products', savePayload).then(() => {
          setTimeout(() => setSavedRefreshKey((k) => k + 1), 1500);
        }).catch(() => {});
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/login');
        return;
      }
      setLinkError(err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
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
    <div className="container max-w-7xl py-5 md:py-8 px-4 md:px-6">
      <FadeIn direction="down" delay={0}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Trang chủ / Hũ gạo</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Gom hạt gạo cho mục tiêu của bạn</h1>
          </div>
          <Button asChild variant="ghost" className="hidden rounded-xl sm:inline-flex">
            <Link href="/merchants">
              <ShoppingBag className="mr-2 h-4 w-4" />
              Nhận hạt gạo
            </Link>
          </Button>
        </div>
      </FadeIn>

      {/* Summary + Link Generator */}
      <FadeIn direction="up" delay={0.08}>
        <section className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)] md:p-6">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50 text-sm font-semibold text-gray-700">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={user?.fullName || user?.email || 'User'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{userInitial}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight md:text-2xl">
                    Xin chào, {user?.fullName || 'User'}!
                  </h2>
                  {rankInfo && (
                    <Link href="/rank" className="shrink-0">
                      <RankBadge rank={rankInfo.currentRank} size="sm" />
                    </Link>
                  )}
                </div>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground md:text-base">
                  Dán link mua sắm, theo dõi hạt gạo chờ về và chọn hũ mục tiêu để vun vén từng việc nhỏ trong nhà.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild size="sm" className="rounded-xl bg-orange-500 hover:bg-orange-600">
                    <Link href="/transactions">Lịch sử nhận gạo</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="rounded-xl">
                    <Link href="/rank">Xem hạng thành viên</Link>
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3 md:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-950">Dán link để nhận hạt gạo</p>
                  <p className="text-xs text-muted-foreground">Hỗ trợ Shopee, TikTok Shop và Lazada</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 md:flex-row">
                <div className="relative flex-1">
                  <Input
                    type="url"
                    placeholder="Dán link sản phẩm vào đây..."
                    className="h-12 rounded-xl border-orange-100 bg-white pr-12 text-base text-gray-900 placeholder:text-gray-400"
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
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-gray-400 transition-all hover:bg-orange-50 hover:text-orange-500 active:bg-orange-100"
                    title="Dán từ clipboard"
                  >
                    <ClipboardPaste className="h-4.5 w-4.5" />
                  </button>
                </div>
                <Button
                  size="lg"
                  className="h-12 rounded-xl bg-orange-500 px-6 font-bold hover:bg-orange-600"
                  onClick={handleGetCashback}
                  disabled={!productLink || generating}
                >
                  {generating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="mr-2 h-4 w-4" />
                  )}
                  {generating ? 'Đang tạo...' : 'Lấy link'}
                </Button>
              </div>
            </div>
          </div>
          
          {/* Error */}
          {linkError && (
            <motion.div 
              className="mx-4 mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700 md:mx-6"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {linkError}
            </motion.div>
          )}
          
          {/* Generated link */}
          {generatedLink && (
            <motion.div
              className="mx-4 mb-4 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 md:mx-6 md:p-4"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-sm font-semibold text-emerald-800">
                    Link nhận hạt gạo {isTikTokLink ? 'TikTok Shop' : isLazadaLink ? 'Lazada' : ''} đã sẵn sàng
                  </p>
                  <a
                    href={displayLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-emerald-100 bg-white px-3 py-2 font-mono text-sm text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50/60"
                  >
                    <span className="break-all">{displayLink}</span>
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCopyLink}
                    className="h-10 rounded-xl bg-white"
                  >
                    {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                    {copied ? 'Đã copy' : 'Copy link'}
                  </Button>
                  <Button
                    size="sm"
                    className="h-10 rounded-xl bg-green-600 hover:bg-green-700"
                    asChild
                  >
                    <a href={displayLink} target="_blank" rel="noopener noreferrer">
                      Mua ngay
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowLinkOptions(!showLinkOptions)}
                    className="h-10 rounded-xl px-3 text-gray-600 hover:bg-white"
                  >
                    Thêm
                  </Button>
                </div>
              </div>

              {showLinkOptions && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-white p-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowQr(true)}
                    className="h-9 rounded-lg"
                  >
                    <QrCode className="mr-2 h-4 w-4" />
                    QR
                  </Button>
                  {!isTikTokLink && !isLazadaLink && facebookShortUrl && normalShortUrl && (
                    <Button
                      size="sm"
                      variant={useFacebookMode ? 'default' : 'outline'}
                      onClick={() => setUseFacebookMode(!useFacebookMode)}
                      className="h-9 rounded-lg"
                    >
                      {useFacebookMode ? 'Đang dùng link Facebook' : 'Đổi sang Facebook'}
                    </Button>
                  )}
                </div>
              )}

              {isTikTokLink && tiktokProductInfo && (
                <div className="mt-3 rounded-xl border border-pink-100 bg-white p-3">
                  <div className="flex gap-3">
                    {tiktokProductInfo.productImage && (
                      <img
                        src={tiktokProductInfo.productImage}
                        alt={tiktokProductInfo.productName}
                        className="h-14 w-14 flex-shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-gray-800">
                        {tiktokProductInfo.productName}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-pink-600">
                        {parseInt(tiktokProductInfo.productPrice.minimum_amount).toLocaleString('vi-VN')}₫
                        {tiktokProductInfo.productPrice.maximum_amount !== tiktokProductInfo.productPrice.minimum_amount && (
                          <span> - {parseInt(tiktokProductInfo.productPrice.maximum_amount).toLocaleString('vi-VN')}₫</span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {isLazadaLink && (
                <div className="mt-3 rounded-xl border border-orange-100 bg-white p-3 text-sm text-gray-600">
                  Hạt gạo Lazada sẽ được ghi nhận sau khi đơn hàng hoàn tất.
                </div>
              )}
            </motion.div>
          )}
          
          {/* QR Modal */}
          {showQr && generatedLink && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowQr(false)}>
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-lg">Quét QR để mua sắm</h3>
                  <button onClick={() => setShowQr(false)} className="text-gray-500 hover:text-gray-700">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="flex justify-center">
                  <img 
                    src={`https://qrcode.tec-it.com/API/QRCode?data=${encodeURIComponent(displayLink)}&size=medium&quietzone=2&errorcorrection=H`}
                    alt="QR Code"
                    className="w-48 h-48"
                  />
                </div>
                <p className="text-center text-sm text-gray-600 mt-4">
                  Quét mã QR bằng điện thoại để mở link
                </p>
              </div>
            </div>
          )}
          
          {/* Price History - Chỉ hiển thị cho Shopee */}
          {generatedLink && productLink && !isTikTokLink && !isLazadaLink && (
            <div className="mx-4 mb-4 md:mx-6">
              <button
                type="button"
                onClick={() => setShowPriceHistory(!showPriceHistory)}
                className="flex w-full items-center justify-between rounded-xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-left transition hover:bg-amber-50"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900">Lịch sử giá sản phẩm</p>
                  <p className="text-xs text-muted-foreground">Mở khi bạn muốn kiểm tra giá trước khi mua.</p>
                </div>
                <span className="text-sm font-medium text-orange-600">
                  {showPriceHistory ? 'Ẩn' : 'Xem'}
                </span>
              </button>
              {showPriceHistory && (
                <div className="mt-3">
                  <PriceHistoryInline productUrl={productLink} />
                </div>
              )}
            </div>
          )}
        </section>
      </FadeIn>

      {/* 2-Column Layout: Stats & Content (left) + Social Chat (right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column - Stats, Actions, Flash Deal, Transactions */}
        <div className="lg:col-span-8 space-y-4">
          {/* Stats Grid */}
          <StaggerContainer className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
            {/* Balance Card - Full width on mobile */}
            <FadeIn direction="up" delay={0.1}>
              <Card className="relative overflow-hidden rounded-2xl border-orange-100 bg-orange-50/50 shadow-sm">
                <CardHeader className="relative z-10 px-4 pb-2 pt-4 md:px-5">
                  <CardDescription className="text-xs font-medium text-orange-700">Có thể gom vào hũ</CardDescription>
                  <CardTitle className="text-3xl font-bold text-gray-950">
                    <Counter
                      targetValue={coinBalance?.coinBalance || 0}
                      format="coin"
                      className="text-3xl font-bold"
                    />
                  </CardTitle>
                </CardHeader>
                <CardContent className="relative z-10 px-4 pb-4 md:px-5">
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button size="sm" className="h-9 rounded-xl bg-orange-500 hover:bg-orange-600" asChild>
                      <Link href="/rewards">
                        <Target className="mr-1.5 h-4 w-4" />
                        Xem hũ mục tiêu
                      </Link>
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Pending Card */}
            <FadeIn direction="up" delay={0.2}>
              <Card className="rounded-2xl border-gray-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md">
                <CardHeader className="px-4 pb-1 pt-4 md:px-5">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Clock className="h-3.5 w-3.5 text-amber-500" />
                    <span className="truncate">Đang chờ về hũ</span>
                  </CardDescription>
                  <CardTitle className="text-2xl">
                    <Counter 
                      targetValue={coinBalance?.pendingCoins || 0} 
                      format="coin"
                      className="text-2xl"
                    />
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 md:px-5">
                  <p className="text-xs text-muted-foreground">
                    Xác nhận trong 7-30 ngày
                  </p>
                </CardContent>
              </Card>
            </FadeIn>

            {/* Total Earned Card */}
            <FadeIn direction="up" delay={0.3}>
              <Card className="rounded-2xl border-gray-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md">
                <CardHeader className="px-4 pb-1 pt-4 md:px-5">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                    <span className="truncate">Tổng hạt gạo đã tích lũy</span>
                  </CardDescription>
                  <CardTitle className="text-2xl">
                    <Counter 
                      targetValue={coinBalance?.totalEarned || 0} 
                      format="coin"
                      className="text-2xl"
                    />
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 md:px-5">
                  <p className="text-xs text-muted-foreground">
                    Từ khi bắt đầu sử dụng
                  </p>
                </CardContent>
              </Card>
            </FadeIn>
          </StaggerContainer>

          {/* Goal Jars Preview */}
          <FadeIn direction="up" delay={0.34}>
            <Card className="overflow-hidden rounded-2xl border-orange-100 bg-[#fffaf3] shadow-sm">
              <CardHeader className="px-4 pb-3 md:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                      <Target className="h-5 w-5 text-orange-600" />
                      Hũ mục tiêu của bạn
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Bản xem trước: hũ chưa trừ số dư thật, giúp bạn hình dung cách gom hạt gạo.
                    </CardDescription>
                  </div>
                  <Button asChild size="sm" variant="outline" className="hidden rounded-xl bg-white sm:inline-flex">
                    <Link href="/rewards">Mở hũ</Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 px-4 pb-4 md:grid-cols-3 md:px-5">
                {goalJars.map((jar) => {
                  const progress = Math.min(100, Math.round((jar.current / jar.target) * 100));
                  return (
                    <div key={jar.name} className={`rounded-2xl bg-gradient-to-br ${jar.tone} p-4`}>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <p className="font-semibold text-gray-950">{jar.name}</p>
                        <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold text-orange-700">
                          {progress}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/70">
                        <div className="h-full rounded-full bg-orange-500" style={{ width: `${progress}%` }} />
                      </div>
                      <p className="mt-3 text-xs text-gray-600">
                        {formatXu(jar.current)} / {formatXu(jar.target)}
                      </p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </FadeIn>

          {/* Quick Actions */}
          <StaggerContainer className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm sm:grid-cols-4" staggerDelay={0.06}>
            <motion.div whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }}>
              <Link href="/transactions">
                <Card className="h-full cursor-pointer rounded-xl border-0 bg-transparent transition-colors duration-200 hover:bg-gray-50 touch-feedback">
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="rounded-lg bg-blue-50 p-2">
                      <History className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Lịch sử nhận gạo</p>
                      <p className="hidden text-xs text-muted-foreground md:block">Theo dõi đơn hàng</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            <motion.div whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }}>
              <Link href="/nhap-don">
                <Card className="h-full cursor-pointer rounded-xl border-0 bg-transparent transition-colors duration-200 hover:bg-gray-50 touch-feedback">
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="rounded-lg bg-amber-50 p-2">
                      <ClipboardList className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Báo đơn thiếu</p>
                      <p className="hidden text-xs text-muted-foreground md:block">Nhờ kiểm tra gạo</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            <motion.div whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }}>
              <Link href="/referral">
                <Card className="relative h-full cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent transition-colors duration-200 hover:bg-gray-50 touch-feedback">
                  <div className="absolute right-1 top-1 rounded-full bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-orange-600">
                    HOT
                  </div>
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="rounded-lg bg-orange-50 p-2">
                      <Gift className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Mời bạn nhận gạo</p>
                      <p className="hidden text-xs text-muted-foreground md:block">Cùng vun vén</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            <motion.div whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300 }}>
              <Link href="/dashboard/missions">
                <Card className="h-full cursor-pointer rounded-xl border-0 bg-transparent transition-colors duration-200 hover:bg-gray-50 touch-feedback">
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="rounded-lg bg-red-50 p-2">
                      <Target className="h-4 w-4 text-red-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Kiếm thêm gạo</p>
                      <p className="hidden text-xs text-muted-foreground md:block">Nhiệm vụ nhỏ</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

          </StaggerContainer>

          {/* Daily Check-in Mini - Mobile only */}
          <FadeIn direction="up" delay={0.32}>
            <DailyCheckinMini />
          </FadeIn>

          {/* Deal 1K Banner */}
          <FadeIn direction="up" delay={0.35}>
            <motion.div whileHover={{ y: -1 }} transition={{ type: "spring", stiffness: 300 }}>
              <Link href="/deals/1k">
                <Card className="relative cursor-pointer overflow-hidden rounded-2xl border-orange-100 bg-gradient-to-r from-orange-50 via-white to-yellow-50 shadow-sm transition-all duration-300 hover:border-orange-200 hover:shadow-md">
                  <CardContent className="relative z-10 flex items-center gap-4 p-4">
                    <div className="rounded-2xl bg-orange-500 p-3">
                      <Zap className="h-6 w-6 text-white" fill="white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-base font-bold text-gray-950">Flash Deal 1K</p>
                        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-600">
                          HOT
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">Săn deal đồng giá 1K, 9K, 29K từ Shopee mỗi ngày</p>
                    </div>
                    <motion.div
                      className="hidden items-center gap-1 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white md:flex"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Săn ngay
                      <ArrowUpRight className="h-4 w-4" />
                    </motion.div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          </FadeIn>

          {/* Recent Transactions */}
          <FadeIn direction="up" delay={0.4}>
            <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader className="px-4 md:px-6 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base md:text-lg">Giao dịch gần đây</CardTitle>
              <Button variant="ghost" size="sm" className="text-primary text-xs h-8 px-2" asChild>
                <Link href="/transactions">Xem tất cả</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <Loader2 className="h-6 w-6 text-muted-foreground" />
                </motion.div>
              </div>
            ) : transactions.length === 0 ? (
              <motion.div 
                className="text-center py-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                </motion.div>
                <p className="text-muted-foreground">Chưa có giao dịch nào</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/merchants">Dùng công cụ nhận hạt gạo</Link>
                </Button>
              </motion.div>
            ) : (
              <div className="divide-y divide-gray-100">
                {transactions.map((tx, index) => (
                  <motion.div 
                    key={tx.transactionId} 
                    className="flex items-center justify-between py-3 px-1"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08 }}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {(() => {
                          const logoUrl = tx.merchant?.logoUrl || (() => {
                            const name = (tx.merchant?.merchantName || tx.itemName || '').toLowerCase();
                            if (name.includes('shopee')) return 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ';
                            if (name.includes('tiktok')) return 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ';
                            if (name.includes('lazada')) return 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ';
                            return null;
                          })();
                          return logoUrl ? (
                            <img 
                              src={logoUrl} 
                              alt={tx.merchant?.merchantName || 'Merchant'}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null;
                        })()}
                        <ShoppingBag className={`h-4 w-4 md:h-5 md:w-5 text-orange-400 ${
                          (tx.merchant?.logoUrl || (tx.merchant?.merchantName || tx.itemName || '').toLowerCase().match(/shopee|tiktok|lazada/)) ? 'hidden' : ''
                        }`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm md:text-base truncate">{tx.itemName || tx.merchant?.merchantName || tx.merchant?.name || 'Cửa hàng'}</p>
                        <div className="flex items-center gap-1.5 text-[11px] md:text-xs text-muted-foreground">
                          <span>{formatDate(tx.createdAt)}</span>
                          {tx.orderId && (
                            <span className="font-mono text-[10px] text-gray-400">#{tx.orderId.split('_')[0]}</span>
                          )}
                        </div>
                        {tx.status === 'pending' && tx.estimatedApproveDate && (
                          <p className="text-[10px] text-orange-500 mt-0.5">
                            ⏳ Dự kiến duyệt: {new Date(tx.estimatedApproveDate).toLocaleDateString('vi-VN')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <p className="font-bold text-sm md:text-base text-green-600">
                        +{formatXu(tx.cashbackAmount)}
                      </p>
                      {getStatusBadge(tx.status)}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
            </Card>
          </FadeIn>
        </div>

        {/* Right Column - Social Chat Widget - Hidden on mobile */}
        <div className="hidden lg:block lg:col-span-4">
          <FadeIn direction="up" delay={0.15}>
            <SocialChatWidget className="sticky top-4 h-[600px]" />
          </FadeIn>
        </div>
      </div>

      {/* Saved Products — full width below grid */}
      <FadeIn direction="up" delay={0.12}>
        <div className="mb-5 md:mb-8">
          <SavedProductsWidget refreshKey={savedRefreshKey} />
        </div>
      </FadeIn>
    </div>
  );
}
