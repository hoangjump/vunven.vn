import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const googleSans = localFont({
  src: [{ path: '../fonts/google-sans-normal.woff2', style: 'normal' }],
  variable: '--font-google-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Vun Vén Admin',
  description: 'Admin panel for VunVen.vn',
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={googleSans.variable}>
      <body className={`${googleSans.className} antialiased`}>{children}</body>
    </html>
  );
}
