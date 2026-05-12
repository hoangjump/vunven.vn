import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Thông Báo Mới Nhất - Cập Nhật Từ Vun Vén',
  description: 'Xem thông báo mới nhất từ Vun Vén — chương trình khuyến mãi, cập nhật tính năng, thay đổi chính sách hạt gạo thưởng và tin tức hệ thống.',
  keywords: [
    'thông báo Vun Vén',
    'cập nhật cashback',
    'tin tức hạt gạo thưởng',
    'chương trình khuyến mãi mới',
  ],
  openGraph: {
    title: 'Thông Báo Mới Nhất | Vun Vén',
    description: 'Cập nhật thông báo mới nhất về chương trình hạt gạo thưởng, khuyến mãi.',
    url: 'https://vunven.vn/announcements',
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
    canonical: 'https://vunven.vn/announcements',
  },
};

export default function AnnouncementsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
