'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Settings,
  FileText,
  Key,
  CreditCard,
  Image,
  Menu,
  X,
  Crown,
  Zap,
  Rocket,
  ChevronLeft,
} from 'lucide-react';

interface PartnerProfile {
  displayName?: string;
  tier?: string;
}

const sidebarLinks = [
  { href: '/partner/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/partner/dashboard/pages', label: 'Landing Pages', icon: FileText },
  { href: '/partner/dashboard/api-keys', label: 'API Keys', icon: Key },
  { href: '/partner/dashboard/settings', label: 'Cài đặt', icon: Settings },
  { href: '/partner/dashboard/subscription', label: 'Gói dịch vụ', icon: CreditCard },
];

function TierBadge({ tier }: { tier: string }) {
  const config: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
    free: { icon: Rocket, color: 'text-gray-600', bg: 'bg-gray-100' },
    pro: { icon: Zap, color: 'text-orange-600', bg: 'bg-orange-100' },
    ultra: { icon: Crown, color: 'text-purple-600', bg: 'bg-purple-100' },
  };
  const c = config[tier] || config.free;
  const Icon = c.icon;

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${c.color} ${c.bg}`}>
      <Icon className="w-3.5 h-3.5" />
      {tier.charAt(0).toUpperCase() + tier.slice(1)}
    </span>
  );
}

export default function PartnerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // This will be populated by the dashboard page via context or prop drilling
  // For now we read from a simple approach
  const displayName = 'Partner';
  const tier = 'free';

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-gray-50">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed bottom-4 left-4 z-40">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-3 rounded-full bg-orange-500 text-white shadow-lg hover:bg-orange-600 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-xl">
            <div className="flex items-center justify-between p-4 border-b">
              <div>
                <p className="font-semibold text-gray-900">{displayName}</p>
                <TierBadge tier={tier} />
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <nav className="p-3 space-y-1">
              {sidebarLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== '/partner/dashboard' && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-orange-50 text-orange-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <link.icon className={`w-5 h-5 ${isActive ? 'text-orange-600' : 'text-gray-400'}`} />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop sidebar — static, not fixed */}
      <aside className="hidden lg:flex lg:flex-col w-64 flex-shrink-0 bg-white border-r">
        <div className="flex flex-col flex-1 pt-5 pb-4 sticky top-16">
          <div className="px-4 mb-6">
            <Link
              href="/partner"
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-3"
            >
              <ChevronLeft className="w-4 h-4" />
              Về trang Partner
            </Link>
            <div>
              <p className="font-semibold text-gray-900 text-lg">{displayName}</p>
              <TierBadge tier={tier} />
            </div>
          </div>
          <nav className="flex-1 px-3 space-y-1">
            {sidebarLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== '/partner/dashboard' && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-orange-50 text-orange-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <link.icon className={`w-5 h-5 ${isActive ? 'text-orange-600' : 'text-gray-400'}`} />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">
        <div className="py-6 px-4 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
