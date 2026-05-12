import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Nhập Đơn Hoàn Tiền — Khai Báo Đơn Hàng | Vun Vén',
  description:
    'Nhập mã đơn hàng để khai báo hạt gạo thưởng. Nếu đơn chưa được ghi nhận tự động, bạn có thể nhập thủ công tại đây.',
  keywords: [
    'nhập đơn tích hạt gạo', 'khai báo đơn hàng', 'order claim',
    'hạt gạo thưởng thủ công', 'Vun Vén nhập đơn',
  ],
  openGraph: {
    title: 'Nhập Đơn Hoàn Tiền | Vun Vén',
    description: 'Nhập mã đơn hàng để khai báo hạt gạo thưởng thủ công.',
    url: 'https://vunven.vn/nhap-don',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén — Nhập đơn tích hạt gạo',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/nhap-don',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function NhapDonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Nhập đơn tích hạt gạo', url: '/nhap-don' }]} />
      {children}
    </>
  );
}
