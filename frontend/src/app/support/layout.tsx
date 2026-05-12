import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hỗ Trợ Khách Hàng - Giải Đáp Thắc Mắc | Vun Vén',
  description: 'Trung tâm hỗ trợ khách hàng Vun Vén. Giải đáp thắc mắc về hạt gạo thưởng, đổi thưởng, tài khoản, đơn hàng. Liên hệ qua Telegram, Facebook hoặc email.',
  keywords: [
    'hỗ trợ Vun Vén',
    'trung tâm hỗ trợ cashback',
    'giải đáp hạt gạo thưởng',
    'hỗ trợ đổi thưởng',
    'vunven support',
  ],
  openGraph: {
    title: 'Hỗ Trợ Khách Hàng | Vun Vén',
    description: 'Trung tâm hỗ trợ khách hàng. Giải đáp mọi thắc mắc về hạt gạo thưởng.',
    url: 'https://vunven.vn/support',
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
    canonical: 'https://vunven.vn/support',
  },
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
