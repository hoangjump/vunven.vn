import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Hướng Dẫn Sử Dụng Vun Vén - Cách Nhận Hoàn Tiền Mua Sắm',
  description: 'Hướng dẫn chi tiết từng bước cách sử dụng Vun Vén để nhận hạt gạo thưởng khi mua sắm Shopee, Lazada, TikTok Shop. Dán link, tạo link nhận hạt gạo, đổi thưởng về ngân hàng.',
  keywords: [
    'hướng dẫn hạt gạo thưởng',
    'cách dùng Vun Vén',
    'hướng dẫn cashback shopee',
    'cách dán link nhận hạt gạo',
    'cách tạo link affiliate',
    'hướng dẫn đổi thưởng',
    'cách mua sắm hạt gạo thưởng',
  ],
  openGraph: {
    title: 'Hướng Dẫn Sử Dụng - Cách Nhận Hoàn Tiền | Vun Vén',
    description: 'Hướng dẫn chi tiết cách nhận hạt gạo thưởng Shopee, Lazada qua Vun Vén. Đơn giản chỉ với vài bước!',
    url: 'https://vunven.vn/guide',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
        type: 'image/svg+xml',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/guide',
  },
};

export default function GuideLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Hướng dẫn', url: '/guide' }]} />
      {children}
    </>
  );
}
