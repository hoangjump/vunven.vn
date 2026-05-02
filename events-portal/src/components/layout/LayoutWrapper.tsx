'use client';

import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';

const NO_LAYOUT_PATHS = ['/403', '/404', '/500'];

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  const hideLayout = NO_LAYOUT_PATHS.some(path => pathname?.startsWith(path));

  if (hideLayout) {
    return <>{children}</>;
  }

  return (
    <div 
      className="flex flex-col min-h-screen overflow-x-hidden"
      style={{ minHeight: '-webkit-fill-available' }}
    >
      <Header />
      <main className="flex-grow pb-[calc(60px+env(safe-area-inset-bottom,0px))] md:pb-0">
        <div className="container mx-auto px-4 py-6">
          {children}
        </div>
      </main>
      <Footer className="hidden md:block" />
      <MobileBottomNav />
    </div>
  );
}
