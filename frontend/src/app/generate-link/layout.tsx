import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tạo Link Nhận Hạt Gạo - Dán Link Shopee, Lazada | Vun Vén',
  description: 'Dán link sản phẩm Shopee, Lazada, TikTok Shop để tạo link nhận hạt gạo. Mua qua link nhận hạt gạo để nhận lại đến 30% giá trị đơn hàng. Nhanh chóng, miễn phí!',
  keywords: [
    'tạo link nhận hạt gạo',
    'dán link shopee hạt gạo thưởng',
    'link affiliate shopee',
    'tạo link cashback',
    'hạt gạo thưởng qua link',
    'link nhận hạt gạo lazada',
    'dán link nhận tiền',
    'Vun Vén generate link',
  ],
  openGraph: {
    title: 'Tạo Link Nhận Hạt Gạo - Dán Link Mua Sắm | Vun Vén',
    description: 'Dán link sản phẩm Shopee, Lazada để nhận hạt gạo thưởng đến 30% giá trị đơn hàng.',
    url: 'https://vunven.vn/generate-link',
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
    canonical: 'https://vunven.vn/generate-link',
  },
};

export default function GenerateLinkLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
