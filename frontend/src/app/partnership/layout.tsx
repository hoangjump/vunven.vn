import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đối Tác Liên Kết - Hợp Tác Cùng Vun Vén',
  description: 'Trở thành đối tác liên kết của Vun Vén. Hợp tác cùng phát triển, chia sẻ hoa hồng từ chương trình affiliate. Dành cho blogger, KOL, content creator.',
  keywords: [
    'đối tác Vun Vén',
    'hợp tác affiliate',
    'partnership cashback',
    'liên kết tiếp thị',
    'hợp tác blogger KOL',
  ],
  openGraph: {
    title: 'Đối Tác Liên Kết - Hợp Tác Kinh Doanh | Vun Vén',
    description: 'Hợp tác cùng Vun Vén. Chia sẻ hoa hồng từ chương trình affiliate.',
    url: 'https://vunven.vn/partnership',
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
    canonical: 'https://vunven.vn/partnership',
  },
};

export default function PartnershipLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
