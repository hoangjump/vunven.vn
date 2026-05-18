'use client';

import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  User,
  Wallet,
  LogOut,
  Settings,
  History,
  Gift,
  ChevronDown,
  Trophy,
  Coins,
  ArrowLeft,
  FolderOpen,
  Shield,
  LifeBuoy,
  Ticket,
  Sprout,
  Target,
  BookOpen,
} from 'lucide-react';
import { coinsService, CoinBalance } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

/**
 * Header — Airbnb-style top-nav rebuild.
 *
 * Layout: Logo (left) | 3 product tabs (center) | right cluster
 *  Tablet+ height: 80px. Mobile: 64px.
 *  Sticky with single shadow tier toggle on scroll > 10px.
 *
 * Product tabs:
 *  - "Nhận hạt gạo" → /merchants
 *  - "Hũ mục tiêu"  → /rewards
 *  - "Cẩm nang"     → /blog
 *
 * Right cluster:
 *  - Unauth: button-tertiary "Đăng nhập" + button-secondary "Đăng ký"
 *  - Auth: CoinChip (compact balance pill) + UserAvatarMenu (dropdown)
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 TopNav
 */

interface ProductTab {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matches: (pathname: string) => boolean;
}

const productTabs: ProductTab[] = [
  {
    label: 'Deal hời 1K',
    href: '/deals/1k',
    icon: Sprout,
    matches: (p) => p.startsWith('/deals') || p === '/merchants' || p.startsWith('/merchants/') || p.startsWith('/categories') || p.startsWith('/coupons') || p.startsWith('/c/'),
  },
  {
    label: 'Hũ mục tiêu',
    href: '/rewards',
    icon: Target,
    matches: (p) => p === '/rewards' || p.startsWith('/rewards/') || p === '/dashboard' || p === '/transactions' || p === '/withdraw',
  },
  {
    label: 'Cẩm nang',
    href: '/blog',
    icon: BookOpen,
    matches: (p) => p === '/blog' || p.startsWith('/blog/') || p === '/how-it-works' || p === '/guide' || p === '/faq',
  },
];

const MAIN_PAGES = new Set(['/', '/coupons', '/dashboard', '/community', '/profile', '/login', '/register']);

export function Header() {
  const { user, isAuthenticated, logout, refreshUser, openAuthModal } = useAuthStore();
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Auto refresh user data + poll coin balance (preserve existing logic)
  useEffect(() => {
    if (isAuthenticated) {
      refreshUser();
      coinsService.getBalance().then(setCoinBalance).catch(console.error);
      const interval = setInterval(() => {
        coinsService.getBalance().then(setCoinBalance).catch(console.error);
      }, 20000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, refreshUser]);

  // Detect scroll for shadow toggle
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isMainPage = MAIN_PAGES.has(pathname);
  const showBackButton = !isMainPage;

  const handleBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 2) {
      router.back();
    } else {
      router.push('/');
    }
  }, [router]);

  return (
    <header
      role="banner"
      className={cn(
        'sticky top-0 z-50 w-full border-b border-hairline bg-canvas/95 backdrop-blur-xl',
        'transition-shadow duration-200',
        isScrolled ? 'shadow-card' : 'shadow-flat',
      )}
      style={{ WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}
    >
      <div className="container mx-auto grid h-16 grid-cols-[auto_1fr_auto] items-center gap-3 px-3 tablet:h-20 tablet:gap-7 tablet:px-6 desktop:gap-9">
        {/* Left: Back button (mobile only) + Logo */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {showBackButton && (
            <button
              onClick={handleBack}
              className={cn(
                'flex tablet:hidden h-10 w-10 -ml-2 items-center justify-center rounded-full text-ink',
                'hover:bg-surface-soft active:bg-surface-strong transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink',
              )}
              aria-label="Quay lại"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <Link href="/" aria-label="Vun Vén — về trang chủ" className="flex items-center">
            <div className="h-9 w-[122px] tablet:h-10 tablet:w-[142px] overflow-hidden">
              <img
                src="/vunven.svg?v=20260501"
                alt="Vun Vén — Hạt gạo thưởng mua sắm online"
                width={150}
                height={44}
                className="block h-[190%] tablet:h-[198%] max-w-none select-none pointer-events-none"
                style={{ transform: 'translate(-9%, -21%)' }}
                {...({ fetchpriority: 'high' } as object)}
              />
            </div>
          </Link>
        </div>

        {/* Center: 3 product tabs (tablet+) */}
        <nav
          role="navigation"
          aria-label="Điều hướng chính"
          className="hidden tablet:flex items-center justify-center gap-1 desktop:gap-2"
        >
          {productTabs.map((tab) => {
            const active = tab.matches(pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 text-nav-link transition-colors',
                  'border-b-2',
                  active
                    ? 'border-ink text-ink'
                    : 'border-transparent text-vv-textMuted hover:text-ink',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Spacer for mobile (no center content) */}
        <div className="tablet:hidden" />

        {/* Right cluster */}
        <div className="flex items-center justify-end gap-1.5 tablet:gap-2">
          {isAuthenticated && user ? (
            <>
              {/* Coin chip — desktop full text */}
              <Link href="/dashboard" className="hidden sm:flex">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 gap-1.5 rounded-full bg-surface-soft px-3.5 text-ink hover:bg-surface-strong"
                >
                  <Coins className="h-4 w-4 text-vv-orange" aria-hidden />
                  <span className="font-semibold">
                    {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')} hạt gạo
                  </span>
                </Button>
              </Link>

              {/* Coin chip — mobile compact */}
              <Link href="/dashboard" className="sm:hidden flex items-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 px-2.5 h-8 rounded-full bg-surface-soft hover:bg-surface-strong"
                >
                  <Coins className="h-3.5 w-3.5 text-vv-orange" aria-hidden />
                  <span className="font-semibold text-ink text-xs leading-none">
                    {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')}
                  </span>
                </Button>
              </Link>

              {/* User dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 tablet:gap-2 rounded-full p-1 tablet:px-2 h-9 tablet:h-10 hover:bg-surface-soft"
                  >
                    <Avatar className="h-8 w-8 border-2 border-vv-orange/30">
                      <AvatarImage
                        src={
                          user.avatar ||
                          `https://www.gravatar.com/avatar/${encodeURIComponent(
                            user.email?.toLowerCase().trim() || '',
                          )}?s=80&d=identicon`
                        }
                        alt={user.fullName || 'User'}
                      />
                      <AvatarFallback className="bg-vv-orange text-on-primary text-sm">
                        {user.fullName?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline-block max-w-[100px] truncate text-body-sm font-medium text-ink">
                      {user.fullName || 'User'}
                    </span>
                    <ChevronDown className="hidden sm:block h-4 w-4 text-vv-textMuted" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-56 rounded-md border border-hairline bg-canvas shadow-card"
                >
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-body-sm font-medium leading-none text-ink">
                        {user.fullName}
                      </p>
                      <p className="text-caption-sm leading-none text-vv-textMuted">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="cursor-pointer">
                        <User />
                        Tổng quan hạt gạo
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/transactions" className="cursor-pointer">
                        <History />
                        Lịch sử nhận gạo
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/rewards" className="cursor-pointer">
                        <Wallet />
                        Hũ mục tiêu
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/referral" className="cursor-pointer">
                        <Gift />
                        Giới thiệu bạn bè
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/saved" className="cursor-pointer">
                        <FolderOpen />
                        Bộ sưu tập
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/rank" className="cursor-pointer">
                        <Trophy />
                        Cấp bậc thành viên
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/platform-coupons" className="cursor-pointer">
                        <Ticket />
                        Mã giảm giá
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/support/tickets" className="cursor-pointer">
                        <LifeBuoy />
                        Yêu cầu hỗ trợ
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className="cursor-pointer">
                        <Shield />
                        Bảo mật & Thông báo
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="cursor-pointer">
                        <Settings />
                        Cài đặt tài khoản
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={() => logout()}
                  >
                    <LogOut />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <button onClick={() => openAuthModal('login')}>
                <Button variant="tertiary" size="sm" className="h-10 px-4 text-button-sm">
                  Đăng nhập
                </Button>
              </button>
              <button onClick={() => openAuthModal('register')} className="hidden sm:block">
                <Button variant="primary" size="sm" className="h-10 px-5 rounded-sm text-button-sm">
                  Đăng ký
                </Button>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
