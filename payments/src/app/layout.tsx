import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const googleSans = localFont({
  src: [{ path: "../fonts/google-sans-normal.woff2", style: "normal" }],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Thanh toán | VunVen",
  description: "Thanh toán an toàn với PayOS",
  icons: {
    icon: '/fav.svg',
    shortcut: '/fav.svg',
    apple: '/fav.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={googleSans.className}>
      <body className="antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
