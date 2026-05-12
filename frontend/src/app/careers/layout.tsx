import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Tuyển Dụng - Cơ Hội Nghề Nghiệp Tại Vun Vén',
  description: 'Gia nhập đội ngũ Vun Vén — nền tảng hạt gạo thưởng mua sắm online đang phát triển nhanh nhất Việt Nam. Tuyển dụng Developer, Marketing, Content Creator.',
  keywords: [
    'tuyển dụng Vun Vén',
    'việc làm startup',
    'tuyển developer',
    'tuyển marketing',
    'cơ hội nghề nghiệp fintech',
    'careers vunven',
  ],
  openGraph: {
    title: 'Tuyển Dụng - Cơ Hội Nghề Nghiệp | Vun Vén',
    description: 'Gia nhập đội ngũ Vun Vén. Tuyển Developer, Marketing, Content Creator.',
    url: 'https://vunven.vn/careers',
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
    canonical: 'https://vunven.vn/careers',
  },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Tuyển dụng', url: '/careers' }]} />
      {children}
    </>
  );
}
