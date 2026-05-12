import { Metadata } from 'next';
import MerchantsPageClient from './MerchantsPageClient';

export const metadata: Metadata = {
  title: 'Tạo Link Hoàn Tiền - Shopee, Lazada, TikTok Shop | Vun Vén',
  description: 'Tạo link nhận hạt gạo mua sắm từ Shopee, Lazada, TikTok Shop. Chia sẻ link và nhận lại 60-90% hoa hồng. Dán link sản phẩm và nhận hạt gạo thưởng ngay!',
  keywords: [
    'tạo link nhận hạt gạo',
    'link affiliate shopee',
    'cashback shopee',
    'hạt gạo thưởng lazada',
    'hạt gạo thưởng tiktok shop',
    'kiếm tiền online',
    'Vun Vén',
    'vunven.vn',
  ],
  openGraph: {
    title: 'Tạo Link Hoàn Tiền - Shopee, Lazada, TikTok Shop | Vun Vén',
    description: 'Dán link sản phẩm, nhận hạt gạo thưởng lên đến 90% hoa hồng. Hỗ trợ Shopee, Lazada, TikTok Shop.',
    url: 'https://vunven.vn/merchants',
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
    title: 'Tạo Link Hoàn Tiền - Shopee, Lazada, TikTok Shop',
    description: 'Dán link sản phẩm, nhận hạt gạo thưởng lên đến 90% hoa hồng',
    images: ['https://vunven.vn/og-image.svg?v=20260503'],
  },
  alternates: {
    canonical: 'https://vunven.vn/merchants',
  },
};

export default function MerchantsPage() {
  return <MerchantsPageClient />;
}
