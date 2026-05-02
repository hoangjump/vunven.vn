'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { TagIcon, FireIcon, ClockIcon } from '@heroicons/react/24/outline';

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
           (url.includes('/') && url.split('/').length > 3); // Phải có path, không chỉ domain
  } catch {
    return false;
  }
};

// Helper để lấy logo URL
const getMerchantLogo = (merchant: Offer['merchant']) => {
  const name = (merchant.merchantName || '').toLowerCase();
  
  // Check mapping trước (ưu tiên cao nhất)
  for (const [key, url] of Object.entries(MERCHANT_LOGOS)) {
    if (name.includes(key)) {
      return url;
    }
  }
  
  // Nếu có logoUrl hợp lệ từ DB
  if (isValidImageUrl(merchant.logoUrl)) {
    return merchant.logoUrl;
  }
  
  // Dùng Logo.dev API
  if (merchant.websiteUrl) {
    try {
      const domain = new URL(merchant.websiteUrl).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ`;
    } catch {}
  }
  
  // Fallback - trả về null để hiển thị chữ cái đầu
  return null;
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
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Ưu đãi hạt gạo
          </h1>
          <p className="text-gray-500 text-lg">
            Khám phá các ưu đãi hạt gạo hấp dẫn từ đối tác của chúng tôi
          </p>
        </div>

        {/* Filters */}
        <div className="flex justify-center gap-3 mb-10">
          <button
            onClick={() => setFilter('all')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'all'
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/25'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <TagIcon className="w-4 h-4" />
            Tất cả
          </button>
          <button
            onClick={() => setFilter('hot')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'hot'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <FireIcon className="w-4 h-4" />
            Ưu đãi hot
          </button>
          <button
            onClick={() => setFilter('ending')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium transition-all ${
              filter === 'ending'
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <ClockIcon className="w-4 h-4" />
            Sắp hết hạn
          </button>
        </div>

        {/* Offers Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 animate-pulse">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 bg-gray-100 rounded-xl" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-100 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2 mb-3" />
                    <div className="h-6 bg-gray-100 rounded w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TagIcon className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg">Không có ưu đãi nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOffers.map((offer) => {
              const endDate = new Date(offer.endDate);
              const now = new Date();
              const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              const logoUrl = getMerchantLogo(offer.merchant);

              return (
                <Link
                  key={offer.offerId}
                  href={`/merchants/${offer.merchantId}`}
                  className="group bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-xl hover:border-primary/20 hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden border border-gray-100 group-hover:border-primary/30 transition-colors">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt={offer.merchant.merchantName}
                          className="w-10 h-10 object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const parent = e.currentTarget.parentElement;
                            if (parent && !parent.querySelector('.fallback-letter')) {
                              const fallback = document.createElement('span');
                              fallback.className = 'fallback-letter text-xl font-bold text-primary';
                              fallback.textContent = offer.merchant.merchantName.charAt(0);
                              parent.appendChild(fallback);
                            }
                          }}
                        />
                      ) : (
                        <span className="text-xl font-bold text-primary">
                          {offer.merchant.merchantName.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {offer.offerTitle}
                      </h3>
                      <p className="text-sm text-gray-500 mb-2">
                        {offer.merchant.merchantName}
                      </p>
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="inline-flex items-center bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 text-sm font-semibold px-3 py-1 rounded-full border border-green-200">
                          {offer.cashbackType === 'percentage'
                            ? `${offer.cashbackRate}% hạt gạo thưởng`
                            : `${formatCurrency(offer.cashbackRate)} hạt gạo thưởng`}
                        </span>
                        {daysLeft <= 7 && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                            <ClockIcon className="w-3 h-3" />
                            Còn {daysLeft} ngày
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
