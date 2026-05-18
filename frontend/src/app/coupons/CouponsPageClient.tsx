'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { couponService } from '@/lib/api';
import { Coupon } from '@/types';
import { CouponCard } from '@/components/coupon/CouponCard';
import { TedPageLoader, TedLoader } from '@/components/ui/ted-loader';
import { FadeInView } from '@/components/ui/fade-in-view';
import { useAuthStore } from '@/lib/store';
import { Search, Tag, Clock } from 'lucide-react';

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
    <div className="min-h-screen bg-canvas text-ink">
      {/* Hero Section */}
      <section className="border-b border-hairline bg-canvas py-12 tablet:py-16">
        <div className="mx-auto max-w-[1280px] px-4 text-center">
          {isAuthenticated && user && (
            <p className="text-body-sm text-vv-textMuted mb-2">
              Xin chào, {user.fullName}! 🎉
            </p>
          )}

          <h1 className="text-display-xl text-ink mb-3">
            Mã Giảm Giá Hot
          </h1>

          <p className="text-body-md text-vv-textMuted mb-8 max-w-xl mx-auto">
            Tổng hợp hơn{' '}
            <span className="font-semibold text-ink">{totalCount.toLocaleString('vi-VN')}</span>{' '}
            mã giảm giá Shopee mới nhất. Cập nhật liên tục.
          </p>

          {/* Search Box — pill style */}
          <div className="max-w-xl mx-auto">
            <div className="flex gap-2 bg-canvas rounded-full shadow-card p-2 border border-hairline">
              <div className="flex-1 flex items-center gap-3 pl-4">
                <Search className="h-5 w-5 text-vv-textMuted flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Tìm mã giảm giá, tên shop..."
                  className="flex-1 bg-transparent text-body-md text-ink placeholder:text-vv-textMuted outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button
                size="md"
                variant="primary"
                className="rounded-full px-6"
              >
                Tìm kiếm
              </Button>
            </div>

            {/* Quick stats */}
            <div className="flex items-center justify-center gap-6 mt-4 text-body-sm text-vv-textMuted">
              <span className="flex items-center gap-1.5">
                <Tag className="h-4 w-4" />
                {totalCount.toLocaleString('vi-VN')}+ mã
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                Cập nhật mỗi ngày
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Coupons Grid */}
      <section className="mx-auto max-w-[1280px] px-4 py-10 tablet:py-12">
        {loading ? (
          <TedPageLoader text="Đang tải mã giảm giá..." />
        ) : filteredCoupons.length > 0 ? (
          <>
            <FadeInView>
              <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
                {filteredCoupons.map((coupon) => (
                  <CouponCard key={coupon.id} coupon={coupon} />
                ))}
              </div>
            </FadeInView>

            {/* Load More Button */}
            {hasMore && !searchQuery && (
              <div className="flex justify-center mt-10">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-8"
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
            <Tag className="h-12 w-12 text-vv-textMuted mx-auto mb-4" />
            <h3 className="text-display-sm text-ink mb-2">
              Không tìm thấy mã giảm giá
            </h3>
            <p className="text-body-md text-vv-textMuted">
              Thử tìm kiếm với từ khóa khác
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
