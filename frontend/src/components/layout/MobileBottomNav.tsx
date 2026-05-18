'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { useEffect, useState } from 'react';
import {
  Home,
  Search,
  Bell,
  User,
  Wallet,
  Gift,
  Tag,
  MessageCircle,
  LayoutGrid,
  Percent,
  Ticket,
} from 'lucide-react';

interface NavItem {
  href: string;
  icon: React.ReactNode;
  activeIcon: React.ReactNode;
  label: string;
  requireAuth?: boolean;
}

const navItems: NavItem[] = [
  {
    href: '/',
    icon: <Home className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Home className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Trang chủ',
  },
  {
    href: '/merchants',
    icon: <Search className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Search className="h-5 w-5" strokeWidth={2.5} />,
    label: 'Mua hàng',
  },
  {
    href: '/dashboard',
    icon: <LayoutGrid className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <LayoutGrid className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Tổng quan',
    requireAuth: true,
  },
  {
    href: '/rewards',
    icon: <Gift className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Gift className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Hũ gạo',
    requireAuth: true,
  },
  {
    href: '/community',
    icon: <MessageCircle className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <MessageCircle className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Cộng đồng',
    requireAuth: true,
  },
  {
    href: '/profile',
    icon: <User className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <User className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Cá nhân',
    requireAuth: true,
  },
];

// Items cho user chưa đăng nhập
const guestNavItems: NavItem[] = [
  {
    href: '/',
    icon: <Home className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Home className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Trang chủ',
  },
  {
    href: '/merchants',
    icon: <Search className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Search className="h-5 w-5" strokeWidth={2.5} />,
    label: 'Mua hàng',
  },
  {
    href: '/coupons',
    icon: <Percent className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <Percent className="h-5 w-5" strokeWidth={2.5} />,
    label: 'Mã giảm giá',
  },
  {
    href: '/how-it-works',
    icon: <MessageCircle className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <MessageCircle className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Hướng dẫn',
  },
  {
    href: '/login',
    icon: <User className="h-5 w-5" strokeWidth={1.5} />,
    activeIcon: <User className="h-5 w-5" fill="currentColor" strokeWidth={2} />,
    label: 'Đăng nhập',
  },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStore();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const items = isAuthenticated ? navItems : guestNavItems;

  // Hide on scroll down, show on scroll up (like iOS Safari)
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDiff = currentScrollY - lastScrollY;
      
      // Only trigger if scrolled more than 10px
      if (Math.abs(scrollDiff) > 10) {
        if (scrollDiff > 0 && currentScrollY > 100) {
          // Scrolling down & not at top
          setIsVisible(false);
        } else {
          // Scrolling up
          setIsVisible(true);
        }
        setLastScrollY(currentScrollY);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Không hiện bottom nav trên một số trang
  const hiddenPaths = ['/login', '/register'];
  if (hiddenPaths.some(p => pathname.startsWith(p))) {
    return null;
  }

  // Haptic feedback (if supported)
  const triggerHaptic = () => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }
  };

  return (
    <AnimatePresence>
      <motion.nav 
        initial={{ y: 0 }}
        animate={{ y: isVisible ? 0 : 100 }}
        transition={{ 
          type: "spring", 
          stiffness: 300, 
          damping: 30,
          mass: 0.8
        }}
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-hairline-soft bg-canvas/92 shadow-card backdrop-blur-xl tablet:hidden [body[data-has-reservation-bar]_&]:hidden"
        style={{ 
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <div 
          className="flex items-center justify-around px-1" 
          style={{ 
            height: 'calc(56px + env(safe-area-inset-bottom, 0px))',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)' 
          }}
        >
          {items.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== '/' && pathname.startsWith(item.href));
            
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={triggerHaptic}
                className="relative flex flex-col items-center justify-center flex-1 touch-feedback"
                style={{ 
                  minHeight: '44px',
                  minWidth: '44px',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <motion.div
                  className={`flex flex-col items-center justify-center gap-0.5 transition-colors duration-200 ${
                    isActive ? 'text-vv-orange' : 'text-vv-textMutedSoft'
                  }`}
                  whileTap={{ scale: 0.85 }}
                  transition={{ type: "spring", stiffness: 400, damping: 17 }}
                >
                  {/* Icon container with animated background */}
                  <motion.div 
                    className="relative p-1.5 rounded-xl"
                    animate={{
                      backgroundColor: isActive ? 'rgba(244, 123, 32, 0.12)' : 'transparent',
                    }}
                    transition={{ duration: 0.2 }}
                  >
                    <motion.div
                      animate={{ 
                        scale: isActive ? 1.1 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    >
                      {isActive ? item.activeIcon : item.icon}
                    </motion.div>
                    
                    {/* Active indicator dot */}
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-vv-orange"
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                  
                  <span className={`text-[10px] leading-tight ${
                    isActive ? 'font-semibold text-vv-orange' : 'font-medium text-vv-textMuted'
                  }`}>
                    {item.label}
                  </span>
                </motion.div>
              </Link>
            );
          })}
        </div>
      </motion.nav>
    </AnimatePresence>
  );
}

export default MobileBottomNav;
