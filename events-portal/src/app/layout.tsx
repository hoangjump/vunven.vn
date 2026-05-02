import type { Metadata } from 'next';
import { CmsProvider } from '@/providers/CmsProvider';
import { LayoutWrapper } from '@/components/layout';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Sự kiện & Minigame | VunVen',
    template: '%s | Vun Vén Events',
  },
  description: 'Tham gia sự kiện, chơi minigame, nhận hạt gạo thưởng miễn phí tại VunVen',
  icons: {
    icon: '/fav.svg',
    shortcut: '/fav.svg',
    apple: '/fav.svg',
  },
  metadataBase: new URL('https://events.vunven.vn'),
  openGraph: {
    title: 'Sự kiện & Minigame | VunVen',
    description: 'Chơi game nhận hạt gạo, đổi quà hấp dẫn tại VunVen',
    url: 'https://events.vunven.vn',
    siteName: 'Vun Vén Events',
    locale: 'vi_VN',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        <CmsProvider>
          <LayoutWrapper>{children}</LayoutWrapper>
        </CmsProvider>
      </body>
    </html>
  );
}
