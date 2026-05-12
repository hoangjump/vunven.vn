import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Giới Thiệu Bạn Bè Nhận 10% Hoa Hồng 30 Ngày | Vun Vén',
  description: 'Mời bạn bè dùng Vun Vén, nhận 10% hoa hồng từ mọi đơn tích hạt gạo của bạn bè — vĩnh viễn! Không giới hạn số lượng người giới thiệu. Kiếm tiền thụ động từ mua sắm.',
  keywords: [
    'giới thiệu bạn bè kiếm tiền',
    'referral cashback',
    'kiếm tiền online',
    'thu nhập thụ động',
    'hoa hồng giới thiệu',
    'mời bạn nhận tiền',
    'Vun Vén referral',
    'affiliate mua sắm',
  ],
  openGraph: {
    title: 'Giới Thiệu Bạn Bè — Nhận 10% Hoa Hồng 30 Ngày | Vun Vén',
    description: 'Mời bạn bè nhận 10% hoa hồng từ mọi đơn tích hạt gạo. Kiếm tiền thụ động không giới hạn!',
    url: 'https://vunven.vn/referral',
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
    canonical: 'https://vunven.vn/referral',
  },
};

export default function ReferralLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Giới thiệu bạn bè', url: '/referral' }]} />
      {children}
    </>
  );
}
