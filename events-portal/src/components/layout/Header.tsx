'use client';

import { SmartLink as Link } from '@/components/SmartLink';
import { useAuthStore } from '@/lib/store';
import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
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
  Search,
  Trophy,
  Coins,
  Share2,
  ArrowLeft,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { coinsService, CoinBalance } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

export function Header() {
  const { user, isAuthenticated, logout, refreshUser } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Auto refresh user data on mount to get latest avatar
  useEffect(() => {
    if (isAuthenticated) {
      refreshUser();
      // Fetch coin balance
      coinsService.getBalance().then(setCoinBalance).catch(console.error);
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

  // Check if we should show back button (not on homepage)
  const showBackButton = pathname !== '/' && pathname !== '/login' && pathname !== '/register';

  const handleBack = useCallback(() => {
    if (window.history.length > 2) {
      router.back();
    } else {
      router.push('/');
    }
  }, [router]);

  const handleMobileSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Search goes to main site
      const mainSite = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'https://vunven.vn';
      window.location.href = `${mainSite}/merchants?search=${encodeURIComponent(searchQuery)}`;
      setMobileSearchOpen(false);
      setSearchQuery('');
    }
  }, [searchQuery]);

  const navigation = [
    { name: 'Nhận hạt gạo', href: '/merchants' },
    { name: 'Ưu đãi', href: '/offers', badge: 'HOT' },
    { name: 'Blog', href: '/blog' },
    { name: 'Hướng dẫn', href: '/how-it-works' },
  ];

  return (
    <header 
      className={cn(
        "sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md overflow-hidden transition-shadow duration-200",
        isScrolled ? "shadow-md" : "shadow-sm"
      )}
      style={{ 
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Mobile Search Overlay */}
      {mobileSearchOpen && (
        <div className="md:hidden fixed inset-0 z-[60] bg-white animate-fade-in">
          <div className="flex items-center gap-3 px-4 h-14 border-b">
            <button
              onClick={() => setMobileSearchOpen(false)}
              className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <form onSubmit={handleMobileSearch} className="flex-1">
              <Input
                type="text"
                placeholder="Tìm sản phẩm, shop..."
                className="h-10 text-base rounded-full border-gray-200 bg-gray-100 focus:bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
            </form>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-500">Tìm kiếm sản phẩm, shop để nhận hạt gạo thưởng...</p>
          </div>
        </div>
      )}

      <div className="container flex h-14 md:h-16 items-center gap-2 md:gap-4 mx-auto px-3 md:px-4">
        {/* Mobile: Back button or Logo */}
        <div className="flex items-center gap-2 flex-shrink-0 md:hidden">
          {showBackButton ? (
            <button
              onClick={handleBack}
              className="p-2 -ml-2 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors touch-feedback"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link href="/" className="flex items-center">
              <img 
                src="/logo-vunven.svg" 
                alt="Vun Vén" 
                className="h-8 w-auto"
              />
            </Link>
          )}
        </div>

        {/* Desktop: Logo */}
        <Link href="/" className="hidden md:flex items-center space-x-2 flex-shrink-0">
          <img 
            src="/logo-vunven.svg" 
            alt="Vun Vén" 
            className="h-10 w-auto"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1 text-sm font-medium">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "px-3 py-2 rounded-lg transition-colors hover:bg-gray-100 text-gray-700 hover:text-gray-900",
                "flex items-center gap-1"
              )}
            >
              {item.name}
              {item.badge && (
                <Badge className="bg-red-500 text-white text-[10px] px-1.5 py-0 font-bold">
                  {item.badge}
                </Badge>
              )}
            </Link>
          ))}
        </nav>

        {/* Mobile: Spacer to push elements right */}
        <div className="flex-1 md:hidden" />

        {/* Desktop Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="text"
              placeholder="Tìm sản phẩm..."
              className="pl-10 h-10 text-sm rounded-full border-gray-200 bg-gray-100 focus:bg-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery) {
                  const mainSite = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'https://vunven.vn';
                  window.location.href = `${mainSite}/merchants?search=${searchQuery}`;
                }
              }}
            />
          </div>
        </div>

        {/* Mobile: Search button */}
        <button
          onClick={() => setMobileSearchOpen(true)}
          className="md:hidden p-2 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors touch-feedback"
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          <Search className="h-5 w-5 text-gray-600" />
        </button>

        {/* Right Side */}
        <div className="flex items-center gap-1 md:gap-2">
          {/* CTA Button */}
          <div className="hidden lg:flex items-center gap-2 mr-2">
            <Button variant="outline" size="sm" className="rounded-full gap-2 border-primary/30 text-primary hover:bg-primary/5" asChild>
              <Link href="/referral">
                <Users className="h-4 w-4" />
                Mời bạn, nhận 10% hoa hồng!
              </Link>
            </Button>
          </div>

          {isAuthenticated && user ? (
            <>
              {/* Wallet Balance - Desktop */}
              <Link href="/dashboard" className="hidden sm:flex">
                <Button variant="ghost" size="sm" className="gap-2 rounded-full bg-gray-100 hover:bg-gray-200">
                  <Coins className="h-4 w-4 text-primary" />
                  <span className="font-bold text-primary">
                    {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')} hạt gạo
                  </span>
                </Button>
              </Link>
              
              {/* Mobile: Compact coin display */}
              <Link href="/dashboard" className="sm:hidden">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-1 px-2 rounded-full bg-primary/10 hover:bg-primary/20"
                  style={{ minHeight: '36px' }}
                >
                  <Coins className="h-4 w-4 text-primary" />
                  <span className="font-bold text-primary text-xs">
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
                    className="gap-1 md:gap-2 rounded-full p-1 md:px-2"
                    style={{ minHeight: '44px', minWidth: '44px' }}
                  >
                    <Avatar className="h-8 w-8 border-2 border-primary/20">
                      <AvatarImage 
                        src={user.avatar || `https://www.gravatar.com/avatar/${encodeURIComponent(user.email?.toLowerCase().trim() || '')}?s=80&d=identicon`}
                        alt={user.fullName || 'User'}
                      />
                      <AvatarFallback className="bg-gradient-to-br from-primary to-red-600 text-white text-sm">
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
                  className="w-56 bg-white border border-gray-200 shadow-lg rounded-xl"
                  sideOffset={8}
                >
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-gray-900">{user.fullName}</p>
                      <p className="text-xs leading-none text-gray-500">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-200" />
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/dashboard" className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/transactions" className="cursor-pointer">
                      <History className="mr-2 h-4 w-4" />
                      Lịch sử giao dịch
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/withdrawal" className="cursor-pointer">
                      <Wallet className="mr-2 h-4 w-4" />
                      Đổi hạt gạo
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/referral" className="cursor-pointer">
                      <Gift className="mr-2 h-4 w-4" />
                      Giới thiệu bạn bè
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/share-deals" className="cursor-pointer">
                      <Share2 className="mr-2 h-4 w-4 text-blue-500" />
                      Share Deal
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/rank" className="cursor-pointer">
                      <Trophy className="mr-2 h-4 w-4 text-yellow-500" />
                      Cấp bậc thành viên
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-200" />
                  <DropdownMenuItem asChild className="hover:bg-gray-100 text-gray-700">
                    <Link href="/profile" className="cursor-pointer">
                      <Settings className="mr-2 h-4 w-4" />
                      Cài đặt
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-200" />
                  <DropdownMenuItem
                    className="cursor-pointer text-red-600 hover:bg-red-50 hover:text-red-600 focus:text-red-600"
                    onClick={() => logout()}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden md:inline-flex">
                <Button variant="ghost" size="sm">
                  Đăng nhập
                </Button>
              </Link>
              <Link href="/register" className="hidden md:inline-flex">
                <Button size="sm">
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
                  <Badge variant="default" className="text-[10px]">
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
