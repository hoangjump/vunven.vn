import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import AuthProvider from '@/components/AuthProvider';

const googleSans = localFont({
  src: [{ path: '../fonts/google-sans-normal.woff2', style: 'normal' }],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Vun Vén Staff Portal',
  description: 'Cổng nhân viên VunVen.vn',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className={googleSans.className}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
