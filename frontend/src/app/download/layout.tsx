import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tải App Vun Vén - Hoàn Tiền Mua Sắm iOS & Android',
  description: 'Tải app Vun Vén miễn phí trên iOS (App Store) và Android (Google Play). Nhận hạt gạo mọi lúc mọi nơi khi mua sắm Shopee, Lazada, TikTok Shop.',
  keywords: [
    'tải app hạt gạo thưởng',
    'app cashback shopee',
    'app Vun Vén ios',
    'app Vun Vén android',
    'ứng dụng hạt gạo thưởng mua sắm',
    'download vunven',
    'app hạt gạo thưởng uy tín',
  ],
  openGraph: {
    title: 'Tải App Vun Vén - iOS & Android | Hoàn Tiền Mua Sắm',
    description: 'Tải app miễn phí. Nhận hạt gạo mọi lúc mọi nơi khi mua sắm online.',
    url: 'https://vunven.vn/download',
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
    canonical: 'https://vunven.vn/download',
  },
};

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
