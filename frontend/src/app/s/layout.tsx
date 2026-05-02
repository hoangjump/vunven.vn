import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đang chuyển hướng... | Vun Vén',
  description: 'Đang chuyển hướng đến trang đích',
};

/**
 * Layout for /s/[code] - No header/footer for clean redirect experience
 */
export default function ShortUrlLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      {children}
    </div>
  );
}
