import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Liên Hệ Hỗ Trợ - Vun Vén | Hoàn Tiền Mua Sắm Online',
  description: 'Liên hệ đội ngũ hỗ trợ Vun Vén qua Telegram, Facebook hoặc email. Chúng tôi sẵn sàng giải đáp mọi thắc mắc về hạt gạo thưởng, đổi thưởng, tài khoản.',
  keywords: [
    'liên hệ Vun Vén',
    'hỗ trợ hạt gạo thưởng',
    'liên hệ cashback',
    'hỗ trợ khách hàng vunven',
    'telegram Vun Vén',
  ],
  openGraph: {
    title: 'Liên Hệ Hỗ Trợ | Vun Vén',
    description: 'Liên hệ đội ngũ hỗ trợ Vun Vén. Sẵn sàng giải đáp 24/7.',
    url: 'https://vunven.vn/contact',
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
    canonical: 'https://vunven.vn/contact',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Liên hệ', url: '/contact' }]} />
      {children}
    </>
  );
}
