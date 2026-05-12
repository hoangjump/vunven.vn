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
  Menu,
  X,
  User,
  Wallet,
  LogOut,
  Settings,
  History,
  Gift,
  ChevronDown,
  Users,
  Trophy,
  Coins,
  Share2,
  ArrowLeft,
  FolderOpen,
  Shield,
  LifeBuoy,
  Ticket,
  Bell,
} from 'lucide-react';
import { coinsService, CoinBalance } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

export function Header() {
  const { user, isAuthenticated, logout, refreshUser } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Auto refresh user data on mount to get latest avatar
  useEffect(() => {
    if (isAuthenticated) {
      refreshUser();
      // Fetch coin balance
      coinsService.getBalance().then(setCoinBalance).catch(console.error);
      // Poll balance every 20s to catch admin approve/reject in near real-time
      const interval = setInterval(() => {
        coinsService.getBalance().then(setCoinBalance).catch(console.error);
      }, 20000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, refreshUser]);

  // Detect scroll for header shadow
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Check if we should show back button (not on main pages)
  const mainPages = ['/', '/coupons', '/dashboard', '/community', '/profile', '/login', '/register'];
  const isMainPage = mainPages.some(p => pathname === p);
  const showBackButton = !isMainPage;

  const handleBack = useCallback(() => {
    if (window.history.length > 2) {
      router.back();
    } else {
      router.push('/');
    }
  }, [router]);

  const navigation = [
    { name: 'Nhận hạt gạo', href: '/merchants' },
    { name: 'Hũ mục tiêu', href: '/rewards' },
    { name: 'Deal mùa mới', href: 'https://vunven.vn/deals/1k', badge: 'HOT' },
    { name: 'Cẩm nang', href: '/blog' },
  ];

  return (
    <header 
      className={cn(
        "sticky top-0 z-50 w-full border-b border-vv-border bg-vv-rice/95 backdrop-blur-md overflow-hidden transition-shadow duration-200",
        isScrolled ? "shadow-[0_12px_30px_rgba(45,33,24,0.10)]" : "shadow-[0_2px_10px_rgba(45,33,24,0.05)]"
      )}
      style={{ 
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      <div className="container mx-auto flex h-16 items-center gap-2 px-3 md:grid md:h-[76px] md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:gap-7 md:px-6 xl:gap-9">
        {/* Mobile: Back button + Logo */}
        <div className="flex items-center gap-1 flex-shrink-0 md:hidden">
          {showBackButton && (
            <button
              onClick={handleBack}
              className="p-2 -ml-2 rounded-full text-vv-soil hover:bg-vv-cream active:bg-[#f3e3d4] transition-colors touch-feedback"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <Link href="/" className="flex items-center">
            <div className="h-9 w-[122px] overflow-hidden">
              <img
                src="/vunven.svg?v=20260501"
                alt="Vun Vén - Hạt gạo thưởng mua sắm online"
                width={136}
                height={40}
                className="block h-[190%] max-w-none select-none pointer-events-none"
                style={{ transform: 'translate(-9%, -21%)' }}
              />
            </div>
          </Link>
        </div>

        {/* Desktop: Logo */}
        <Link href="/" className="hidden md:flex items-center space-x-2 flex-shrink-0 md:justify-self-start">
          <div className="h-10 w-[142px] overflow-hidden">
            <img
              src="/vunven.svg?v=20260501"
              alt="Vun Vén - Hạt gạo thưởng mua sắm online"
              width={150}
              height={44}
              className="block h-[198%] max-w-none select-none pointer-events-none"
              style={{ transform: 'translate(-8%, -20%)' }}
              fetchPriority="high"
            />
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden min-w-0 items-center justify-start gap-1 text-sm font-semibold md:flex lg:gap-1.5">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "rounded-full px-2.5 py-2 text-vv-brown transition-colors hover:bg-white hover:text-vv-soil xl:px-3",
                "flex shrink-0 items-center gap-1 whitespace-nowrap"
              )}
            >
              {item.name}
              {item.badge && (
                <Badge className="vv-hot-badge rounded-full px-2 py-0.5 text-[10px] font-bold leading-none">
                  {item.badge}
                </Badge>
              )}
            </Link>
          ))}
        </nav>

        {/* Right Side */}
        <div className="ml-auto flex min-w-0 items-center gap-1.5 md:ml-0 md:justify-self-end md:gap-2">
          {/* CTA Button */}
          <div className="hidden xl:flex items-center justify-end gap-2 pr-1">
            <Button variant="outline" size="sm" className="h-9 rounded-full gap-1.5 border-vv-border bg-white px-3 text-sm font-bold text-vv-soil shadow-[0_8px_20px_rgba(45,33,24,0.06)] hover:border-vv-orange hover:bg-vv-cream" asChild>
              <Link href="/referral">
                <Users className="h-3.5 w-3.5" />
                Mời bạn, nhận thêm hạt gạo
              </Link>
            </Button>
          </div>

          {isAuthenticated && user ? (
            <>
              {/* Wallet Balance - Mobile: Compact, Desktop: Full */}
              <Link href="/dashboard" className="hidden sm:flex">
                <Button variant="ghost" size="sm" className="h-9 gap-1.5 rounded-full bg-[#f7e6c4] px-3 hover:bg-[#f0d6a4]">
                  <Coins className="h-4 w-4 text-vv-orange" />
                  <span className="font-bold text-vv-soil">
                    {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')} hạt gạo
                  </span>
                </Button>
              </Link>
              
              {/* Mobile: Compact coin display */}
              <Link href="/dashboard" className="sm:hidden flex items-center">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-1 px-2.5 h-8 rounded-full bg-[#f7e6c4] hover:bg-[#f0d6a4]"
                >
                  <Coins className="h-3.5 w-3.5 text-vv-orange" />
                  <span className="font-bold text-vv-soil text-xs leading-none">
                    {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')}
                  </span>
                </Button>
              </Link>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="gap-1 md:gap-2 rounded-full p-1 md:px-2 h-8 md:h-auto"
                    style={{ minWidth: '36px' }}
                  >
                    <Avatar className="h-8 w-8 border-2 border-vv-orange/30">
                      <AvatarImage 
                        src={user.avatar || `https://www.gravatar.com/avatar/${encodeURIComponent(user.email?.toLowerCase().trim() || '')}?s=80&d=identicon`}
                        alt={user.fullName || 'User'}
                      />
                      <AvatarFallback className="bg-vv-orange text-white text-sm">
                        {user.fullName?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline-block max-w-[100px] truncate font-medium">
                      {user.fullName || 'User'}
                    </span>
                    <ChevronDown className="hidden sm:block h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent 
                  align="end" 
                  className="w-56 bg-white shadow-lg rounded-xl border border-vv-border"
                  sideOffset={8}
                >
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.fullName}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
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
              <Link href="/login">
                <Button variant="ghost" size="sm" className="h-9 px-3 text-sm font-semibold text-[#7b5a43] hover:bg-white/70 hover:text-[#4b2f1d]">
                  Đăng nhập
                </Button>
              </Link>
              <Link href="/register" className="hidden sm:block">
                <Button size="sm" className="h-9 rounded-full bg-[#8f5937] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(143,89,55,0.18)] hover:bg-[#74472d]">
                  Đăng ký
                </Button>
              </Link>
            </>
          )}

          {/* Mobile Menu Button - Hidden, using bottom nav instead */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t">
          <div className="container py-4 space-y-3">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2 px-2 py-2 text-sm font-medium text-foreground/60 hover:text-foreground rounded-md hover:bg-accent"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
                {item.badge && (
                  <Badge className="vv-hot-badge rounded-full px-2 py-0.5 text-[10px] font-bold leading-none">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            ))}
            
            {isAuthenticated && user && (
              <>
                <div className="border-t pt-3 mt-3">
                  <div className="flex items-center gap-2 px-2 py-2 text-sm">
                    <Coins className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-primary">
                      {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')} hạt gạo
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
