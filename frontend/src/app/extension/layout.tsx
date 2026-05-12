import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Extension Chrome Vun Vén - Tự Động Hoàn Tiền Khi Mua Sắm',
  description: 'Cài extension Vun Vén cho Chrome — tự động nhận hạt gạo thưởng khi mua sắm trên Shopee, Lazada, TikTok Shop. Không cần dán link, tiện lợi và nhanh chóng!',
  keywords: [
    'extension hạt gạo thưởng chrome',
    'tiện ích hạt gạo thưởng shopee',
    'chrome extension cashback',
    'tự động hạt gạo thưởng',
    'extension Vun Vén',
    'tiện ích mua sắm tiết kiệm',
    'plugin cashback shopee',
  ],
  openGraph: {
    title: 'Extension Chrome - Tự Động Hoàn Tiền | Vun Vén',
    description: 'Cài extension Chrome. Tự động nhận hạt gạo thưởng khi mua sắm Shopee, Lazada.',
    url: 'https://vunven.vn/extension',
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
    canonical: 'https://vunven.vn/extension',
  },
};

export default function ExtensionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
