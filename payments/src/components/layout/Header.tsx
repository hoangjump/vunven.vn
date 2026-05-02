'use client';

import { useEffect, useState } from 'react';
import { getToken } from '@/lib/auth-cookies';
import { getApiBaseUrl } from '@/lib/api';

interface User {
  id: number;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  avatar?: string;
  balance?: number;
  coins?: number;
}

interface CoinBalance {
  coinBalance: number;
}

const MAIN_SITE = 'https://vunven.vn';
const API_URL = getApiBaseUrl();

const navigation = [
  { name: 'Nhận hạt gạo', href: `${MAIN_SITE}/merchants` },
  { name: 'Deal 1K', href: `${MAIN_SITE}/deals/1k`, badge: 'HOT' },
  { name: 'Blog', href: `${MAIN_SITE}/blog` },
];

export function Header() {
  const [user, setUser] = useState<User | null>(null);
  const [coinBalance, setCoinBalance] = useState<CoinBalance | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    fetch(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setUser(data.data || data);
      })
      .catch(console.error);

    fetch(`${API_URL}/coins/balance`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setCoinBalance(data.data || data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClick = () => setDropdownOpen(false);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [dropdownOpen]);

  const displayName = user?.fullName || user?.firstName || user?.email?.split('@')[0] || 'User';
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `${MAIN_SITE}/merchants?search=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md transition-shadow duration-200 ${
        isScrolled ? 'shadow-md' : 'shadow-sm'
      }`}
    >
      <div className="container mx-auto flex h-14 md:h-16 items-center gap-2 md:gap-4 px-3 md:px-4">
        {/* Logo */}
        <a href={MAIN_SITE} className="flex items-center flex-shrink-0">
          <img src="/logo-vunven.svg" alt="Vun Vén" className="h-8 md:h-10 w-auto" />
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1 text-sm font-medium">
          {navigation.map((item) => (
            <a
              key={item.name}
              href={item.href}
              className="flex items-center gap-1 px-3 py-2 rounded-lg transition-colors hover:bg-gray-100 text-gray-700 hover:text-gray-900"
            >
              {item.name}
              {item.badge && (
                <span className="bg-red-500 text-white text-[10px] px-1.5 py-0 font-bold rounded-full">
                  {item.badge}
                </span>
              )}
            </a>
          ))}
        </nav>

        {/* Mobile spacer */}
        <div className="flex-1 md:hidden" />

        {/* Desktop Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Tìm sản phẩm..."
              className="w-full pl-10 h-10 text-sm rounded-full border border-gray-200 bg-gray-100 focus:bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>

        {/* Right Side */}
        <div className="flex items-center gap-1.5 md:gap-2">
          {/* CTA - Desktop only */}
          <a
            href={`${MAIN_SITE}/referral`}
            className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-full border border-orange-200 text-orange-500 hover:bg-orange-50 transition-colors mr-1"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Mời bạn, nhận 10% hoa hồng!
          </a>

          {user ? (
            <>
              {/* Coin Balance - Desktop */}
              <a
                href={`${MAIN_SITE}/dashboard`}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <svg className="h-4 w-4 text-orange-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v12M8 10h8M8 14h8" strokeLinecap="round" />
                </svg>
                <span className="font-bold text-orange-500 text-sm">
                  {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')} hạt gạo
                </span>
              </a>

              {/* Coin Balance - Mobile */}
              <a
                href={`${MAIN_SITE}/dashboard`}
                className="sm:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 transition-colors"
              >
                <svg className="h-3.5 w-3.5 text-orange-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v12M8 10h8M8 14h8" strokeLinecap="round" />
                </svg>
                <span className="font-bold text-orange-500 text-xs">
                  {(coinBalance?.coinBalance || 0).toLocaleString('vi-VN')}
                </span>
              </a>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDropdownOpen(!dropdownOpen);
                  }}
                  className="flex items-center gap-1 md:gap-2 rounded-full p-1 md:px-2 hover:bg-gray-100 transition-colors"
                  style={{ minHeight: '36px', minWidth: '36px' }}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={displayName}
                      className="h-8 w-8 rounded-full border-2 border-orange-200 object-cover"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white text-sm font-bold border-2 border-orange-200">
                      {avatarInitial}
                    </div>
                  )}
                  <span className="hidden sm:inline-block max-w-[100px] truncate font-medium text-sm">
                    {displayName}
                  </span>
                  <svg className="hidden sm:block h-4 w-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-gray-200 shadow-lg rounded-xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{displayName}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                    <div className="py-1">
                      <DropdownLink href={`${MAIN_SITE}/dashboard`} icon="user">Dashboard</DropdownLink>
                      <DropdownLink href={`${MAIN_SITE}/transactions`} icon="history">Lịch sử giao dịch</DropdownLink>
                      <DropdownLink href={`${MAIN_SITE}/withdraw`} icon="wallet">Đổi hạt gạo</DropdownLink>
                    </div>
                    <div className="border-t border-gray-100 py-1">
                      <DropdownLink href={`${MAIN_SITE}/referral`} icon="gift">Giới thiệu bạn bè</DropdownLink>
                      <DropdownLink href={`${MAIN_SITE}/saved`} icon="folder">Bộ sưu tập</DropdownLink>
                      <DropdownLink href={`${MAIN_SITE}/rank`} icon="trophy">Cấp bậc thành viên</DropdownLink>
                    </div>
                    <div className="border-t border-gray-100 py-1">
                      <DropdownLink href={`${MAIN_SITE}/settings`} icon="shield">Bảo mật & Thông báo</DropdownLink>
                      <DropdownLink href={`${MAIN_SITE}/profile`} icon="settings">Cài đặt tài khoản</DropdownLink>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href={`${MAIN_SITE}/login?redirect=${typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : ''}`}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors hidden md:inline-flex"
              >
                Đăng nhập
              </a>
              <a
                href={`${MAIN_SITE}/register`}
                className="px-4 py-2 text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-colors"
              >
                Đăng ký
              </a>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// Simple dropdown link component with inline SVG icons
function DropdownLink({ href, icon, children }: { href: string; icon: string; children: React.ReactNode }) {
  const icons: Record<string, React.ReactNode> = {
    user: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
    history: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
    wallet: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
    gift: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />,
    folder: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />,
    trophy: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />,
    shield: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
    settings: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></>,
  };

  return (
    <a href={href} className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors">
      <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {icons[icon]}
      </svg>
      {children}
    </a>
  );
}
