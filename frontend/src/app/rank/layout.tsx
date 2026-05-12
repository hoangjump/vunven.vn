import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Hạng Thành Viên — Ưu Đãi Theo Cấp Bậc | Vun Vén',
  description:
    'Khám phá hệ thống hạng thành viên Vun Vén — càng mua sắm nhiều, hạng càng cao, hạt gạo thưởng càng lớn. Từ Đồng đến Kim Cương.',
  keywords: [
    'hạng thành viên', 'Vun Vén rank', 'cashback rank',
    'ưu đãi thành viên', 'hạt gạo thưởng vip',
  ],
  openGraph: {
    title: 'Hạng Thành Viên | Vun Vén',
    description: 'Càng mua sắm nhiều, hạng càng cao, hạt gạo thưởng càng lớn!',
    url: 'https://vunven.vn/rank',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén — Hạng thành viên',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/rank',
  },
};

export default function RankLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Hạng thành viên', url: '/rank' }]} />
      {children}
    </>
  );
}
