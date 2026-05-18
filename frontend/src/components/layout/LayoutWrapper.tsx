'use client';

import { usePathname } from 'next/navigation';
import { Header, Footer, MobileBottomNav } from '@/components/layout';
import { AdminAnnouncementBubble } from '@/components/AdminAnnouncementBubble';
import { AuthModal } from '@/components/auth';

// Các trang không hiển thị Header/Footer
const NO_LAYOUT_PATHS = ['/403', '/404', '/500', '/s/', '/partner-tool'];

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Check nếu path nằm trong danh sách không cần layout
  const hideLayout = NO_LAYOUT_PATHS.some(path => pathname?.startsWith(path));

  if (hideLayout) {
    return <>{children}</>;
  }

  return (
    <div 
      className="flex flex-col min-h-screen overflow-x-hidden"
      style={{ 
        // Fix iOS Safari 100vh issue
        minHeight: '-webkit-fill-available',
      }}
    >
      <Header />
      {/* 
        Mobile: padding bottom for bottom nav + safe area
        Desktop (md+): no extra padding needed
      */}
      <main className="flex-grow pb-[calc(60px+env(safe-area-inset-bottom,0px))] md:pb-0">
        {children}
      </main>
      <Footer className="hidden md:block" />
      <MobileBottomNav />
      <AdminAnnouncementBubble />
      <AuthModal />
    </div>
  );
}
