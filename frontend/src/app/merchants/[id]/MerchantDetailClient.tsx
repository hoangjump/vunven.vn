'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Merchant, CashbackOffer } from '@/types';
import { formatPercentage } from '@/lib/utils';
import {
  StarIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

// API calls
async function getMerchantDetail(id: string) {
  const response = await api.get(`/merchants/${id}`);
  return response.data.data || response.data;
}

async function getMerchantOffers(id: string) {
  const response = await api.get(`/merchants/${id}/offers`);
  return response.data.data || response.data;
}

interface MerchantDetailClientProps {
  initialMerchant?: {
    merchantName: string;
    description?: string;
    logoUrl?: string;
    commissionRate?: number;
    category?: { categoryName: string };
  } | null;
}

export default function MerchantDetailClient({ initialMerchant }: MerchantDetailClientProps) {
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Không tìm thấy cửa hàng
        </h1>
        <Link href="/merchants" className="btn-primary">
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  return (
    <div className="py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="text-sm mb-6">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="text-gray-500 hover:text-primary-600">
                Trang chủ
              </Link>
            </li>
            <li className="text-gray-400">/</li>
            <li>
              <Link
                href="/merchants"
                className="text-gray-500 hover:text-primary-600"
              >
                Cửa hàng
              </Link>
            </li>
            <li className="text-gray-400">/</li>
            <li className="text-gray-900">{merchant.merchantName}</li>
          </ol>
        </nav>

        {/* Merchant Header */}
        <div className="card p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Logo */}
            <div className="w-32 h-32 relative rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 mx-auto md:mx-0">
              {merchant.logoUrl ? (
                <Image
                  src={merchant.logoUrl}
                  alt={merchant.merchantName}
                  fill
                  sizes="128px"
                  className="object-contain p-4"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-gray-400">
                  {merchant.merchantName.charAt(0)}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-grow text-center md:text-left">
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <h1 className="text-2xl font-bold text-gray-900">
                  {merchant.merchantName}
                </h1>
                {merchant.isFeatured && (
                  <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded flex items-center gap-1">
                    <StarIcon className="w-3 h-3" />
                    Nổi bật
                  </span>
                )}
              </div>

              {merchant.category && (
                <p className="text-gray-500 mt-1">
                  {merchant.category.categoryName}
                </p>
              )}

              {merchant.description && (
                <p className="text-gray-600 mt-3">{merchant.description}</p>
              )}

              {/* Main Cashback */}
              <div className="mt-4 inline-flex items-center gap-2 bg-primary-50 text-primary-700 px-4 py-2 rounded-lg">
                <span className="font-semibold">
                  Hạt gạo thưởng lên đến {formatPercentage(merchant.commissionRate)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Offers */}
        {offers.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Ưu đãi hiện có
            </h2>
            <div className="grid gap-4">
              {offers.map((offer) => (
                <div
                  key={offer.offerId}
                  className="card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {offer.offerTitle}
                    </h3>
                    <p className="text-primary-600 font-bold mt-1">
                      Hoàn{' '}
                      {offer.cashbackType === 'percentage'
                        ? `${parseFloat(String(offer.cashbackRate))}%`
                        : `${parseFloat(String(offer.cashbackRate)).toLocaleString()}đ`}
                      {offer.maxCashback &&
                        ` (tối đa ${parseFloat(String(offer.maxCashback)).toLocaleString()}đ)`}
                    </p>
                    {offer.termsConditions && (
                      <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                        <InformationCircleIcon className="w-4 h-4" />
                        {offer.termsConditions}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="card p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Cách nhận hạt gạo thưởng
          </h2>
          <ol className="space-y-4">
            <li className="flex gap-4">
              <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                1
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">
                  Truy cập trang {merchant.merchantName}
                </h4>
                <p className="text-gray-600">
                  Mở website của {merchant.merchantName} qua link affiliate
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                2
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Mua sắm</h4>
                <p className="text-gray-600">
                  Hoàn tất đơn hàng như bình thường
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <div className="w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold flex-shrink-0">
                3
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Nhận hạt gạo</h4>
                <p className="text-gray-600">
                  Hạt gạo thưởng sẽ được cộng vào tài khoản sau 30-90 ngày
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
