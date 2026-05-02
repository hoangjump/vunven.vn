'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { couponService } from '@/lib/api';
import { Coupon } from '@/types';
import { CouponCard } from '@/components/coupon/CouponCard';
import { TedPageLoader, TedLoader } from '@/components/ui/ted-loader';
import { useAuthStore } from '@/lib/store';
import { Search, Tag, Gift, Sparkles, Percent, Clock, Zap, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import DailyCheckinMini from '@/components/DailyCheckinMini';

export default function CouponsPageClient() {
  const { user, isAuthenticated } = useAuthStore();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCoupons = async (pageNum: number, isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const response = await couponService.getCoupons({ 
        page: pageNum,
        limit: 20,
      });

      if (isLoadMore) {
        setCoupons(prev => [...prev, ...(response.data || [])]);
      } else {
        setCoupons(response.data || []);
      }
      
      setTotalCount(response.count || 0);
      setHasMore((response.data?.length || 0) === 20);
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchCoupons(1);
  }, []);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCoupons(nextPage, true);
  };

  // Filter coupons by search query
  const filteredCoupons = searchQuery
    ? coupons.filter(coupon => 
        coupon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        coupon.coupons?.[0]?.coupon_code.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : coupons;

  return (
    <div className="min-h-screen">
      {/* Hero Section - Unique Design */}
      <section className="relative bg-gradient-to-b from-orange-50 via-red-50 to-white py-16 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-8 left-8 w-3 h-3 bg-orange-300 rounded-full opacity-60" />
        <div className="absolute top-16 left-20 w-2 h-2 bg-red-300 rounded-full opacity-40" />
        <div className="absolute top-10 right-16 w-4 h-4 bg-yellow-200 rounded-full opacity-50" />
        <div className="absolute bottom-20 right-10 w-2 h-2 bg-pink-400 rounded-full opacity-40" />
        <div className="absolute bottom-28 left-1/4 w-2 h-2 bg-orange-300 rounded-full opacity-50" />
        
        {/* Floating icons */}
        <div className="absolute top-24 left-[15%] opacity-20">
          <Tag className="h-12 w-12 text-red-400 rotate-12" />
        </div>
        <div className="absolute top-32 right-[18%] opacity-20">
          <Gift className="h-10 w-10 text-orange-400 -rotate-12" />
        </div>
        <div className="absolute bottom-24 left-[20%] opacity-20">
          <Percent className="h-8 w-8 text-red-300 rotate-6" />
        </div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          {/* Greeting */}
          {isAuthenticated && user && (
            <p className="text-red-500 font-medium mb-4 text-lg">
              <span className="italic">Xin chào, {user.fullName}!</span> 🎉
            </p>
          )}
          
          {/* Main Title */}
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gray-900">Săn </span>
            <span className="text-red-500">Mã Giảm Giá</span>
            <span className="text-gray-900"> - </span>
            <span className="text-red-500 italic">tiết kiệm</span>
            <br />
            <span className="text-red-500 italic">hàng triệu đồng!</span>
          </h1>
          
          {/* Subtitle */}
          <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
            Tổng hợp hơn <span className="text-red-500 font-bold">{totalCount.toLocaleString()}</span> mã giảm giá Shopee mới nhất.
            <br />
            Cập nhật liên tục, áp dụng ngay hôm nay!
          </p>
          
          {/* Search Box */}
          <div className="max-w-2xl mx-auto">
            <div className="flex gap-3 bg-white rounded-2xl shadow-xl p-2 border border-gray-100">
              <div className="flex-1 flex items-center gap-3 pl-4">
                <Search className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <Input
                  type="text"
                  placeholder="Tìm mã giảm giá, tên shop..."
                  className="border-0 shadow-none focus-visible:ring-0 text-base h-12 bg-transparent"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button
                size="lg"
                className="h-12 px-6 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold shadow-lg"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Tìm kiếm
              </Button>
            </div>
            
            {/* Quick stats */}
            <div className="flex items-center justify-center gap-6 mt-6 text-sm text-gray-500">
              <span className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-red-400" />
                {totalCount.toLocaleString()}+ mã giảm giá
              </span>
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-400" />
                Cập nhật mỗi ngày
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Check-in & Flash Deal - Mobile only */}
      <div className="lg:hidden container mx-auto px-4 pt-4 space-y-3">
        <DailyCheckinMini />
        <Link href="/deals/1k" className="block">
          <div className="cursor-pointer overflow-hidden relative rounded-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-400 shadow-md hover:shadow-xl transition-all duration-300">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMiIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIi8+PC9zdmc+')] opacity-50" />
            <div className="flex items-center gap-4 p-4 relative z-10">
              <div className="p-2.5 rounded-2xl bg-white/20 backdrop-blur-sm">
                <Zap className="h-6 w-6 text-white" fill="white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-white text-base">Flash Deal 1K</p>
                  <span className="px-2 py-0.5 bg-white/25 backdrop-blur-sm rounded-full text-xs font-bold text-white animate-pulse">HOT 🔥</span>
                </div>
                <p className="text-white/90 text-xs">Săn deal đồng giá 1K, 9K, 29K từ Shopee mỗi ngày</p>
              </div>
              <ArrowUpRight className="h-5 w-5 text-white/80" />
            </div>
          </div>
        </Link>
      </div>

      {/* Coupons Grid */}
      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <TedPageLoader text="Đang tải mã giảm giá..." />
        ) : filteredCoupons.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredCoupons.map((coupon) => (
                <CouponCard key={coupon.id} coupon={coupon} />
              ))}
            </div>

            {/* Load More Button */}
            {hasMore && !searchQuery && (
              <div className="flex justify-center mt-8">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full px-8 border-red-200 text-red-500 hover:bg-red-50"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? (
                    <TedLoader size="sm" />
                  ) : (
                    'Xem thêm mã giảm giá'
                  )}
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            <Tag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              Không tìm thấy mã giảm giá
            </h3>
            <p className="text-gray-500">
              Thử tìm kiếm với từ khóa khác
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
