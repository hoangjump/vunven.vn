'use client';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  MessageSquare,
  Users2,
  HelpCircle,
  MessageCircle,
  Hash,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  ShieldAlert,
  PanelLeftClose,
  PanelLeft,
  Gift,
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface StaffLayoutProps {
  children: React.ReactNode;
}

export default function StaffLayout({ children }: StaffLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, hasPermission } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [cmsExpanded, setCmsExpanded] = useState(pathname?.startsWith('/dashboard/cms'));
  const [socialExpanded, setSocialExpanded] = useState(pathname?.startsWith('/dashboard/social'));
  const [missionsExpanded, setMissionsExpanded] = useState(pathname?.startsWith('/dashboard/missions'));

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  /** Page title from pathname */
  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/dashboard/cms/posts': 'Bài viết',
      '/dashboard/cms/careers': 'Tuyển dụng',
      '/dashboard/cms/contacts': 'Liên hệ',
      '/dashboard/cms/partnerships': 'Đối tác',
      '/dashboard/cms/faqs': 'FAQ',
      '/dashboard/social/feed': 'Social Feed',
      '/dashboard/social/chat-zones': 'Chat Zones',
      '/dashboard/ops': 'Ops Center',
      '/dashboard/missions': 'Nhiệm vụ mở rộng',
    };
    return titles[pathname || ''] || 'Staff Portal';
  };

  // CMS navigation - filtered by permissions
  const cmsNavigation = [
    { name: 'Bài viết', href: '/dashboard/cms/posts', icon: FileText, module: 'cms_posts' },
    { name: 'Tuyển dụng', href: '/dashboard/cms/careers', icon: Briefcase, module: 'cms_careers' },
    { name: 'Liên hệ', href: '/dashboard/cms/contacts', icon: MessageSquare, module: 'cms_contacts' },
    { name: 'Đối tác', href: '/dashboard/cms/partnerships', icon: Users2, module: 'cms_partnerships' },
    { name: 'FAQ', href: '/dashboard/cms/faqs', icon: HelpCircle, module: 'cms_faqs' },
  ].filter(item => hasPermission(item.module, 'read'));

  // Social navigation - filtered by permissions
  const socialNavigation = [
    { name: 'Social Feed', href: '/dashboard/social/feed', icon: MessageCircle, module: 'social_feed' },
    { name: 'Chat Zones', href: '/dashboard/social/chat-zones', icon: Hash, module: 'chat_zones' },
  ].filter(item => hasPermission(item.module, 'read'));

  const isCmsStaff = user?.role === 'staff' || user?.role === 'super_admin';
  const isSocialStaff = user?.role === 'staff' || user?.role === 'super_admin';
  const canReadOps =
    user?.role === 'super_admin' ||
    hasPermission('moderation', 'read') ||
    hasPermission('support_tickets', 'read') ||
    hasPermission('user_risk', 'read') ||
    hasPermission('security_read', 'read') ||
    hasPermission('privacy_read', 'read');

  const sidebarWidth = sidebarCollapsed ? 'w-[72px]' : 'w-[260px]';
  const mainPadding = sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]';

  const getRoleBadge = () => {
    switch (user?.role) {
      case 'staff': return { text: 'Staff', color: 'bg-blue-500/20 text-blue-400' };
      case 'super_admin': return { text: 'Super Admin', color: 'bg-purple-500/20 text-purple-400' };
      default: return { text: 'Staff', color: 'bg-slate-500/20 text-slate-400' };
    }
  };

  const roleBadge = getRoleBadge();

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
              {/* Dashboard */}
              <Link
                href="/dashboard"
                title={sidebarCollapsed ? 'Dashboard' : undefined}
                className={`group flex items-center gap-3 rounded-lg transition-all duration-200 ${
                  sidebarCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
                } ${
                  pathname === '/dashboard'
                    ? 'bg-gradient-to-r from-emerald-500/20 to-green-500/10 text-emerald-400 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <LayoutDashboard className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                  pathname === '/dashboard' ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'
                }`} />
                {!sidebarCollapsed && (
                  <span className="text-[13px] font-medium">Dashboard</span>
                )}
                {pathname === '/dashboard' && !sidebarCollapsed && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </Link>
            </div>

            {canReadOps && (
              <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
                <Link
                  href="/dashboard/ops"
                  title={sidebarCollapsed ? 'Ops Center' : undefined}
                  className={`group flex items-center gap-3 rounded-lg transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/ops')
                      ? 'bg-gradient-to-r from-emerald-500/20 to-green-500/10 text-emerald-400 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <ShieldAlert className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                    pathname?.startsWith('/dashboard/ops') ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-medium">Ops Center</span>}
                </Link>
              </div>
            )}

            {/* CMS Section */}
            {(isCmsStaff && cmsNavigation.length > 0) && (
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
            )}

            {/* Social Section */}
            {(isSocialStaff && socialNavigation.length > 0) && (
              <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
                <button
                  onClick={() => setSocialExpanded(!socialExpanded)}
                  title={sidebarCollapsed ? 'Quản lý Social' : undefined}
                  className={`flex items-center w-full rounded-lg transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/social')
                      ? 'bg-gradient-to-r from-violet-500/15 to-purple-500/10 text-violet-400'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                      pathname?.startsWith('/dashboard/social') ? 'text-violet-400' : 'text-slate-500'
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
            )}

            {/* Missions Section */}
            {isCmsStaff && (
              <div className={`mt-1 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
                <Link
                  href="/dashboard/missions"
                  title={sidebarCollapsed ? 'Nhiệm vụ' : undefined}
                  className={`group flex items-center gap-3 rounded-lg transition-all duration-200 ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
                  } ${
                    pathname?.startsWith('/dashboard/missions')
                      ? 'bg-gradient-to-r from-orange-500/20 to-amber-500/10 text-orange-400 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Gift className={`flex-shrink-0 ${sidebarCollapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'} ${
                    pathname?.startsWith('/dashboard/missions') ? 'text-orange-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`} />
                  {!sidebarCollapsed && <span className="text-[13px] font-medium">Nhiệm vụ</span>}
                </Link>
              </div>
            )}
          </nav>

          {/* Sidebar Footer — User */}
          <div className={`border-t border-white/[0.06] ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
            {!sidebarCollapsed ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white/[0.04]">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center flex-shrink-0 ring-2 ring-emerald-500/20">
                    <span className="text-white font-bold text-sm">
                      {user?.fullName?.charAt(0)?.toUpperCase() || 'S'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-white truncate">{user?.fullName || 'Staff'}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    <span className={`inline-block mt-0.5 px-1.5 py-0.5 text-[10px] rounded-full font-medium ${roleBadge.color}`}>
                      {roleBadge.text}
                    </span>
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
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center ring-2 ring-emerald-500/20">
                  <span className="text-white font-bold text-sm">
                    {user?.fullName?.charAt(0)?.toUpperCase() || 'S'}
                  </span>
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
              <span className={`hidden sm:inline-flex items-center px-2.5 py-1 text-xs rounded-full font-medium ${
                roleBadge.color.replace('/20', '/10').replace('/400', '/600')
              }`}>
                {roleBadge.text}
              </span>
              <div className="lg:hidden flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xs">{user?.fullName?.charAt(0)?.toUpperCase() || 'S'}</span>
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
