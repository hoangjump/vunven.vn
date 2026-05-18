'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { TagIcon, FireIcon, ClockIcon } from '@heroicons/react/24/outline';
import { PropertyCard } from '@/components/ui/property-card';
import { FadeInView } from '@/components/ui/fade-in-view';

interface Offer {
  offerId: number;
  merchantId: number;
  offerTitle: string;
  description?: string;
  cashbackRate: number;
  cashbackType: 'percentage' | 'fixed';
  maxCashback?: number;
  startDate: string;
  endDate: string;
  merchant: {
    merchantId: number;
    merchantName: string;
    logoUrl?: string;
    websiteUrl?: string;
  };
}

// Mapping logo cho các merchant phổ biến
const MERCHANT_LOGOS: Record<string, string> = {
  'shopee': 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'lazada': 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'tiki': 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'zalora': 'https://img.logo.dev/zalora.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'cellphones': 'https://img.logo.dev/cellphones.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'agoda': 'https://img.logo.dev/agoda.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'booking': 'https://img.logo.dev/booking.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'booking.com': 'https://img.logo.dev/booking.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'grabfood': 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'grab': 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'fpt shop': 'https://img.logo.dev/fptshop.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'fptshop': 'https://img.logo.dev/fptshop.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'asos': 'https://img.logo.dev/asos.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'sendo': 'https://img.logo.dev/sendo.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'dienmayxanh': 'https://img.logo.dev/dienmayxanh.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'thegioididong': 'https://img.logo.dev/thegioididong.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'uniqlo': 'https://img.logo.dev/uniqlo.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
};

// Helper validate URL hợp lệ
const isValidImageUrl = (url: string | undefined | null): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && 
           !url.includes('placeholder') &&
           (url.includes('/') && url.split('/').length > 3);
  } catch {
    return false;
  }
};

// Helper để lấy logo URL
const getMerchantLogo = (merchant: Offer['merchant']): string => {
  const name = (merchant.merchantName || '').toLowerCase();
  
  // Check mapping trước (ưu tiên cao nhất)
  for (const [key, url] of Object.entries(MERCHANT_LOGOS)) {
    if (name.includes(key)) {
      return url;
    }
  }
  
  // Nếu có logoUrl hợp lệ từ DB
  if (isValidImageUrl(merchant.logoUrl)) {
    return merchant.logoUrl!;
  }
  
  // Dùng Logo.dev API
  if (merchant.websiteUrl) {
    try {
      const domain = new URL(merchant.websiteUrl).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ`;
    } catch {
      // fall through
    }
  }
  
  // Fallback placeholder
  return `https://placehold.co/300x300/f7f7f7/222222?text=${encodeURIComponent(merchant.merchantName.charAt(0))}`;
};

export default function OffersPage() {
  const [filter, setFilter] = useState<'all' | 'hot' | 'ending'>('all');

  const { data, isLoading } = useQuery({
    queryKey: ['offers'],
    queryFn: async () => {
      const response = await api.get('/cashback/offers');
      return response.data.data;
    },
  });

  const offers: Offer[] = data?.data || [];

  const filteredOffers = offers.filter((offer) => {
    if (filter === 'hot') {
      return offer.cashbackRate >= 10;
    }
    if (filter === 'ending') {
      const endDate = new Date(offer.endDate);
      const now = new Date();
      const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return daysLeft <= 7;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Page header band */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <h1 className="text-display-xl text-ink mb-3 text-center">Ưu đãi hạt gạo</h1>
          <p className="text-vv-textMuted text-body-md text-center">
            Khám phá các ưu đãi hạt gạo hấp dẫn từ đối tác của chúng tôi
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-8">
        {/* Filters */}
        <div className="flex justify-center gap-3 mb-10">
          <button
            onClick={() => setFilter('all')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'all'
                ? 'bg-vv-orange text-on-primary shadow-card'
                : 'bg-canvas text-ink hover:bg-surface-soft border border-hairline'
            }`}
          >
            <TagIcon className="w-4 h-4" />
            Tất cả
          </button>
          <button
            onClick={() => setFilter('hot')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'hot'
                ? 'bg-vv-orange text-on-primary shadow-card'
                : 'bg-canvas text-ink hover:bg-surface-soft border border-hairline'
            }`}
          >
            <FireIcon className="w-4 h-4" />
            Ưu đãi hot
          </button>
          <button
            onClick={() => setFilter('ending')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'ending'
                ? 'bg-vv-orange text-on-primary shadow-card'
                : 'bg-canvas text-ink hover:bg-surface-soft border border-hairline'
            }`}
          >
            <ClockIcon className="w-4 h-4" />
            Sắp hết hạn
          </button>
        </div>

        {/* Offers Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-surface-soft rounded-md mb-3" />
                <div className="space-y-2">
                  <div className="h-4 bg-surface-soft rounded w-3/4" />
                  <div className="h-3 bg-surface-soft rounded w-1/2" />
                  <div className="h-3 bg-surface-soft rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-surface-soft rounded-full flex items-center justify-center mx-auto mb-4">
              <TagIcon className="w-8 h-8 text-vv-textMuted" />
            </div>
            <p className="text-vv-textMuted text-body-md">Không có ưu đãi nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-4 gap-4">
            {filteredOffers.map((offer, index) => {
              const endDate = new Date(offer.endDate);
              const now = new Date();
              const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              const logoUrl = getMerchantLogo(offer.merchant);
              const isHot = offer.cashbackRate >= 10;

              return (
                <FadeInView key={offer.offerId} delay={Math.min(index * 0.05, 0.3)}>
                  <PropertyCard
                    href={`/merchants/${offer.merchantId}`}
                    image={{ src: logoUrl, alt: offer.merchant.merchantName }}
                    logoMode
                    badge={isHot ? { label: 'HOT', variant: 'hot' } : undefined}
                    title={offer.offerTitle}
                    metaLines={[offer.merchant.merchantName]}
                    priceLine={{
                      primary: offer.cashbackType === 'percentage'
                        ? `${offer.cashbackRate}% hạt gạo`
                        : `${formatCurrency(offer.cashbackRate)} hạt gạo`,
                      secondary: daysLeft <= 7 ? `Còn ${daysLeft} ngày` : undefined,
                    }}
                    priority={index < 4}
                  />
                </FadeInView>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
