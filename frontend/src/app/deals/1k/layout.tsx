import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Flash Deal - Đồng Giá 1K, 9K, 29K Mỗi Ngày | Vun Vén',
  description: 'Săn deal đồng giá 1K, 9K, 29K từ Shopee flash sale. Cập nhật theo khung giờ, mua qua Vun Vén nhận thêm hạt gạo thưởng cashback!',
  keywords: [
    'deal 1k',
    'deal 9k',
    'deal 29k',
    'flash sale shopee',
    'deal đồng giá',
    'săn deal',
    'deal shopee hôm nay',
    'Vun Vén',
    'vunven.vn',
  ],
  openGraph: {
    title: 'Flash Deal - Đồng Giá 1K, 9K, 29K Mỗi Ngày | Vun Vén',
    description: 'Săn deal đồng giá 1K, 9K, 29K từ Shopee flash sale. Mua qua Vun Vén nhận thêm cashback!',
    url: 'https://vunven.vn/deals/1k',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
  },
  alternates: {
    canonical: 'https://vunven.vn/deals/1k',
  },
};

export default function Deal1KLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
