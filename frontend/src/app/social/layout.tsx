import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kênh Thông Tin Vun Vén - Telegram, Facebook, Zalo',
  description: 'Theo dõi Vun Vén trên Telegram, Facebook, Zalo để nhận thông báo deal hot, mã giảm giá, flash sale Shopee, Lazada mỗi ngày. Không bỏ lỡ ưu đãi nào!',
  keywords: [
    'kênh deal shopee telegram',
    'group mã giảm giá facebook',
    'kênh hạt gạo thưởng',
    'deal hot mỗi ngày',
    'theo dõi Vun Vén',
    'sale shopee telegram',
    'nhóm mua sắm tiết kiệm',
  ],
  openGraph: {
    title: 'Kênh Thông Tin - Deal Hot Mỗi Ngày | Vun Vén',
    description: 'Theo dõi Vun Vén trên Telegram, Facebook để nhận deal hot mỗi ngày.',
    url: 'https://vunven.vn/social',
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
    canonical: 'https://vunven.vn/social',
  },
};

export default function SocialLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
