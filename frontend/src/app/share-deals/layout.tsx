import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Chia Sẻ Deal Hot - Deal Shopee, Lazada Giá Tốt Nhất | Vun Vén',
  description: 'Chia sẻ và khám phá deal hot, giá tốt nhất từ Shopee, Lazada, TikTok Shop. Cộng đồng cùng săn deal, mua qua Vun Vén nhận thêm hạt gạo thưởng!',
  keywords: [
    'chia sẻ deal hot',
    'deal shopee giá tốt',
    'deal lazada hôm nay',
    'share deal mua sắm',
    'deal giảm giá sốc',
    'săn deal shopee',
    'Vun Vén share deals',
  ],
  openGraph: {
    title: 'Chia Sẻ Deal Hot - Giá Tốt Nhất Hôm Nay | Vun Vén',
    description: 'Khám phá deal hot giá tốt từ Shopee, Lazada + hạt gạo thưởng thêm qua Vun Vén.',
    url: 'https://vunven.vn/share-deals',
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
  alternates: {
    canonical: 'https://vunven.vn/share-deals',
  },
};

export default function ShareDealsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Chia sẻ deal', url: '/share-deals' }]} />
      {children}
    </>
  );
}
