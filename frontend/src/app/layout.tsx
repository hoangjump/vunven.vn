import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Providers } from '@/components/Providers';
import { LayoutWrapper } from '@/components/layout/LayoutWrapper';
import { ToastProvider } from '@/components/Toast';
import GoogleAnalytics from '@/components/seo/GoogleAnalytics';
import WebVitals from '@/components/seo/WebVitals';
import BfcacheHandler from '@/components/seo/BfcacheHandler';
import SpeculationRules from '@/components/seo/SpeculationRules';
import { MaintenanceGuard } from '@/components/MaintenanceGuard';
import '@/styles/globals.css';

const googleSans = localFont({
  src: [
    { path: '../fonts/google-sans-normal.woff2', style: 'normal' },
  ],
  variable: '--font-google-sans',
  display: 'swap',
});

const BASE_URL = 'https://vunven.vn';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#b76332',
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: 'Vun Vén (vunven.vn) - Tích Hạt Gạo Khi Mua Sắm Online',
    template: '%s | Vun Vén',
  },
  description:
    'Tích hạt gạo thưởng khi mua sắm tại Shopee, Lazada, Tiki và các cửa hàng đối tác. Dán link, mua sắm và theo dõi hạt gạo trong tài khoản.',
  keywords: [
    'Vun Vén',
    'vunven',
    'vunven.vn',
    'vun ven',
    'hạt gạo thưởng',
    'hạt gạo thưởng mua sắm',
    'mua sắm online',
    'hạt gạo shopee',
    'hạt gạo lazada',
    'hạt gạo tiktok shop',
    'app hạt gạo thưởng',
    'nền tảng hạt gạo thưởng',
    'mã giảm giá',
    'voucher shopee',
  ],
  authors: [{ name: 'Vun Vén', url: BASE_URL }],
  creator: 'Vun Vén',
  publisher: 'Vun Vén',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico?v=20260503', type: 'image/x-icon', sizes: 'any' },
      { url: '/vunven_ico.svg?v=20260503', type: 'image/svg+xml' },
      { url: '/favicon-32.png?v=20260503', type: 'image/png', sizes: '32x32' },
    ],
    shortcut: '/favicon.ico?v=20260503',
    apple: '/apple-touch-icon.png?v=20260503',
  },
  manifest: '/manifest.json',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: BASE_URL,
    siteName: 'Vun Vén',
    title: 'Vun Vén - Hạt gạo thưởng mua sắm online',
    description: 'Nhận hạt gạo đến 30% khi mua sắm tại Shopee, Lazada, Tiki và 1000+ cửa hàng online.',
    images: [
      {
        url: `${BASE_URL}/og-image.svg?v=20260503`,
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
        type: 'image/svg+xml',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vun Vén - Hạt gạo thưởng mua sắm online',
    description: 'Nhận hạt gạo đến 30% khi mua sắm tại Shopee, Lazada, Tiki.',
    images: [`${BASE_URL}/og-image.svg?v=20260503`],
    creator: '@vunven',
  },
  alternates: {
    canonical: BASE_URL,
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
  },
  category: 'shopping',
  other: {
    'fb:app_id': process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || '',
  },
};

// JSON-LD Structured Data
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${BASE_URL}/#organization`,
      name: 'Vun Vén',
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/vunven.svg?v=20260501`,
        width: 200,
        height: 60,
      },
      sameAs: [
        'https://www.facebook.com/vunven.vn',
        'https://t.me/vunven_vn',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'support@vunven.vn',
        contactType: 'customer service',
        availableLanguage: 'Vietnamese',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
      url: BASE_URL,
      name: 'Vun Vén',
      description: 'Nền tảng hạt gạo thưởng mua sắm online hàng đầu Việt Nam',
      publisher: {
        '@id': `${BASE_URL}/#organization`,
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${BASE_URL}/merchants?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
      inLanguage: 'vi',
    },
    {
      '@type': 'WebApplication',
      name: 'Vun Vén',
      applicationCategory: 'ShoppingApplication',
      operatingSystem: 'Web, iOS, Android',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'VND',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        ratingCount: '1250',
        bestRating: '5',
        worstRating: '1',
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="overflow-x-hidden">
      <head>
        {/* Preload critical resources */}
        <link rel="preload" href="/vunven.svg?v=20260501" as="image" type="image/svg+xml" />
        <link rel="dns-prefetch" href="https://cdn.vunven.vn" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://cdn.vunven.vn" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SpeculationRules />
      </head>
      <body className={`${googleSans.className} overflow-x-hidden`}>
        <GoogleAnalytics />
        <WebVitals />
        <BfcacheHandler />
        <Providers>
          <ToastProvider>
            <MaintenanceGuard />
            <LayoutWrapper>{children}</LayoutWrapper>
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
