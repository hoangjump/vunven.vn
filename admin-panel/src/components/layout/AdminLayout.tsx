'use client';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import Image from 'next/image';
import {
  LayoutDashboard,
  Database,
  Users,
  CreditCard,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  FileText,
  Briefcase,
  MessageSquare,
  HelpCircle,
  Users2,
  ChevronDown,
  MessageCircle,
  Hash,
  Shield,
  ShieldAlert,
  Ban,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeft,
  Gamepad2,
  Globe,
  Zap,
  Ticket,
  Trophy,
  LifeBuoy,
  BarChart3,
  Gift,
  ShoppingBag,
  Radio,
  Image as ImageIcon,
} from 'lucide-react';
import { useState } from 'react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [cmsExpanded, setCmsExpanded] = useState(pathname?.startsWith('/dashboard/cms'));
  const [socialExpanded, setSocialExpanded] = useState(
    pathname?.startsWith('/dashboard/social-feed') || pathname?.startsWith('/dashboard/chat-zones')
  );
  const [eventsExpanded, setEventsExpanded] = useState(
    pathname?.startsWith('/dashboard/events')
  );
  const [securityExpanded, setSecurityExpanded] = useState(
    pathname?.startsWith('/dashboard/security')
  );

  const handleLogout = () => {
    logout();
    localStorage.removeItem('admin-auth-storage');
    router.push('/login');
  };

  /** Derive current page title from pathname */
  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/dashboard/ops': 'Ops Center',
      '/dashboard/platforms': 'Platform Configs',
      '/dashboard/users': 'Người dùng',
      '/dashboard/staff': 'Nhân viên',
      '/dashboard/partners': 'Đối tác',
      '/dashboard/transactions': 'Giao dịch',
      '/dashboard/withdrawals': 'Đổi thưởng',
      '/dashboard/announcements': 'Thông báo',
      '/dashboard/telegram-ops': 'Telegram Ops',
      '/dashboard/settings': 'Cài đặt',
      '/dashboard/cms': 'Quản lý CMS',
      '/dashboard/cms/posts': 'Bài viết',
      '/dashboard/cms/seo': 'SEO Pages',
      '/dashboard/cms/careers': 'Tuyển dụng',
      '/dashboard/cms/contacts': 'Liên hệ',
      '/dashboard/cms/partnerships': 'Đối tác',
      '/dashboard/cms/faqs': 'FAQ',
      '/dashboard/cms/settings': 'Cài đặt CMS',
      '/dashboard/social-feed': 'Social Feed',
      '/dashboard/chat-zones': 'Chat Zones',
      '/dashboard/social-channels': 'Kênh thông tin',
      '/dashboard/extensions': 'Mở rộng',
      '/dashboard/events': 'Quản lý Events',
      '/dashboard/flash-deals': 'Flash Deals',
      '/dashboard/addon-webhook': 'Addon Webhook',
      '/dashboard/banners': 'Banners',
      '/dashboard/support-tickets': 'Yêu cầu hỗ trợ',
      '/dashboard/coupons': 'Mã giảm giá',
      '/dashboard/missions': 'Nhiệm vụ mở rộng',
      '/dashboard/referral-tiers': 'Hạng giới thiệu',
      '/dashboard/security': 'Security Dashboard',
      '/dashboard/security/events': 'Security Events',
      '/dashboard/security/ip-management': 'IP Management',
      '/dashboard/lazada': 'Lazada Affiliate',
    };
    return titles[pathname || ''] || 'Admin Panel';
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Ops Center', href: '/dashboard/ops', icon: ShieldAlert },
    { name: 'Platform Configs', href: '/dashboard/platforms', icon: Database },
    { name: 'Người dùng', href: '/dashboard/users', icon: Users },
    { name: 'Nhân viên', href: '/dashboard/staff', icon: Shield },
    { name: 'Đối tác', href: '/dashboard/partners', icon: Users2 },
    { name: 'Giao dịch', href: '/dashboard/transactions', icon: CreditCard },
    { name: 'Đổi thưởng', href: '/dashboard/withdrawals', icon: Wallet },
    { name: 'Thông báo', href: '/dashboard/announcements', icon: Bell },
    { name: 'Telegram Ops', href: '/dashboard/telegram-ops', icon: Radio },
    { name: 'Kênh thông tin', href: '/dashboard/social-channels', icon: Globe },
    { name: 'Mở rộng', href: '/dashboard/extensions', icon: PanelLeft },
    { name: 'Flash Deals', href: '/dashboard/flash-deals', icon: Zap },
    { name: 'Addon Webhook', href: '/dashboard/addon-webhook', icon: Radio },
    { name: 'Banners', href: '/dashboard/banners', icon: ImageIcon },
    { name: 'Hỗ trợ', href: '/dashboard/support-tickets', icon: LifeBuoy },
    { name: 'Mã giảm giá', href: '/dashboard/coupons', icon: Ticket },
    { name: 'Nhiệm vụ', href: '/dashboard/missions', icon: Gift },
    { name: 'Hạng giới thiệu', href: '/dashboard/referral-tiers', icon: Trophy },
    { name: 'Cài đặt', href: '/dashboard/settings', icon: Settings },
    { name: 'Shopee Leaderboard', href: '/dashboard/shopee-leaderboard', icon: BarChart3 },
    { name: 'Lazada Affiliate', href: '/dashboard/lazada', icon: ShoppingBag },
  ];

  const cmsNavigation = [
    { name: 'Tổng quan CMS', href: '/dashboard/cms', icon: LayoutDashboard },
    { name: 'Bài viết', href: '/dashboard/cms/posts', icon: FileText },
    { name: 'SEO Pages', href: '/dashboard/cms/seo', icon: Search },
    { name: 'Tuyển dụng', href: '/dashboard/cms/careers', icon: Briefcase },
    { name: 'Liên hệ', href: '/dashboard/cms/contacts', icon: MessageSquare },
    { name: 'Đối tác', href: '/dashboard/cms/partnerships', icon: Users2 },
    { name: 'FAQ', href: '/dashboard/cms/faqs', icon: HelpCircle },
    { name: 'Cài đặt CMS', href: '/dashboard/cms/settings', icon: Settings },
  ];

  const socialNavigation = [
    { name: 'Social Feed', href: '/dashboard/social-feed', icon: MessageCircle },
    { name: 'Chat Zones', href: '/dashboard/chat-zones', icon: Hash },
  ];

  const securityNavigation = [
    { name: 'Security Dashboard', href: '/dashboard/security', icon: Shield },
    { name: 'Security Events', href: '/dashboard/security/events', icon: ShieldAlert },
    { name: 'IP Management', href: '/dashboard/security/ip-management', icon: Ban },
  ];

  const sidebarWidth = sidebarCollapsed ? 'w-[72px]' : 'w-[260px]';
  const mainPadding = sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]';

  return (
    <div className="min-h-screen bg-[#f0f2f5]">
      {/* ===== SIDEBAR ===== */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 ${sidebarWidth} bg-[#0f172a] transform transition-all duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Brand */}
          <div className={`flex items-center h-16 border-b border-white/[0.06] ${sidebarCollapsed ? 'justify-center px-2' : 'px-5'}`}>
            {!sidebarCollapsed ? (
              <Link href="/dashboard" className="flex items-center group">
                <Image
                  src="/logo-vunven-white.svg"
                  alt="Vun Vén"
                  width={150}
                  height={40}
                  className="h-9 w-auto opacity-90 group-hover:opacity-100 transition-opacity"
                  priority
                />
              </Link>
            ) : (
              <Link href="/dashboard" className="flex items-center justify-center">
                <Image
                  src="/favicon.svg"
                  alt="Vun Vén"
                  width={36}
                  height={36}
                  className="h-8 w-8"
                  priority
                />
              </Link>
            )}
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto text-slate-400 hover:text-white p-1">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-4 overflow-y-auto sidebar-scroll">
            {/* Section Label */}
            {!sidebarCollapsed && (
              <div className="px-5 mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Menu chính</p>
              </div>
            )}

            <div className={`space-y-0.5 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={sidebarCollapsed ? item.name : undefined}
                    className={`group flex items-center gap-3 rounded-lg transition-all duration-200 ${
                      sidebarCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-orange-500/20 to-red-500/10 text-orange-400 shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                      isActive ? 'text-orange-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`} />
                    {!sidebarCollapsed && (
                      <span className="text-[13px] font-medium">{item.name}</span>
                    )}
                    {isActive && !sidebarCollapsed && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-orange-400" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* CMS Section */}
            <div className={`mt-5 pt-5 border-t border-white/[0.06] ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              {!sidebarCollapsed && (
                <div className="px-2 mb-2">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Nội dung</p>
                </div>
              )}

              <button
                onClick={() => setCmsExpanded(!cmsExpanded)}
                title={sidebarCollapsed ? 'Quản lý CMS' : undefined}
                className={`flex items-center w-full rounded-lg transition-all duration-200 ${
                  sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  pathname?.startsWith('/dashboard/cms')
                    ? 'bg-gradient-to-r from-blue-500/15 to-indigo-500/10 text-blue-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileText className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                    pathname?.startsWith('/dashboard/cms') ? 'text-blue-400' : 'text-slate-500'
                  }`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-medium">Quản lý CMS</span>}
                </div>
                {!sidebarCollapsed && (
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${cmsExpanded ? 'rotate-0' : '-rotate-90'}`} />
                )}
              </button>

              {cmsExpanded && !sidebarCollapsed && (
                <div className="mt-1 ml-5 pl-3 border-l border-white/[0.06] space-y-0.5">
                  {cmsNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all duration-200 text-[12px] ${
                          isActive
                            ? 'text-blue-400 bg-blue-500/10 font-medium'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'
                        }`}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Social Section */}
            <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              <button
                onClick={() => setSocialExpanded(!socialExpanded)}
                title={sidebarCollapsed ? 'Quản lý Social' : undefined}
                className={`flex items-center w-full rounded-lg transition-all duration-200 ${
                  sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  pathname?.startsWith('/dashboard/social-feed') || pathname?.startsWith('/dashboard/chat-zones')
                    ? 'bg-gradient-to-r from-violet-500/15 to-purple-500/10 text-violet-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                    pathname?.startsWith('/dashboard/social-feed') || pathname?.startsWith('/dashboard/chat-zones')
                      ? 'text-violet-400' : 'text-slate-500'
                  }`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-medium">Quản lý Social</span>}
                </div>
                {!sidebarCollapsed && (
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${socialExpanded ? 'rotate-0' : '-rotate-90'}`} />
                )}
              </button>

              {socialExpanded && !sidebarCollapsed && (
                <div className="mt-1 ml-5 pl-3 border-l border-white/[0.06] space-y-0.5">
                  {socialNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all duration-200 text-[12px] ${
                          isActive
                            ? 'text-violet-400 bg-violet-500/10 font-medium'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'
                        }`}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Events Section */}
            <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              <Link
                href="/dashboard/events"
                title={sidebarCollapsed ? 'Quản lý Events' : undefined}
                className={`flex items-center w-full rounded-lg transition-all duration-200 ${
                  sidebarCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                } ${
                  pathname?.startsWith('/dashboard/events')
                    ? 'bg-gradient-to-r from-emerald-500/15 to-green-500/10 text-emerald-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <Gamepad2 className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                  pathname?.startsWith('/dashboard/events') ? 'text-emerald-400' : 'text-slate-500'
                }`} />
                {!sidebarCollapsed && <span className="text-[13px] font-medium">Quản lý Events</span>}
                {pathname?.startsWith('/dashboard/events') && !sidebarCollapsed && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </Link>
            </div>

            {/* Security Section */}
            <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              <button
                onClick={() => setSecurityExpanded(!securityExpanded)}
                title={sidebarCollapsed ? 'Bảo mật' : undefined}
                className={`flex items-center w-full rounded-lg transition-all duration-200 ${
                  sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  pathname?.startsWith('/dashboard/security')
                    ? 'bg-gradient-to-r from-red-500/15 to-orange-500/10 text-red-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Shield className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                    pathname?.startsWith('/dashboard/security') ? 'text-red-400' : 'text-slate-500'
                  }`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-medium">Bảo mật</span>}
                </div>
                {!sidebarCollapsed && (
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${securityExpanded ? 'rotate-0' : '-rotate-90'}`} />
                )}
              </button>

              {securityExpanded && !sidebarCollapsed && (
                <div className="mt-1 ml-5 pl-3 border-l border-white/[0.06] space-y-0.5">
                  {securityNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all duration-200 text-[12px] ${
                          isActive
                            ? 'text-red-400 bg-red-500/10 font-medium'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'
                        }`}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Sidebar Footer — User */}
          <div className={`border-t border-white/[0.06] ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
            {!sidebarCollapsed ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white/[0.04]">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center flex-shrink-0 ring-2 ring-orange-500/20 overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <span className="text-white font-bold text-sm">
                        {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-white truncate">{user?.fullName || 'Admin'}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-3 py-2.5 mt-1 w-full text-slate-500 hover:text-red-400 hover:bg-red-500/[0.08] rounded-lg transition-all duration-200 text-[13px]"
                >
                  <LogOut className="w-[18px] h-[18px]" />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center ring-2 ring-orange-500/20 overflow-hidden">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <span className="text-white font-bold text-sm">
                      {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
                    </span>
                  )}
                </div>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/[0.08] rounded-lg transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ===== MAIN CONTENT AREA ===== */}
      <div className={`${mainPadding} transition-all duration-300`}>
        {/* Top Header Bar */}
        <header className="sticky top-0 z-40 h-16 bg-white/80 backdrop-blur-xl border-b border-gray-200/60">
          <div className="flex items-center justify-between h-full px-4 lg:px-6">
            <div className="flex items-center gap-3">
              {/* Mobile menu toggle */}
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
              {/* Desktop collapse toggle */}
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden lg:flex p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
              >
                {sidebarCollapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
              </button>
              {/* Page Title */}
              <div className="hidden sm:flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-gray-800">{getPageTitle()}</h2>
              </div>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2">
              <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
              </button>
              <div className="lg:hidden flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center overflow-hidden">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <span className="text-white font-bold text-xs">{user?.fullName?.charAt(0)?.toUpperCase() || 'A'}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-6">{children}</main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
