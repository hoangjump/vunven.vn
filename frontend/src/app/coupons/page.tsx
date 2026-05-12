import { Metadata } from 'next';
import CouponsPageClient from './CouponsPageClient';

export const metadata: Metadata = {
  title: 'Mã Giảm Giá Hot - Voucher Shopee, Lazada, Tiki | Vun Vén',
  description: 'Tổng hợp mã giảm giá, voucher hot nhất từ Shopee, Lazada, Tiki. Cập nhật liên tục, săn deal thông minh, tiết kiệm tối đa khi mua sắm online.',
  keywords: [
    'mã giảm giá',
    'voucher shopee',
    'mã khuyến mãi',
    'coupon lazada',
    'voucher tiki',
    'deal hot',
    'Vun Vén',
    'vunven.vn',
  ],
  openGraph: {
    title: 'Mã Giảm Giá Hot - Voucher Shopee, Lazada, Tiki | Vun Vén',
    description: 'Tổng hợp mã giảm giá, voucher hot nhất. Cập nhật liên tục, tiết kiệm tối đa khi mua sắm online.',
    url: 'https://vunven.vn/coupons',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mã Giảm Giá Hot - Voucher Shopee, Lazada, Tiki',
    description: 'Tổng hợp mã giảm giá, voucher hot nhất. Tiết kiệm tối đa!',
    images: ['https://vunven.vn/og-image.svg?v=20260503'],
  },
  alternates: {
    canonical: 'https://vunven.vn/coupons',
  },
};

export default function CouponsPage() {
  return <CouponsPageClient />;
}
