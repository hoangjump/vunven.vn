'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { merchantService, couponService, shopeeService, tiktokShopService, lazadaService, urlShortenerService, accessTradeCampaignService } from '@/lib/api';
import api from '@/lib/api';
import { Merchant, Coupon } from '@/types';
import { useAuthStore } from '@/lib/store';
import { CouponCard } from '@/components/coupon/CouponCard';
import { TedSectionLoader } from '@/components/ui/ted-loader';
import {
  ArrowRight,
  Check,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FolderOpen,
  Gift,
  Loader2,
  QrCode,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';

const PriceHistoryInline = dynamic(() => import('@/components/PriceHistoryInline'), {
  ssr: false,
  loading: () => null,
});

const MERCHANT_LOGOS: Record<string, string> = {
  shopee: 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  lazada: 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  tiki: 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  zalora: 'https://img.logo.dev/zalora.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  cellphones: 'https://img.logo.dev/cellphones.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  agoda: 'https://img.logo.dev/agoda.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  booking: 'https://img.logo.dev/booking.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  grab: 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  fpt: 'https://img.logo.dev/fptshop.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  sendo: 'https://img.logo.dev/sendo.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  dienmayxanh: 'https://img.logo.dev/dienmayxanh.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  thegioididong: 'https://img.logo.dev/thegioididong.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  uniqlo: 'https://img.logo.dev/uniqlo.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  guardian: 'https://img.logo.dev/guardian.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  watsons: 'https://img.logo.dev/watsons.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  momo: 'https://img.logo.dev/momo.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  zalopay: 'https://img.logo.dev/zalopay.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  traveloka: 'https://img.logo.dev/traveloka.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
};

const isValidImageUrl = (url: string | undefined | null): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !url.includes('placeholder');
  } catch {
    return false;
  }
};

const getMerchantLogoUrl = (merchant: Merchant) => {
  const name = (merchant.merchantName || merchant.name || '').toLowerCase();

  for (const [key, url] of Object.entries(MERCHANT_LOGOS)) {
    if (name.includes(key)) return url;
  }

  if (isValidImageUrl(merchant.logoUrl)) return merchant.logoUrl;

  const websiteUrl = merchant.websiteUrl || '';
  if (websiteUrl) {
    try {
      const domain = new URL(websiteUrl).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ`;
    } catch {}
  }

  return null;
};

const coffeeImages = {
  highlands: [
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/highland-khuyen-mai.png?w=600&ssl=1',
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/highlands-khuyen-mai.png?w=600&ssl=1',
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/ma-giam-gia-highland.png?w=600&ssl=1',
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/Ma-giam-gia-Highlands-Coffee-Mua-1-Tang-1-Link-1.png?w=600&ssl=1',
    'https://i0.wp.com/highlandsvoucher.com/wp-content/uploads/2026/02/Ma-giam-gia-Highlands-Coffee-Mua-1-Tang-1-Link-2.png?w=600&ssl=1',
  ],
  thecoffeehouse: [
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/09/coffee-house-voucher.jpg',
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/10/the-coffee-house-voucher-combo-89k.jpg',
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/10/the-coffee-house-voucher-giam-30k.png',
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/10/the-coffee-house-voucher-mua-2-tang-1.png',
    'https://thecoffeehousevoucher.vn/wp-content/uploads/2025/10/the-coffee-house-voucher.jpg',
  ],
};

const faqItems = [
  {
    q: 'Vun Vén là gì?',
    a: 'Vun Vén là trợ lý mua sắm giúp bạn tích hạt gạo thưởng khi đi qua link của nền tảng tại Shopee, Lazada, TikTok Shop và các đối tác khác.',
  },
  {
    q: 'Hạt gạo được ghi nhận thế nào?',
    a: 'Bạn dán link sản phẩm, mở link Vun Vén tạo ra rồi mua như bình thường. Khi đối tác xác nhận đơn hợp lệ, hạt gạo sẽ được cộng vào tài khoản.',
  },
  {
    q: 'Dùng Vun Vén có mất phí không?',
    a: 'Không. Bạn không trả thêm phí khi tạo link hay mua sắm qua Vun Vén.',
  },
  {
    q: 'Hạt gạo đổi được gì?',
    a: 'Khi đủ điều kiện, bạn có thể đổi hạt gạo thành phần thưởng theo chính sách đang hiển thị trong tài khoản.',
  },
];

const terracePhoto = '/hero/terraced-fields-sapa.jpg';

const heroFloatingLogos = [
  { key: 'shopee', label: 'Shopee', src: MERCHANT_LOGOS.shopee, className: 'left-[8%] top-[10%] md:left-[10%] md:top-[12%]' },
  { key: 'lazada', label: 'Lazada', src: MERCHANT_LOGOS.lazada, className: 'right-[10%] top-[14%] md:right-[12%] md:top-[18%]' },
  { key: 'tiktok', label: 'TikTok Shop', src: 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ', className: 'left-[12%] bottom-[20%] md:left-[18%] md:bottom-[18%]' },
];

const heroMerchantCards = [
  {
    key: 'shopee-card',
    name: 'Shopee',
    subtitle: 'Gia dụng hằng ngày',
    rate: 'Tích đến 8%',
    accent: 'Đơn hợp lệ',
    src: MERCHANT_LOGOS.shopee,
    className: 'left-8 top-10 w-[190px] xl:left-10 xl:top-12 xl:w-[205px]',
  },
  {
    key: 'lazada-card',
    name: 'Lazada',
    subtitle: 'Deal nhanh mỗi tối',
    rate: 'Tích đến 6%',
    accent: 'Flash deal',
    src: MERCHANT_LOGOS.lazada,
    className: 'right-10 top-28 w-[180px] xl:right-12 xl:top-32 xl:w-[195px]',
  },
  {
    key: 'tiktok-card',
    name: 'TikTok Shop',
    subtitle: 'Clip ngắn, mua gọn',
    rate: 'Tích đến 5%',
    accent: 'Hot trend',
    src: 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
    className: 'left-16 bottom-14 w-[185px] xl:left-20 xl:bottom-16 xl:w-[200px]',
  },
];

export default function HomePageClient() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [featuredMerchants, setFeaturedMerchants] = useState<Merchant[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [couponsLoading, setCouponsLoading] = useState(true);
  const [productLink, setProductLink] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [normalShortUrl, setNormalShortUrl] = useState('');
  const [facebookShortUrl, setFacebookShortUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [useFacebookMode, setUseFacebookMode] = useState(false);
  const [isTikTokLink, setIsTikTokLink] = useState(false);
  const [isLazadaLink, setIsLazadaLink] = useState(false);
  const [tiktokProductInfo, setTiktokProductInfo] = useState<{
    productName: string;
    productImage: string;
    productPrice: { minimum_amount: string; maximum_amount: string; currency: string };
    commission: { amount: string; currency: string; rate: number };
    estimatedCashback: number;
  } | null>(null);

  useEffect(() => {
    async function fetchMerchants() {
      try {
        const response = await merchantService.getMerchants({ limit: 8 });
        const merchants = response.data?.data || response.data || [];
        setFeaturedMerchants(Array.isArray(merchants) ? merchants : []);
      } catch (error) {
        console.error('Failed to fetch merchants:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchMerchants();
  }, []);

  useEffect(() => {
    async function fetchCoupons() {
      try {
        const response = await couponService.getCoupons({
          limit: 8,
          short_time_left: true,
        });
        setCoupons(response.data || []);
      } catch (error) {
        console.error('Failed to fetch coupons:', error);
      } finally {
        setCouponsLoading(false);
      }
    }
    fetchCoupons();
  }, []);

  const getMerchantName = (merchant: Merchant) => merchant.name || merchant.merchantName;
  const getMerchantSlug = (merchant: Merchant) => merchant.slug || String(merchant.id || merchant.merchantId);
  const getGrainRate = (merchant: Merchant) => merchant.cashbackRate || merchant.commissionRate;

  const resetLinkState = () => {
    setGeneratedLink('');
    setNormalShortUrl('');
    setFacebookShortUrl('');
    setLinkError('');
  };

  const handleCoffeeBannerClick = async (brand: 'highlands' | 'thecoffeehouse') => {
    if (!isAuthenticated) {
      router.push('/login?redirect=/');
      return;
    }

    try {
      const response = await accessTradeCampaignService.generateCampaignLink(brand);
      if (response.success && response.shortLink) {
        window.location.href = response.shortLink;
        return;
      }

      window.alert(response.message || 'Chưa thể tạo link nhận hạt gạo lúc này. Vui lòng thử lại.');
    } catch (error: any) {
      window.alert(
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        'Chưa thể tạo link nhận hạt gạo lúc này. Vui lòng thử lại.'
      );
    }
  };

  const handleGetCashback = async () => {
    if (!productLink) return;

    const lowerLink = productLink.toLowerCase();
    const isShopee = lowerLink.includes('shopee') || lowerLink.includes('shp.ee');
    const isTikTok = lowerLink.includes('tiktok') || lowerLink.includes('vt.tiktok');
    const isLazada = lowerLink.includes('lazada.vn') || lowerLink.includes('s.lazada.vn');

    if (!isShopee && !isTikTok && !isLazada) {
      setLinkError('Hiện tại Vun Vén hỗ trợ link Shopee, TikTok Shop và Lazada.');
      return;
    }

    if (!isAuthenticated) {
      router.push('/login?redirect=/');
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

    try {
      let affiliateLink = '';
      let platformName = '';
      let productSnapshot: { name?: string; imageUrl?: string; price?: number } | null = null;

      if (isShopee) {
        const response = await shopeeService.generateAffiliateLink(productLink, 'vn');
        if (response.success && response.shortLink) {
          affiliateLink = response.shortLink;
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

          productSnapshot = {
            name: tiktokInfo.productName || undefined,
            imageUrl: tiktokInfo.productImage || undefined,
            price: tiktokInfo.productPrice?.minimum_amount
              ? parseFloat(tiktokInfo.productPrice.minimum_amount)
              : undefined,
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
          productSnapshot = {
            name: `Sản phẩm Lazada - ${new Date().toLocaleString('vi-VN')}`,
            imageUrl: MERCHANT_LOGOS.lazada,
          };
        } else {
          setLinkError(response.message || 'Không thể tạo link Lazada. Vui lòng thử lại.');
          return;
        }
      }

      if (affiliateLink) {
        setGeneratedLink(affiliateLink);

        try {
          const normalResponse = await urlShortenerService.createShortUrl({
            originalUrl: affiliateLink,
            title: `${platformName} hạt gạo - ${new Date().toLocaleDateString('vi-VN')}`,
          });

          if (normalResponse.success && normalResponse.data?.shortUrl) {
            setNormalShortUrl(normalResponse.data.shortUrl);
          }

          if (isShopee) {
            const facebookWrappedLink = `https://www.facebook.com/flx/warn/?u=${encodeURIComponent(affiliateLink)}`;
            const facebookResponse = await urlShortenerService.createShortUrl({
              originalUrl: facebookWrappedLink,
              title: `${platformName} Facebook - ${new Date().toLocaleDateString('vi-VN')}`,
            });

            if (facebookResponse.success && facebookResponse.data?.shortUrl) {
              setFacebookShortUrl(facebookResponse.data.shortUrl);
            }
          }
        } catch (shortErr: any) {
          console.error('Could not shorten links:', shortErr?.response?.data || shortErr.message || shortErr);
        }

        const savePlatform = isShopee ? 'shopee' : isTikTok ? 'tiktok' : 'lazada';
        const savePayload: Record<string, unknown> = {
          platform: savePlatform,
          productUrl: productLink,
          affiliateUrl: affiliateLink,
          shortUrl: '',
        };
        if (productSnapshot) Object.assign(savePayload, productSnapshot);
        api.post('/saved-products', savePayload).catch(() => {});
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

  const displayLink = useFacebookMode ? (facebookShortUrl || generatedLink) : (normalShortUrl || generatedLink);

  const handleCopyLink = async () => {
    if (displayLink) {
      await navigator.clipboard.writeText(displayLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const workflowSteps = [
    {
      icon: ClipboardPaste,
      title: 'Gieo link mua sắm',
      body: 'Dán link Shopee, Lazada hoặc TikTok Shop vào Vun Vén.',
    },
    {
      icon: ShoppingBag,
      title: 'Đơn hợp lệ nhận gạo',
      body: 'Bạn thanh toán tại sàn đối tác, hạt gạo sẽ chờ xác nhận từ đơn hàng.',
    },
    {
      icon: Gift,
      title: 'Gom vào hũ mục tiêu',
      body: 'Khi hạt gạo sẵn sàng, bạn dùng để vun vén từng hũ nhỏ cho gia đình và bản thân.',
    },
  ];

  const heroVisualMerchant = {
    name: 'Shopee',
    category: 'Gia dụng hằng ngày',
    rate: 'Tích đến 8%',
    cashback: 'Ước tính +24.000đ',
  };

  return (
    <div className="vv-page vv-page-terrace flex min-h-screen flex-col overflow-x-hidden">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={terracePhoto} alt="Ruộng bậc thang Sa Pa" className="h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,250,243,0.94)_0%,rgba(255,246,234,0.86)_36%,rgba(246,224,196,0.34)_68%,rgba(255,250,243,0.62)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,250,243,0.88),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(183,99,50,0.16),transparent_28%)]" />
        </div>
        <div className="vv-field-lines absolute inset-0 opacity-[0.12]" />
        <div className="container relative grid min-h-[calc(78vh-64px)] items-center gap-6 py-8 md:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8 xl:min-h-[calc(82vh-72px)] xl:gap-10">
          <div className="max-w-[620px] rounded-[28px] border border-white/80 bg-[#fffaf3]/50 p-5 shadow-[0_18px_54px_rgba(90,56,35,0.09)] backdrop-blur-[6px] md:p-6 lg:p-7">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#8a5a35]">
              {isAuthenticated ? `Xin chào, ${user?.fullName || 'bạn'}` : 'Vun Vén'}
            </p>
            <h1 className="max-w-[14ch] text-[2.25rem] font-black leading-[1.08] tracking-[-0.035em] text-[#213427] md:text-[3rem] xl:text-[3.25rem]">
              Mua sắm online, nhận hạt gạo cho mục tiêu của bạn.
            </h1>
            <p className="mt-4 max-w-[500px] text-sm leading-7 text-[#6a5a4a] md:text-base">
              Dán link Shopee, TikTok Shop hoặc Lazada qua Vun Vén. Đơn hợp lệ sẽ tích hạt gạo để bạn gom vào các hũ mục tiêu.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-[#7b4d2c] md:text-sm">
              {['Không mất thêm phí', 'Mua tại sàn quen thuộc', 'Gom dần vào hũ mục tiêu'].map((item) => (
                <span key={item} className="rounded-full border border-[#ead8c8] bg-[#fffaf3]/88 px-3 py-1.5 shadow-[0_10px_25px_rgba(111,74,45,0.06)] backdrop-blur-sm">
                  {item}
                </span>
              ))}
            </div>

            <div className="vv-soft-panel mt-6 rounded-[24px] border border-[#ead8c8] bg-[#fffaf3]/92 p-3.5 shadow-[0_20px_48px_rgba(111,74,45,0.11)] backdrop-blur-xl md:p-4">
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                  <ExternalLink className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9b6842]" />
                  <Input
                    type="url"
                    placeholder="Dán link Shopee, Lazada hoặc TikTok Shop tại đây"
                    className="h-12 rounded-2xl border-[#e6d3c1] bg-white pl-12 pr-12 text-sm text-[#213427] shadow-inner placeholder:text-[#a08b7a] focus:border-[#c99a73] focus:bg-white"
                    value={productLink}
                    onChange={(e) => {
                      setProductLink(e.target.value);
                      resetLinkState();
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
                          resetLinkState();
                        }
                      } catch {}
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-[#9b6842] transition-colors hover:bg-[#fbf0e5] hover:text-[#7b4d2c]"
                    title="Dán từ clipboard"
                  >
                    <ClipboardPaste className="h-5 w-5" />
                  </button>
                </div>
                <Button
                  size="lg"
                  className="h-12 rounded-2xl bg-[#7b4d2c] px-5 text-sm font-bold text-white shadow-[0_14px_26px_rgba(123,77,44,0.18)] hover:bg-[#5a3823]"
                  onClick={handleGetCashback}
                  disabled={generating || !productLink}
                >
                  {generating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
                  {generating ? 'Đang gieo link' : 'Tạo link nhận hạt gạo'}
                </Button>
              </div>

              {linkError && (
                <div className="mt-4 rounded-2xl border border-[#d9c5b4] bg-[#fff8f2] p-3 text-sm text-[#8d5c38]">
                  {linkError}
                </div>
              )}

              {generatedLink && (
                <div className="mt-4 rounded-2xl border border-[#8ea35f]/40 bg-[#f6f8ea] p-4">
                  {isTikTokLink && tiktokProductInfo && (
                    <div className="mb-4 flex gap-3 rounded-xl border border-[#8ea35f]/25 bg-white/70 p-3">
                      {tiktokProductInfo.productImage && (
                        <img src={tiktokProductInfo.productImage} alt={tiktokProductInfo.productName} className="h-16 w-16 flex-shrink-0 rounded-xl object-cover" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-semibold text-[#4b2f1d]">{tiktokProductInfo.productName}</p>
                        <p className="mt-1 text-xs text-[#6f4a2d]">
                          Hạt gạo dự kiến: {tiktokProductInfo.estimatedCashback.toLocaleString('vi-VN')}đ
                        </p>
                      </div>
                    </div>
                  )}

                  {isLazadaLink && (
                    <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#8ea35f]/25 bg-white/70 p-3">
                      <img src={MERCHANT_LOGOS.lazada} alt="Lazada" className="h-12 w-12 rounded-xl bg-white object-contain p-1" />
                      <div>
                        <p className="text-sm font-semibold text-[#4b2f1d]">Link Lazada đã sẵn sàng</p>
                        <p className="text-xs text-[#6f4a2d]">Hạt gạo sẽ được ghi nhận sau khi đối tác xác nhận đơn.</p>
                      </div>
                    </div>
                  )}

                  <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <p className="text-sm font-semibold text-[#586d38]">Link tích hạt của bạn</p>
                    {!isTikTokLink && !isLazadaLink && facebookShortUrl && normalShortUrl && (
                      <button
                        onClick={() => setUseFacebookMode(!useFacebookMode)}
                        className="inline-flex items-center gap-2 self-start rounded-full border border-[#dec393] bg-[#fff9ea] px-3 py-1.5 text-xs text-[#6f4a2d]"
                      >
                        {useFacebookMode ? 'Link Facebook' : 'Link thường'}
                      </button>
                    )}
                  </div>

                  <a href={displayLink} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-[#8ea35f]/35 bg-white/80 p-3 transition-colors hover:bg-white">
                    <span className="block text-xs text-[#6f4a2d]">Mở link để mua sắm</span>
                    <span className="mt-1 block break-all font-mono text-xs leading-relaxed text-[#586d38] md:text-sm">{displayLink}</span>
                  </a>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Button size="sm" variant="outline" className="h-10 border-[#8ea35f]/45 bg-white/70 text-[#586d38] hover:bg-[#edf2d5]" onClick={handleCopyLink}>
                      {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
                      {copied ? 'Đã copy' : 'Copy'}
                    </Button>
                    <Button size="sm" variant="outline" className="h-10 border-[#8ea35f]/45 bg-white/70 text-[#586d38] hover:bg-[#edf2d5]" onClick={() => setShowQr(true)}>
                      <QrCode className="mr-1 h-4 w-4" />
                      QR
                    </Button>
                    <Button size="sm" className="h-10 bg-[#8ea35f] text-white hover:bg-[#758c4e]" asChild>
                      <a href={displayLink} target="_blank" rel="noopener noreferrer">Mua ngay</a>
                    </Button>
                  </div>

                  <Link href="/saved" className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#8a6a3d] transition-colors hover:text-[#b76332]">
                    <FolderOpen className="h-3.5 w-3.5" />
                    Lưu vào bộ sưu tập
                  </Link>
                </div>
              )}

              {showQr && generatedLink && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowQr(false)}>
                  <div className="w-full max-w-sm rounded-3xl bg-[#fff9ea] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#4b2f1d]">Quét QR để mua sắm</h3>
                      <button title="Đóng" onClick={() => setShowQr(false)} className="rounded-full p-2 text-[#6f4a2d] hover:bg-[#f2dfb8]">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="flex justify-center">
                      <img src={`https://qrcode.tec-it.com/API/QRCode?data=${encodeURIComponent(displayLink)}&size=medium&quietzone=2&errorcorrection=H`} alt="QR Code" className="h-48 w-48" />
                    </div>
                  </div>
                </div>
              )}

              {generatedLink && productLink && !isTikTokLink && !isLazadaLink && (
                <div className="mt-4">
                  <PriceHistoryInline productUrl={productLink} />
                </div>
              )}

              {!generatedLink && !linkError && (
                <p className="mt-4 text-center text-sm text-[#7b6a59]">
                  Mở link mới để mua hàng. Vun Vén sẽ theo dõi đơn hợp lệ và cộng hạt gạo cho bạn.
                </p>
              )}
            </div>

            {!isAuthenticated && (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button className="rounded-full bg-[#2f4a38] px-7 text-white shadow-[0_12px_24px_rgba(47,74,56,0.14)] hover:bg-[#213427]" asChild>
                  <Link href="/register">
                    Bắt đầu nhận hạt gạo
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" className="rounded-full border-[#ead8c8] bg-[#fffaf3]/85 px-7 text-[#7b4d2c] hover:bg-white" asChild>
                  <Link href="/login">Đăng nhập</Link>
                </Button>
              </div>
            )}
          </div>

          <div className="relative mx-auto hidden h-[430px] w-full max-w-[560px] lg:block xl:h-[470px] xl:max-w-[620px]">
            <div className="absolute left-12 top-7 z-30 hidden xl:block">
              <div className="relative rounded-full bg-[#fffaf3] px-3.5 py-2 text-xs font-black text-[#7b4d2c] shadow-[0_14px_24px_rgba(111,74,45,0.12)]">
                {heroVisualMerchant.cashback}
                <span className="absolute left-8 top-full h-4 w-4 -translate-y-1/2 rotate-45 rounded-[4px] bg-[#fffaf3]" />
              </div>
            </div>

            {heroMerchantCards.map((card) => (
              <div key={card.key} className={`absolute z-20 rounded-[24px] border border-[#fff4e8]/90 bg-[#fffaf3]/88 p-3.5 shadow-[0_14px_30px_rgba(111,74,45,0.12)] backdrop-blur-md ${card.className}`}>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fff7f2] shadow-inner">
                    <img src={card.src} alt={card.name} className="h-6 w-6 object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-black leading-none text-[#203326]">{card.name}</p>
                    <p className="mt-1 text-[11px] text-[#8a7565]">{card.subtitle}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a06f49]">Tích hạt</p>
                    <p className="mt-1 text-base font-black text-[#203326]">{card.rate}</p>
                  </div>
                  <span className="rounded-full bg-[#fff1df] px-2.5 py-1 text-[11px] font-bold text-[#8a5a35]">{card.accent}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="vv-rice-paper py-14 md:py-20">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-3xl font-black text-[#3f291d] md:text-5xl">Từ đơn mua sắm đến hũ mục tiêu.</h2>
            <p className="mt-4 text-base leading-8 text-[#7b5b45]">
              Vun Vén giữ trải nghiệm thật gọn: dán link, mua như bình thường, rồi dùng hạt gạo để vun vén từng mục tiêu nhỏ.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {workflowSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="rounded-[28px] border border-[#eadfd3] bg-white p-6 shadow-[0_18px_40px_rgba(99,67,44,0.08)]">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f8efe8] text-[#9a5c32]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-[#9a7558]">Bước {index + 1}</p>
                  <h3 className="mt-1 text-xl font-black text-[#3f291d]">{step.title}</h3>
                  <p className="mt-3 leading-7 text-[#7b5b45]">{step.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="vv-section-band py-14 md:py-20">
        <div className="container">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-black text-[#3f291d] md:text-5xl">Phiên chợ ưu đãi.</h2>
              <p className="mt-3 max-w-2xl text-[#7b5b45]">Mã giảm giá và deal ngắn hạn được đặt trong một không gian mềm hơn, dễ quét hơn.</p>
            </div>
            <Button variant="outline" className="self-start rounded-full border-[#e5d7c9] bg-white text-[#7a4d2f] hover:bg-[#fbf3ec]" asChild>
              <Link href="/coupons">
                Xem thêm
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {couponsLoading ? (
            <TedSectionLoader text="Đang tải mã giảm giá..." />
          ) : coupons.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
              {coupons.slice(0, 8).map((coupon) => (
                <CouponCard key={coupon.id} coupon={coupon} />
              ))}
            </div>
          ) : (
            <div className="rounded-[28px] border border-[#eadfd3] bg-white py-12 text-center text-[#7b5b45] shadow-[0_18px_40px_rgba(99,67,44,0.06)]">
              Hiện chưa có mã giảm giá mới.
            </div>
          )}
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-black text-[#3f291d] md:text-5xl">Cửa hàng thân quen.</h2>
              <p className="mt-3 max-w-2xl text-[#7b5b45]">Từ sàn lớn đến thương hiệu hằng ngày, mỗi điểm mua sắm đều có thể là một mùa tích hạt mới.</p>
            </div>
            <Button variant="outline" className="self-start rounded-full border-[#e5d7c9] bg-white text-[#7a4d2f] hover:bg-[#fbf3ec]" asChild>
              <Link href="/merchants">
                Tất cả cửa hàng
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {loading ? (
            <TedSectionLoader text="Đang tải cửa hàng..." />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {featuredMerchants.slice(0, 8).map((merchant) => {
                const logoSrc = getMerchantLogoUrl(merchant);
                const merchantName = getMerchantName(merchant);
                return (
                  <Link key={merchant.id || merchant.merchantId} href={`/merchants/${getMerchantSlug(merchant)}`} className="group rounded-[26px] border border-[#eadfd3] bg-white p-4 shadow-[0_16px_36px_rgba(99,67,44,0.08)] transition-transform hover:-translate-y-1">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white shadow-inner">
                      {logoSrc ? (
                        <img src={logoSrc} alt={merchantName} className="h-10 w-10 object-contain" />
                      ) : (
                        <span className="text-2xl font-black text-[#7a4d2f]">{merchantName.charAt(0)}</span>
                      )}
                    </div>
                    <h3 className="truncate text-base font-black text-[#3f291d] group-hover:text-[#9a5c32]">{merchantName}</h3>
                    <p className="mt-2 text-sm font-semibold text-[#8a5d3b]">Tích đến {getGrainRate(merchant)}%</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#9a7558]">
                      Vào cửa hàng <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="vv-rice-paper py-14 md:py-20">
        <div className="container">
          <div className="grid gap-8 overflow-hidden rounded-[34px] border border-[#eadfd3] bg-white p-6 text-[#3f291d] shadow-[0_24px_70px_rgba(99,67,44,0.08)] lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)] lg:gap-10 lg:p-10">
            <div className="min-w-0 lg:pr-2">
              <h2 className="max-w-[9ch] text-3xl font-black leading-[0.98] md:text-5xl">Cà phê, bữa xế, món quen cũng có thể tích hạt.</h2>
              <p className="mt-4 leading-8 text-[#7b5b45]">Các chiến dịch hằng ngày được gom lại như một phiên chợ nhỏ. Bấm vào thương hiệu để tạo link khi đã đăng nhập.</p>
              <Button className="mt-6 rounded-full bg-[#8b5a38] text-white hover:bg-[#74472a]" asChild>
                <Link href="/merchants">
                  Khám phá đối tác
                  <Store className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="min-w-0 grid gap-6 lg:pl-4">
              {([
                { key: 'highlands' as const, name: 'Highlands Coffee', rate: '5%' },
                { key: 'thecoffeehouse' as const, name: 'The Coffee House', rate: '4%' },
              ]).map((brand) => (
                <div key={brand.key} className="min-w-0">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-bold">{brand.name}</span>
                    <span className="rounded-full bg-[#fbf3ec] px-3 py-1 text-xs font-bold text-[#8b5a38]">Tích {brand.rate}</span>
                  </div>
                  <div className="marquee-fade relative w-full overflow-hidden rounded-[24px]">
                    <div className="animate-marquee flex w-max min-w-full gap-3 will-change-transform hover:[animation-play-state:paused]">
                      {[...coffeeImages[brand.key], ...coffeeImages[brand.key]].map((src, index) => (
                        <button key={`${brand.key}-${index}`} type="button" onClick={() => handleCoffeeBannerClick(brand.key)} className="w-[116px] flex-none overflow-hidden rounded-2xl border border-[#eadfd3] bg-[#fffaf7] p-0 transition-colors hover:border-[#c79773] md:w-[132px]">
                          <img src={src} alt={`${brand.name} Vun Vén`} className="aspect-[3/4] w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center">
            <div>
              <h2 className="text-3xl font-black text-[#3f291d] md:text-5xl">Rủ bạn cùng vun, hạt gạo lớn nhanh hơn.</h2>
              <p className="mt-4 max-w-2xl leading-8 text-[#7b5b45]">Chia sẻ Vun Vén cho bạn bè và nhận thêm phần thưởng khi lời mời đủ điều kiện. Cơ chế này giữ nguyên trong tài khoản, chỉ thay cách kể chuyện cho dễ hiểu hơn.</p>
            </div>
            <div className="rounded-[30px] border border-[#eadfd3] bg-white p-6 shadow-[0_18px_42px_rgba(99,67,44,0.08)]">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8b5a38] text-white">
                  <Users className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#9a7558]">Mời bạn bè</p>
                  <h3 className="text-2xl font-black text-[#3f291d]">Nhận thêm hạt gạo</h3>
                </div>
              </div>
              <Button className="mt-6 w-full rounded-full bg-[#8b5a38] text-white hover:bg-[#74472a]" asChild>
                <Link href="/referral">
                  Mời ngay
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="vv-section-band py-14 md:py-20">
        <div className="container max-w-3xl">
          <h2 className="text-center text-3xl font-black text-[#3f291d] md:text-5xl">Câu hỏi thường gặp.</h2>
          <div className="mt-8 space-y-3">
            {faqItems.map((faq) => (
              <details key={faq.q} className="group overflow-hidden rounded-2xl border border-[#eadfd3] bg-white shadow-[0_12px_28px_rgba(99,67,44,0.05)]">
                <summary className="flex cursor-pointer select-none items-center justify-between gap-4 px-5 py-4 text-base font-bold text-[#3f291d] group-open:text-[#8b5a38]">
                  {faq.q}
                  <ArrowRight className="h-4 w-4 flex-shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="px-5 pb-5 leading-7 text-[#7b5b45]">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
