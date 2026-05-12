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
  Coins,
  Landmark,
  Store,
  Share2,
  Sprout,
} from 'lucide-react';
import { useState } from 'react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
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
  const [securityExpanded, setSecurityExpanded] = useState(
    pathname?.startsWith('/dashboard/security')
  );

  const handleLogout = () => {
    logout();
    localStorage.removeItem('admin-auth-storage');
    router.push('/login');
  };

  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/dashboard': 'Tổng quan vận hành',
      '/dashboard/ops': 'Ops Center',
      '/dashboard/platforms': 'Cấu hình nền tảng',
      '/dashboard/users': 'Người dùng',
      '/dashboard/staff': 'Nhân viên',
      '/dashboard/partners': 'Đối tác',
      '/dashboard/transactions': 'Giao dịch',
      '/dashboard/coins': 'Hạt gạo',
      '/dashboard/withdrawals': 'Đổi thưởng',
      '/dashboard/payments': 'Thanh toán SePay',
      '/dashboard/announcements': 'Thông báo',
      '/dashboard/telegram-ops': 'Telegram Ops',
      '/dashboard/settings': 'Cài đặt',
      '/dashboard/cms': 'Quản lý CMS',
      '/dashboard/cms/posts': 'Bài viết',
      '/dashboard/cms/seo': 'SEO Pages',
      '/dashboard/cms/careers': 'Tuyển dụng',
      '/dashboard/cms/contacts': 'Liên hệ',
      '/dashboard/cms/partnerships': 'Hợp tác',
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
      '/dashboard/shopee': 'Shopee Affiliate',
      '/dashboard/shopee-leaderboard': 'Shopee Leaderboard',
      '/dashboard/lazada': 'AccessTrade',
      '/dashboard/accesstrade': 'AccessTrade',
      '/dashboard/share-deals': 'Share Deals',
    };
    return titles[pathname || ''] || 'Admin Panel';
  };

  const navigationGroups: NavigationGroup[] = [
    {
      label: 'Tổng quan / Vận hành',
      items: [
        { name: 'Tổng quan', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Ops Center', href: '/dashboard/ops', icon: ShieldAlert },
        { name: 'Cấu hình nền tảng', href: '/dashboard/platforms', icon: Database },
        { name: 'Thông báo', href: '/dashboard/announcements', icon: Bell },
        { name: 'Telegram Ops', href: '/dashboard/telegram-ops', icon: Radio },
      ],
    },
    {
      label: 'Người dùng & nhân sự',
      items: [
        { name: 'Người dùng', href: '/dashboard/users', icon: Users },
        { name: 'Nhân viên', href: '/dashboard/staff', icon: Shield },
        { name: 'Đối tác', href: '/dashboard/partners', icon: Users2 },
        { name: 'Hỗ trợ', href: '/dashboard/support-tickets', icon: LifeBuoy },
      ],
    },
    {
      label: 'Tài chính & hạt gạo',
      items: [
        { name: 'Hạt gạo', href: '/dashboard/coins', icon: Coins },
        { name: 'Giao dịch', href: '/dashboard/transactions', icon: CreditCard },
        { name: 'Đổi thưởng', href: '/dashboard/withdrawals', icon: Wallet },
        { name: 'Thanh toán SePay', href: '/dashboard/payments', icon: Landmark },
        { name: 'Hạng giới thiệu', href: '/dashboard/referral-tiers', icon: Trophy },
      ],
    },
    {
      label: 'Affiliate & đối tác',
      items: [
        { name: 'Shopee Affiliate', href: '/dashboard/shopee', icon: Store },
        { name: 'Shopee Leaderboard', href: '/dashboard/shopee-leaderboard', icon: BarChart3 },
        { name: 'AccessTrade', href: '/dashboard/accesstrade', icon: Globe },
        { name: 'Share Deals', href: '/dashboard/share-deals', icon: Share2 },
        { name: 'Flash Deals', href: '/dashboard/flash-deals', icon: Zap },
        { name: 'Addon Webhook', href: '/dashboard/addon-webhook', icon: Radio },
      ],
    },
    {
      label: 'Nội dung & trải nghiệm',
      items: [
        { name: 'Banners', href: '/dashboard/banners', icon: ImageIcon },
        { name: 'Mã giảm giá', href: '/dashboard/coupons', icon: Ticket },
        { name: 'Nhiệm vụ', href: '/dashboard/missions', icon: Gift },
        { name: 'Mở rộng', href: '/dashboard/extensions', icon: PanelLeft },
        { name: 'Kênh thông tin', href: '/dashboard/social-channels', icon: Globe },
        { name: 'Cài đặt', href: '/dashboard/settings', icon: Settings },
      ],
    },
  ];

  const cmsNavigation: NavigationItem[] = [
    { name: 'Tổng quan CMS', href: '/dashboard/cms', icon: LayoutDashboard },
    { name: 'Bài viết', href: '/dashboard/cms/posts', icon: FileText },
    { name: 'SEO Pages', href: '/dashboard/cms/seo', icon: Search },
    { name: 'Tuyển dụng', href: '/dashboard/cms/careers', icon: Briefcase },
    { name: 'Liên hệ', href: '/dashboard/cms/contacts', icon: MessageSquare },
    { name: 'Hợp tác', href: '/dashboard/cms/partnerships', icon: Users2 },
    { name: 'FAQ', href: '/dashboard/cms/faqs', icon: HelpCircle },
    { name: 'Cài đặt CMS', href: '/dashboard/cms/settings', icon: Settings },
  ];

  const socialNavigation: NavigationItem[] = [
    { name: 'Social Feed', href: '/dashboard/social-feed', icon: MessageCircle },
    { name: 'Chat Zones', href: '/dashboard/chat-zones', icon: Hash },
  ];

  const securityNavigation: NavigationItem[] = [
    { name: 'Security Dashboard', href: '/dashboard/security', icon: Shield },
    { name: 'Security Events', href: '/dashboard/security/events', icon: ShieldAlert },
    { name: 'IP Management', href: '/dashboard/security/ip-management', icon: Ban },
  ];

  const sidebarWidth = sidebarCollapsed ? 'w-[76px]' : 'w-[292px]';
  const mainPadding = sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[292px]';

  const renderNavigationItem = (item: NavigationItem) => {
    const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.href}
        href={item.href}
        title={sidebarCollapsed ? item.name : undefined}
        className={`group flex items-center gap-3 rounded-xl transition-all duration-200 ${
          sidebarCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
        } ${
          isActive
            ? 'bg-[#fff4df] text-[#ad4b2d] shadow-sm ring-1 ring-[#f4d58b]'
            : 'text-[#5a3823] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
        }`}
        onClick={() => setSidebarOpen(false)}
      >
        <item.icon className={`flex-shrink-0 ${sidebarCollapsed ? 'h-5 w-5' : 'h-[18px] w-[18px]'} ${
          isActive ? 'text-[#f47b20]' : 'text-[#8c6239] group-hover:text-[#f47b20]'
        }`} />
        {!sidebarCollapsed && <span className="text-[13px] font-semibold">{item.name}</span>}
        {isActive && !sidebarCollapsed && <Sprout className="ml-auto h-3.5 w-3.5 text-[#2f8f61]" />}
      </Link>
    );
  };

  const renderSubNavigation = (items: NavigationItem[], activeColor: string) => (
    <div className="mt-1 ml-5 space-y-0.5 border-l border-[#ddd4c6] pl-3">
      {items.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] transition-all duration-200 ${
              isActive
                ? `${activeColor} bg-[#fff9ea]/12 font-semibold`
                : 'text-[#6b6258] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
            }`}
            onClick={() => setSidebarOpen(false)}
          >
            <item.icon className="h-3.5 w-3.5 flex-shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(244,123,32,0.08),transparent_34%),linear-gradient(180deg,#faf9f6_0%,#fffdf8_48%,#ffffff_100%)] text-[#2b2118]">
      <aside
        className={`fixed inset-y-0 left-0 z-50 ${sidebarWidth} transform border-r border-[#ddd4c6] bg-[#fffdf8] shadow-xl shadow-[#5a3823]/8 transition-all duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className={`flex h-16 items-center border-b border-[#ddd4c6] ${sidebarCollapsed ? 'justify-center px-2' : 'px-5'}`}>
            {!sidebarCollapsed ? (
              <Link href="/dashboard" className="group flex items-center">
                <Image
                  src="/logo-vunven.svg"
                  alt="Vun Vén"
                  width={150}
                  height={40}
                  className="h-9 w-auto opacity-95 transition-opacity group-hover:opacity-100"
                  priority
                />
              </Link>
            ) : (
              <Link href="/dashboard" className="flex items-center justify-center">
                <Image src="/favicon.svg" alt="Vun Vén" width={36} height={36} className="h-8 w-8" priority />
              </Link>
            )}
            <button onClick={() => setSidebarOpen(false)} className="ml-auto rounded-lg p-1 text-[#8c6239] hover:bg-[#faf1df] hover:text-[#ad4b2d] lg:hidden">
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="sidebar-scroll flex-1 overflow-y-auto py-4">
            <div className={`space-y-5 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
              {navigationGroups.map((group) => (
                <div key={group.label}>
                  {!sidebarCollapsed && (
                    <div className="mb-2 px-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c6239]/75">{group.label}</p>
                    </div>
                  )}
                  <div className="space-y-0.5">{group.items.map(renderNavigationItem)}</div>
                </div>
              ))}

              <div className="border-t border-[#ddd4c6] pt-5">
                {!sidebarCollapsed && (
                  <div className="mb-2 px-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c6239]/75">CMS / Social / Bảo mật</p>
                  </div>
                )}

                <button
                  onClick={() => setCmsExpanded(!cmsExpanded)}
                  title={sidebarCollapsed ? 'Quản lý CMS' : undefined}
                  className={`flex w-full items-center rounded-xl transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/cms')
                      ? 'bg-[#fff4df] text-[#ad4b2d] shadow-sm ring-1 ring-[#f4d58b]'
                      : 'text-[#5a3823] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <FileText className={`flex-shrink-0 ${sidebarCollapsed ? 'h-5 w-5' : 'h-[18px] w-[18px]'} ${pathname?.startsWith('/dashboard/cms') ? 'text-[#f47b20]' : 'text-[#8c6239]'}`} />
                    {!sidebarCollapsed && <span className="text-[13px] font-semibold">Quản lý CMS</span>}
                  </div>
                  {!sidebarCollapsed && <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${cmsExpanded ? 'rotate-0' : '-rotate-90'}`} />}
                </button>
                {cmsExpanded && !sidebarCollapsed && renderSubNavigation(cmsNavigation, 'text-[#f4d58b]')}

                <button
                  onClick={() => setSocialExpanded(!socialExpanded)}
                  title={sidebarCollapsed ? 'Quản lý Social' : undefined}
                  className={`mt-1 flex w-full items-center rounded-xl transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/social-feed') || pathname?.startsWith('/dashboard/chat-zones')
                      ? 'bg-[#fff4df] text-[#ad4b2d] shadow-sm ring-1 ring-[#f4d58b]'
                      : 'text-[#5a3823] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className={`flex-shrink-0 ${sidebarCollapsed ? 'h-5 w-5' : 'h-[18px] w-[18px]'} ${pathname?.startsWith('/dashboard/social-feed') || pathname?.startsWith('/dashboard/chat-zones') ? 'text-[#f47b20]' : 'text-[#8c6239]'}`} />
                    {!sidebarCollapsed && <span className="text-[13px] font-semibold">Quản lý Social</span>}
                  </div>
                  {!sidebarCollapsed && <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${socialExpanded ? 'rotate-0' : '-rotate-90'}`} />}
                </button>
                {socialExpanded && !sidebarCollapsed && renderSubNavigation(socialNavigation, 'text-[#f4d58b]')}

                <Link
                  href="/dashboard/events"
                  title={sidebarCollapsed ? 'Quản lý Events' : undefined}
                  className={`mt-1 flex items-center rounded-xl transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/events')
                      ? 'bg-[#fff4df] text-[#ad4b2d] shadow-sm ring-1 ring-[#f4d58b]'
                      : 'text-[#5a3823] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Gamepad2 className={`flex-shrink-0 ${sidebarCollapsed ? 'h-5 w-5' : 'h-[18px] w-[18px]'} ${pathname?.startsWith('/dashboard/events') ? 'text-[#f47b20]' : 'text-[#8c6239]'}`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-semibold">Quản lý Events</span>}
                  {pathname?.startsWith('/dashboard/events') && !sidebarCollapsed && <Sprout className="ml-auto h-3.5 w-3.5 text-[#2f8f61]" />}
                </Link>

                <button
                  onClick={() => setSecurityExpanded(!securityExpanded)}
                  title={sidebarCollapsed ? 'Bảo mật' : undefined}
                  className={`mt-1 flex w-full items-center rounded-xl transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/security')
                      ? 'bg-[#fff4df] text-[#ad4b2d] shadow-sm ring-1 ring-[#f4d58b]'
                      : 'text-[#5a3823] hover:bg-[#faf1df] hover:text-[#ad4b2d]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Shield className={`flex-shrink-0 ${sidebarCollapsed ? 'h-5 w-5' : 'h-[18px] w-[18px]'} ${pathname?.startsWith('/dashboard/security') ? 'text-[#f47b20]' : 'text-[#8c6239]'}`} />
                    {!sidebarCollapsed && <span className="text-[13px] font-semibold">Bảo mật</span>}
                  </div>
                  {!sidebarCollapsed && <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${securityExpanded ? 'rotate-0' : '-rotate-90'}`} />}
                </button>
                {securityExpanded && !sidebarCollapsed && renderSubNavigation(securityNavigation, 'text-[#f4d58b]')}
              </div>
            </div>
          </nav>

          <div className={`border-t border-[#ddd4c6] ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
            {!sidebarCollapsed ? (
              <>
                <div className="flex items-center gap-3 rounded-2xl border border-[#ddd4c6] bg-white px-3 py-2.5 shadow-sm">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#ad4b2d_0%,#f47b20_58%,#d9a441_100%)] ring-2 ring-[#f4d58b]/25">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold text-white">{user?.fullName?.charAt(0)?.toUpperCase() || 'A'}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-[#5a3823]">{user?.fullName || 'Admin'}</p>
                    <p className="truncate text-[11px] text-[#8c6239]">{user?.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-[#6b6258] transition-all duration-200 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#ad4b2d_0%,#f47b20_58%,#d9a441_100%)] ring-2 ring-[#f4d58b]/25">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-white">{user?.fullName?.charAt(0)?.toUpperCase() || 'A'}</span>
                  )}
                </div>
                <button onClick={handleLogout} title="Đăng xuất" className="rounded-lg p-2 text-[#6b6258] transition-all hover:bg-red-50 hover:text-red-600">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className={`${mainPadding} transition-all duration-300`}>
        <header className="sticky top-0 z-40 h-16 border-b border-[#ddd4c6]/80 bg-[#fffdf8]/85 backdrop-blur-xl">
          <div className="flex h-full items-center justify-between px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="rounded-xl p-2 text-[#6b6258] transition-colors hover:bg-[#fff4df] hover:text-[#5a3823] lg:hidden">
                <Menu className="h-5 w-5" />
              </button>
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden rounded-xl p-2 text-[#8c6239] transition-colors hover:bg-[#fff4df] hover:text-[#5a3823] lg:flex"
                title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
              >
                {sidebarCollapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
              </button>
              <div className="hidden items-center gap-3 sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#ddd4c6] bg-white text-[#f47b20] shadow-sm">
                  <Sprout className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-[#2b2118]">{getPageTitle()}</h2>
                  <p className="text-xs text-[#6b6258]">Vun Vén Admin • vận hành hạt gạo và đối tác</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="relative rounded-xl p-2 text-[#8c6239] transition-colors hover:bg-[#fff4df] hover:text-[#5a3823]">
                <Bell className="h-5 w-5" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#f47b20] ring-2 ring-[#fffdf8]" />
              </button>
              <div className="flex items-center gap-2 rounded-full border border-[#ddd4c6] bg-white/80 py-1 pl-1 pr-3 shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#ad4b2d_0%,#f47b20_58%,#d9a441_100%)]">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold text-white">{user?.fullName?.charAt(0)?.toUpperCase() || 'A'}</span>
                  )}
                </div>
                <span className="hidden max-w-[160px] truncate text-xs font-semibold text-[#5a3823] sm:inline">{user?.fullName || 'Admin'}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity lg:hidden" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}
