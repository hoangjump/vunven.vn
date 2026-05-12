import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cộng Đồng Vun Vén - Chia Sẻ Deal, Mẹo Mua Sắm Tiết Kiệm',
  description: 'Tham gia cộng đồng Vun Vén — nơi chia sẻ deal hot, mẹo mua sắm tiết kiệm, kinh nghiệm hạt gạo thưởng Shopee, Lazada. Kết nối cùng hàng ngàn thành viên!',
  keywords: [
    'cộng đồng mua sắm',
    'chia sẻ deal hot',
    'mẹo mua sắm tiết kiệm',
    'cộng đồng hạt gạo thưởng',
    'deal shopee hôm nay',
    'Vun Vén community',
    'săn sale shopee',
  ],
  openGraph: {
    title: 'Cộng Đồng Vun Vén - Chia Sẻ Deal & Mẹo Mua Sắm',
    description: 'Tham gia cộng đồng chia sẻ deal hot, mẹo tiết kiệm cùng hàng ngàn thành viên.',
    url: 'https://vunven.vn/community',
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
    canonical: 'https://vunven.vn/community',
  },
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
