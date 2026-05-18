'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingBag,
  Tag,
  Clock,
  CheckCircle,
  Star,
  ChevronRight,
  Info,
} from 'lucide-react';
import api from '@/lib/api';
import { Merchant, CashbackOffer } from '@/types';
import { formatPercentage } from '@/lib/utils';
import { ReservationCard } from '@/components/ui/reservation-card';
import { AmenityRow, AmenityList } from '@/components/ui/amenity-row';
import { ReviewsCard, ReviewItem } from '@/components/ui/reviews-card';
import { HostCard } from '@/components/ui/host-card';
import { FadeInView } from '@/components/ui/fade-in-view';

// API calls
async function getMerchantDetail(id: string) {
  const response = await api.get(`/merchants/${id}`);
  return response.data.data || response.data;
}

async function getMerchantOffers(id: string) {
  const response = await api.get(`/merchants/${id}/offers`);
  return response.data.data || response.data;
}

// Static how-it-works steps as amenity rows
const HOW_IT_WORKS = [
  {
    icon: <ShoppingBag className="w-6 h-6" />,
    label: 'Truy cập cửa hàng qua link Vun Vén',
    description: 'Mở website của cửa hàng qua link affiliate để được ghi nhận',
  },
  {
    icon: <Tag className="w-6 h-6" />,
    label: 'Mua sắm như bình thường',
    description: 'Hoàn tất đơn hàng — không cần nhập mã hay thao tác thêm',
  },
  {
    icon: <Clock className="w-6 h-6" />,
    label: 'Chờ xác nhận 30–90 ngày',
    description: 'Hệ thống tự động ghi nhận sau khi đơn hàng được duyệt',
  },
  {
    icon: <CheckCircle className="w-6 h-6" />,
    label: 'Nhận hạt gạo vào tài khoản',
    description: 'Hạt gạo thưởng được cộng tự động, rút về tài khoản ngân hàng',
  },
];

export default function MerchantDetailClient() {
  const params = useParams();
  const merchantId = params.id as string;

  const { data: merchant, isLoading: loadingMerchant } = useQuery<Merchant>({
    queryKey: ['merchant', merchantId],
    queryFn: () => getMerchantDetail(merchantId),
    enabled: !!merchantId,
  });

  const { data: offers = [] } = useQuery<CashbackOffer[]>({
    queryKey: ['merchant-offers', merchantId],
    queryFn: () => getMerchantOffers(merchantId),
    enabled: !!merchantId,
  });

  if (loadingMerchant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="animate-spin w-8 h-8 border-4 border-vv-orange border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas gap-4">
        <h1 className="text-display-lg text-ink">Không tìm thấy cửa hàng</h1>
        <Link
          href="/merchants"
          className="inline-flex items-center gap-2 text-body-md text-vv-orange underline-offset-4 hover:underline"
        >
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const cashbackRate = formatPercentage(merchant.commissionRate);

  // Build reviews from offers if available (placeholder shape)
  const reviews: ReviewItem[] = [];

  return (
    // data-has-reservation-bar hides MobileBottomNav (see layout/MobileBottomNav.tsx)
    <div className="bg-canvas" data-has-reservation-bar="true">
      <div className="container mx-auto px-4 py-8 max-w-[1280px]">

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-1 text-body-sm text-vv-textMuted flex-wrap">
            <li>
              <Link href="/" className="hover:text-ink transition-colors">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden><ChevronRight className="w-3.5 h-3.5" /></li>
            <li>
              <Link href="/merchants" className="hover:text-ink transition-colors">
                Cửa hàng
              </Link>
            </li>
            <li aria-hidden><ChevronRight className="w-3.5 h-3.5" /></li>
            <li className="text-ink font-medium truncate max-w-[200px]">
              {merchant.merchantName}
            </li>
          </ol>
        </nav>

        {/* 2-column grid: ~64% left / ~32% right + gap */}
        <div className="grid grid-cols-1 gap-10 desktop:grid-cols-[1fr_380px]">

          {/* ── LEFT COLUMN (~64%) ── */}
          <div className="min-w-0">

            {/* Merchant banner / logo */}
            <FadeInView direction="up">
              <div className="relative w-full aspect-[3/1] rounded-md overflow-hidden bg-surface-soft mb-6">
                {merchant.logoUrl ? (
                  <Image
                    src={merchant.logoUrl}
                    alt={merchant.merchantName}
                    fill
                    sizes="(max-width: 1128px) 100vw, 800px"
                    className="object-contain p-8"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-display-xl text-vv-textMuted font-bold">
                      {merchant.merchantName.charAt(0)}
                    </span>
                  </div>
                )}
              </div>
            </FadeInView>

            {/* Merchant name + meta */}
            <FadeInView direction="up" delay={0.05}>
              <div className="mb-6">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-display-lg text-ink">{merchant.merchantName}</h1>
                  {merchant.isFeatured && (
                    <span className="inline-flex items-center gap-1 bg-surface-soft border border-hairline text-vv-textMuted text-badge px-2 py-0.5 rounded-sm">
                      <Star className="w-3 h-3 fill-vv-orange text-vv-orange" />
                      Nổi bật
                    </span>
                  )}
                </div>

                {merchant.category && (
                  <p className="text-body-sm text-vv-textMuted mt-1">
                    {merchant.category.categoryName}
                  </p>
                )}

                {merchant.description && (
                  <p className="text-body-md text-body mt-3 leading-relaxed">
                    {merchant.description}
                  </p>
                )}

                {/* Cashback highlight */}
                <div className="mt-4 inline-flex items-center gap-2 bg-surface-soft border border-hairline rounded-sm px-4 py-2">
                  <span className="text-title-md text-ink">
                    Hạt gạo thưởng lên đến {cashbackRate}
                  </span>
                </div>
              </div>
            </FadeInView>

            {/* Divider */}
            <hr className="border-hairline mb-6" />

            {/* Offers section */}
            {offers.length > 0 && (
              <FadeInView direction="up" delay={0.1}>
                <section className="mb-6" aria-labelledby="offers-heading">
                  <h2 id="offers-heading" className="text-display-md text-ink mb-4">
                    Ưu đãi hiện có
                  </h2>
                  <div className="flex flex-col gap-3">
                    {offers.map((offer) => (
                      <div
                        key={offer.offerId}
                        className="flex flex-col gap-1 rounded-md border border-hairline bg-canvas p-4 shadow-card"
                      >
                        <h3 className="text-title-md text-ink">{offer.offerTitle}</h3>
                        <p className="text-body-sm text-vv-orange font-medium">
                          Hoàn{' '}
                          {offer.cashbackType === 'percentage'
                            ? `${parseFloat(String(offer.cashbackRate))}%`
                            : `${parseFloat(String(offer.cashbackRate)).toLocaleString()}đ`}
                          {offer.maxCashback &&
                            ` (tối đa ${parseFloat(String(offer.maxCashback)).toLocaleString()}đ)`}
                        </p>
                        {offer.termsConditions && (
                          <p className="text-body-sm text-vv-textMuted flex items-start gap-1.5 mt-1">
                            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                            {offer.termsConditions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <hr className="border-hairline mt-6 mb-6" />
                </section>
              </FadeInView>
            )}

            {/* How it works — AmenityList */}
            <FadeInView direction="up" delay={0.15}>
              <section className="mb-6" aria-labelledby="how-heading">
                <h2 id="how-heading" className="text-display-md text-ink mb-4">
                  Cách nhận hạt gạo thưởng
                </h2>
                <AmenityList>
                  {HOW_IT_WORKS.map((step, i) => (
                    <AmenityRow
                      key={i}
                      icon={step.icon}
                      label={step.label}
                      description={step.description}
                    />
                  ))}
                </AmenityList>
              </section>
            </FadeInView>

            {/* Reviews section — only render if reviews exist */}
            {reviews.length > 0 && (
              <FadeInView direction="up" delay={0.2}>
                <hr className="border-hairline mb-6" />
                <section className="mb-6" aria-labelledby="reviews-heading">
                  <h2 id="reviews-heading" className="text-display-md text-ink mb-6">
                    Đánh giá từ người dùng
                  </h2>
                  <ReviewsCard reviews={reviews} />
                </section>
              </FadeInView>
            )}

            {/* Host card — merchant info */}
            <FadeInView direction="up" delay={0.2}>
              <hr className="border-hairline mb-6" />
              <section className="mb-6" aria-labelledby="host-heading">
                <h2 id="host-heading" className="text-display-md text-ink mb-4">
                  Về cửa hàng này
                </h2>
                <HostCard
                  avatarSrc={merchant.logoUrl}
                  avatarFallback={merchant.merchantName.charAt(0)}
                  name={merchant.merchantName}
                  badge={merchant.isFeatured ? 'Nổi bật' : undefined}
                  stat={merchant.category?.categoryName}
                  description={merchant.description}
                  ctaLabel="Truy cập cửa hàng"
                  onCta={() => {
                    if (merchant.websiteUrl) {
                      window.open(merchant.websiteUrl, '_blank', 'noopener,noreferrer');
                    }
                  }}
                />
              </section>
            </FadeInView>

          </div>

          {/* ── RIGHT COLUMN (~32%) — desktop sticky ReservationCard ── */}
          <div className="hidden desktop:block">
            <ReservationCard
              priceLine={{
                value: `Tích đến ${cashbackRate}`,
                sub: 'hạt gạo thưởng mỗi đơn hàng',
              }}
              ctaLabel="Nhận hạt gạo ngay"
              onCta={() => {
                if (merchant.websiteUrl) {
                  window.open(merchant.websiteUrl, '_blank', 'noopener,noreferrer');
                }
              }}
              helper={
                <span className="text-body-sm text-vv-textMuted">
                  Hạt gạo được cộng sau 30–90 ngày xác nhận đơn
                </span>
              }
              mode="desktop-only"
            />
          </div>

        </div>
      </div>

      {/* Mobile fixed bottom bar — ReservationCard mobile-only */}
      <ReservationCard
        priceLine={{
          value: `Tích đến ${cashbackRate}`,
          sub: 'hạt gạo thưởng',
        }}
        ctaLabel="Nhận hạt gạo"
        onCta={() => {
          if (merchant.websiteUrl) {
            window.open(merchant.websiteUrl, '_blank', 'noopener,noreferrer');
          }
        }}
        mode="mobile-only"
      />
    </div>
  );
}
