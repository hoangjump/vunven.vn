import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tin Tức & Báo Chí - Vun Vén Trên Truyền Thông',
  description: 'Tổng hợp tin tức, bài viết báo chí về Vun Vén — nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam. Đọc các bài phỏng vấn, đánh giá và nhận xét.',
  keywords: [
    'Vun Vén báo chí',
    'vunven tin tức',
    'đánh giá app hạt gạo thưởng',
    'nền tảng cashback việt nam',
    'review Vun Vén',
  ],
  openGraph: {
    title: 'Tin Tức & Báo Chí | Vun Vén',
    description: 'Vun Vén trên truyền thông — tin tức, bài viết, đánh giá.',
    url: 'https://vunven.vn/press',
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
    canonical: 'https://vunven.vn/press',
  },
};

export default function PressLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
