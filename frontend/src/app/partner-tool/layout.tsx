import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: 'Partner Tool | VunVen',
    template: '%s',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PartnerToolLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] bg-canvas overflow-y-auto">
      {children}
    </div>
  );
}
