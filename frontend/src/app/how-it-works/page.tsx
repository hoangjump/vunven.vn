import { Metadata } from 'next';
import HowItWorksPageClient from './HowItWorksPageClient';

export const metadata: Metadata = {
  title: 'Cách Hoạt Động - Hướng Dẫn Nhận Hoàn Tiền | Vun Vén',
  description: 'Hướng dẫn chi tiết cách nhận hạt gạo thưởng khi mua sắm qua Vun Vén. Chỉ 4 bước đơn giản: Nhấn link → Mua sắm → Ghi nhận → Nhận tiền!',
  keywords: [
    'cách nhận hạt gạo thưởng',
    'hướng dẫn cashback',
    'cách sử dụng Vun Vén',
    'hạt gạo thưởng mua sắm',
    'Vun Vén hoạt động',
    'kiếm tiền online',
  ],
  openGraph: {
    title: 'Cách Hoạt Động - Hướng Dẫn Nhận Hoàn Tiền | Vun Vén',
    description: 'Chỉ 4 bước đơn giản: Nhấn link → Mua sắm → Ghi nhận → Nhận tiền! Bắt đầu nhận hạt gạo thưởng ngay hôm nay.',
    url: 'https://vunven.vn/how-it-works',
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
    title: 'Cách Hoạt Động - Hướng Dẫn Nhận Hoàn Tiền',
    description: '4 bước đơn giản để nhận hạt gạo thưởng khi mua sắm online',
    images: ['https://vunven.vn/og-image.svg?v=20260503'],
  },
  alternates: {
    canonical: 'https://vunven.vn/how-it-works',
  },
};

export default function HowItWorksPage() {
  return <HowItWorksPageClient />;
}
