'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/lib/store';
import { shopeeService, tiktokShopService, lazadaService, tikiService, urlShortenerService } from '@/lib/api';
import api from '@/lib/api';
import { TedPageLoader } from '@/components/ui/ted-loader';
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
  ToggleLeft,
  ToggleRight,
  ClipboardPaste,
  FolderOpen,
} from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamic import để tránh SSR issues với recharts
const PriceHistoryInline = dynamic(() => import('@/components/PriceHistoryInline'), {
  ssr: false,
  loading: () => null,
});

// Platform detection based on URL
const detectPlatform = (url: string): { 
  platform: string; 
  icon: string; 
  color: string;
  timeNote: string;
} | null => {
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.includes('shopee') || lowerUrl.includes('shp.ee')) {
    return { 
      platform: 'Shopee', 
      icon: '🛒', 
      color: 'bg-orange-500',
      timeNote: 'Ghi nhận: Trong 24h'
    };
  }
  if (lowerUrl.includes('shopeefood') || lowerUrl.includes('now.vn')) {
    return { 
      platform: 'ShopeeFood', 
      icon: '🍔', 
      color: 'bg-orange-600',
      timeNote: 'Ghi nhận: Trong 24h'
    };
  }
  if (lowerUrl.includes('tiktok.com')) {
    return { 
      platform: 'TikTok Shop', 
      icon: '🎵', 
      color: 'bg-black',
      timeNote: 'Ghi nhận: Trong 24h'
    };
  }
  if (lowerUrl.includes('lazada.vn')) {
    return { 
      platform: 'Lazada', 
      icon: '🛍️', 
      color: 'bg-blue-600',
      timeNote: 'Ghi nhận: Tối đa 48h'
    };
  }
  if (lowerUrl.includes('tiki.vn')) {
    return { 
      platform: 'Tiki', 
      icon: '📦', 
      color: 'bg-blue-500',
      timeNote: 'Ghi nhận: Tối đa 48h'
    };
  }
  if (lowerUrl.includes('sendo.vn')) {
    return { 
      platform: 'Sendo', 
      icon: '🔴', 
      color: 'bg-red-500',
      timeNote: 'Ghi nhận: Tối đa 48h'
    };
  }
  
  return null;
};

export default function MerchantsPageClient() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [productLink, setProductLink] = useState('');
  const [affiliateLink, setAffiliateLink] = useState('');
  const [normalShortUrl, setNormalShortUrl] = useState(''); // Link rút gọn thường
  const [facebookShortUrl, setFacebookShortUrl] = useState(''); // Link rút gọn Facebook
  const [useFacebookMode, setUseFacebookMode] = useState(false); // Toggle hiển thị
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



  const detectedPlatform = productLink ? detectPlatform(productLink) : null;

  // Show loading while checking auth
  if (authLoading || !isAuthenticated) {
    return <TedPageLoader text="Đang kiểm tra đăng nhập..." />;
  }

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
        // Shopee link - Backend now creates ShareDeal record + returns shortened URL
        const response = await shopeeService.generateAffiliateLink(productLink, 'vn');
        if (response.success && response.shortLink) {
          affiliateLinkResult = response.shortLink;
          // shortLink is now vunven.vn/s/xxx (already shortened with Share Deal tracking)
          shortenedUrl = response.shortLink;
        } else {
          setError(response.message || 'Không thể tạo link Shopee. Vui lòng thử lại.');
          return;
        }
      } else if (platformName === 'TikTok Shop') {
        // TikTok Shop link - use aff_short_url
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
        // Lazada link
        const response = await lazadaService.generateAffiliateLink(productLink);
        if (response.success && response.data?.shortUrl) {
          affiliateLinkResult = response.data.shortUrl;
          setIsLazadaLink(true);
          // Lazada không có API lấy thông tin SP → gen tên tạm + logo Lazada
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
        
        // Shopee: đã có shortenedUrl từ backend (Share Deal tracking tích hợp)
        // TikTok/Lazada: cần tạo link rút gọn riêng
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
        
        // Chỉ tạo Facebook wrapper cho Shopee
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

        // Auto-save sản phẩm trực tiếp
        const savePlatform = platformName === 'Shopee' ? 'shopee' : platformName === 'TikTok Shop' ? 'tiktok' : platformName === 'Tiki' ? 'tiki' : 'lazada';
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
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/login?redirect=/merchants');
        return;
      }
      setError(err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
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

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-red-50 via-pink-50 to-white py-16 overflow-hidden">
        {/* Decorative dots */}
        <div className="absolute top-8 left-8 w-3 h-3 bg-pink-300 rounded-full opacity-60" />
        <div className="absolute top-20 left-16 w-2 h-2 bg-red-300 rounded-full opacity-40" />
        <div className="absolute top-12 right-20 w-4 h-4 bg-orange-200 rounded-full opacity-50" />
        <div className="absolute bottom-20 right-12 w-2 h-2 bg-pink-400 rounded-full opacity-40" />
        <div className="absolute bottom-32 left-1/4 w-2 h-2 bg-yellow-300 rounded-full opacity-50" />
        
        <div className="container mx-auto px-4 text-center relative z-10">
          {/* Greeting */}
          {isAuthenticated && user && (
            <p className="text-red-500 font-medium mb-4 text-lg">
              <span className="italic">Xin chào, {user.fullName}!</span> 🎉
            </p>
          )}
          
          {/* Main Title */}
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gray-900">Mua sắm qua </span>
            <span className="text-red-500">Cashback</span>
            <span className="text-gray-900"> - </span>
            <span className="text-red-500 italic">nhận</span>
            <br />
            <span className="text-red-500 italic">hạt gạo thưởng thật!</span>
          </h1>
          
          {/* Subtitle */}
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
            Chúng tôi chia lại cho bạn đến <span className="text-red-500 font-bold">60%</span> đến <span className="text-red-500 font-bold">90%</span> hoa hồng từ các sàn TMĐT.
            <br />
            Mua sắm thông minh, tiết kiệm dễ dàng!
          </p>
          
          {/* Link Input */}
          <div className="max-w-2xl mx-auto">
            <div className="flex gap-3 bg-white rounded-2xl shadow-xl p-2 border border-gray-100">
              <div className="flex-1 flex items-center gap-3 pl-4">
                <ExternalLink className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <Input
                  type="url"
                  placeholder="Dán link sản phẩm Shopee, Lazada, Tiki..."
                  className="border-0 shadow-none focus-visible:ring-0 text-base h-12 bg-transparent"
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
                  className="flex-shrink-0 p-2 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors text-gray-400 hover:text-orange-500"
                  title="Dán từ clipboard"
                >
                  <ClipboardPaste className="h-5 w-5" />
                </button>
              </div>
              <Button
                size="lg"
                className="h-12 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold shadow-lg"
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
            
            {/* Supported Platforms - Clean minimal design */}
            <div className="mt-8 flex items-center justify-center gap-6">
              {/* Shopee */}
              <div className="group cursor-pointer">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center group-hover:shadow-md group-hover:scale-110 group-hover:border-orange-200 transition-all duration-200">
                  <img src="https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="Shopee" className="w-7 h-7 object-contain"/>
                </div>
              </div>
              
              {/* Lazada */}
              <div className="group cursor-pointer">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center group-hover:shadow-md group-hover:scale-110 group-hover:border-blue-200 transition-all duration-200">
                  <img src="https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="Lazada" className="w-7 h-7 object-contain"/>
                </div>
              </div>
              
              {/* TikTok */}
              <div className="group cursor-pointer">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center group-hover:shadow-md group-hover:scale-110 group-hover:border-gray-300 transition-all duration-200">
                  <img src="https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="TikTok" className="w-7 h-7 object-contain"/>
                </div>
              </div>
              
              {/* Tiki */}
              <div className="group cursor-pointer">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center group-hover:shadow-md group-hover:scale-110 group-hover:border-blue-200 transition-all duration-200">
                  <img src="https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="Tiki" className="w-7 h-7 object-contain"/>
                </div>
              </div>
              
              {/* Sendo - coming soon */}
              <div className="opacity-40 cursor-not-allowed">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center">
                  <img src="https://img.logo.dev/sendo.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" alt="Sendo" className="w-7 h-7 object-contain grayscale"/>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Detected Platform / Error / Result */}
        {detectedPlatform && !affiliateLink && (
          <Card className="mb-6 border-2 border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
                <span className="text-green-800">
                  Đã nhận diện: <strong>{detectedPlatform.platform}</strong>
                </span>
                <Badge className={`${detectedPlatform.color} text-white ml-auto`}>
                  {detectedPlatform.icon} {detectedPlatform.platform}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="mb-6 border-2 border-red-200 bg-red-50">
            <CardContent className="p-4 text-red-600">
              {error}
            </CardContent>
          </Card>
        )}

        {/* Generated Link */}
        {affiliateLink && (
          <Card className="mb-6 border-2 border-green-300 bg-green-50">
            <CardContent className="p-4 md:p-6">
              {/* TikTok Product Info */}
              {isTikTokLink && tiktokProductInfo && (
                <div className="mb-4 p-3 bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg border border-pink-100">
                  <div className="flex gap-3">
                    {tiktokProductInfo.productImage && (
                      <img 
                        src={tiktokProductInfo.productImage} 
                        alt={tiktokProductInfo.productName}
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 line-clamp-2 mb-1">
                        {tiktokProductInfo.productName}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-pink-600 font-semibold">
                          {parseInt(tiktokProductInfo.productPrice.minimum_amount).toLocaleString('vi-VN')}₫
                          {tiktokProductInfo.productPrice.maximum_amount !== tiktokProductInfo.productPrice.minimum_amount && (
                            <span> - {parseInt(tiktokProductInfo.productPrice.maximum_amount).toLocaleString('vi-VN')}₫</span>
                          )}
                        </span>
                        <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded font-medium">
                          🎁 Hoàn ~{tiktokProductInfo.estimatedCashback.toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 italic">
                        * Giá trị hạt gạo thưởng chỉ là ước tính, giá trị thật sẽ được thông báo khi ghi nhận
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Lazada Product Info */}
              {isLazadaLink && (
                <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-orange-50 rounded-lg border border-orange-100">
                  <div className="flex gap-3 items-center">
                    <img 
                      src="https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ" 
                      alt="Lazada"
                      className="w-12 h-12 rounded-lg object-contain flex-shrink-0 bg-white p-1"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">Sản phẩm Lazada</p>
                      <p className="text-xs text-gray-500 mt-0.5">Hạt gạo thưởng sẽ được ghi nhận sau khi đơn hàng hoàn tất</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Header với toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <h3 className="font-bold text-green-800 flex items-center gap-2 text-sm md:text-base">
                  <CheckCircle className="h-5 w-5" />
                  Link nhận hạt gạo {isTikTokLink ? 'TikTok Shop' : isLazadaLink ? 'Lazada' : ''} của bạn:
                </h3>
                
                {/* Facebook Mode Toggle - Chỉ cho Shopee */}
                {!isTikTokLink && !isLazadaLink && facebookShortUrl && normalShortUrl && (
                  <button
                    onClick={() => setUseFacebookMode(!useFacebookMode)}
                    className="flex items-center gap-2 self-start sm:self-auto"
                  >
                    <span className="text-xs text-gray-500">Thường</span>
                    <div className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                      useFacebookMode ? 'bg-blue-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-200 flex items-center justify-center ${
                        useFacebookMode ? 'translate-x-6' : 'translate-x-0.5'
                      }`}>
                        {useFacebookMode && (
                          <svg className="h-3 w-3 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className={`text-xs font-medium ${useFacebookMode ? 'text-blue-600' : 'text-gray-500'}`}>
                      Facebook
                    </span>
                  </button>
                )}
              </div>
              
              {/* Link display - full width, word break */}
              <a 
                href={displayLink}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-white p-3 rounded-lg border border-green-200 mb-4 cursor-pointer hover:bg-green-50 hover:border-green-400 transition"
              >
                <p className="text-[10px] text-gray-500 mb-1">👆 Click để mở link:</p>
                <p className="text-sm text-green-700 break-all font-mono leading-relaxed">
                  {displayLink}
                </p>
              </a>
              
              {/* Action buttons - responsive grid */}
              <div className="grid grid-cols-3 gap-2">
                <Button
                  className="bg-green-600 hover:bg-green-700 h-10 text-xs md:text-sm"
                  onClick={handleCopyAndGo}
                >
                  {copied ? (
                    <>
                      <Check className="mr-1 h-4 w-4" />
                      <span>Đã copy!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-4 w-4" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="border-green-600 text-green-600 hover:bg-green-50 h-10 text-xs md:text-sm"
                  asChild
                >
                  <a href={displayLink} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1 h-4 w-4" />
                    <span>Mở link</span>
                  </a>
                </Button>
                <Button
                  variant="outline"
                  className="border-green-600 text-green-600 hover:bg-green-50 h-10"
                  onClick={() => setShowQr(true)}
                >
                  <QrCode className="h-4 w-4 mr-1" />
                  <span className="text-xs">QR</span>
                </Button>
              </div>

              {/* Lưu vào bộ sưu tập */}
              <Link
                href="/saved"
                className="flex items-center justify-center gap-1.5 mt-3 py-2 text-xs text-gray-400 hover:text-orange-500 transition-colors"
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

        {/* Important Notes */}
        <Card className="border-2 border-yellow-200 bg-yellow-50">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-yellow-800 mb-2">LƯU Ý QUAN TRỌNG:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <Trash2 className="h-4 w-4 text-yellow-700 mt-0.5 flex-shrink-0" />
                    <span><strong className="text-yellow-800">Xóa sản phẩm tương tự</strong> đã có trong giỏ hàng trước khi bấm link.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <MousePointer2 className="h-4 w-4 text-yellow-700 mt-0.5 flex-shrink-0" />
                    <span><strong className="text-yellow-800">Không bấm link khác</strong> (live, video, quảng cáo) khi đang mua hàng.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-yellow-700 mt-0.5 flex-shrink-0" />
                    <span>Hoàn tất mua hàng trong <strong className="text-yellow-800 underline">cùng một phiên</strong> trình duyệt.</span>
                  </li>
                </ul>
                
                {/* Platform time notes */}
                <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-yellow-200">
                  <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg">
                    <Zap className="h-5 w-5 text-orange-500" />
                    <div className="text-xs">
                      <p className="text-gray-500">SHOPEE, TIKTOK, FOOD,...</p>
                      <p className="font-semibold text-orange-500">Ghi nhận: Trong 24h</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg">
                    <Clock className="h-5 w-5 text-blue-500" />
                    <div className="text-xs">
                      <p className="text-gray-500">LAZADA, TIKI</p>
                      <p className="font-semibold text-blue-500">Ghi nhận: Tối đa 48h</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
