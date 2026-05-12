'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  Settings, Sliders, ShoppingCart, Link2, Shield, Coins
} from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamic imports to reduce initial bundle
const GeneralSettings = dynamic(() => import('@/components/settings/GeneralSettings'), {
  loading: () => <TabLoading />,
});
const ShopeeSettings = dynamic(() => import('@/components/settings/ShopeeSettings'), {
  loading: () => <TabLoading />,
});
const AccessTradeSettings = dynamic(() => import('@/components/settings/AccessTradeSettings'), {
  loading: () => <TabLoading />,
});
const SecuritySettings = dynamic(() => import('@/components/settings/SecuritySettings').then(m => ({ default: m.SecuritySettings })), {
  loading: () => <TabLoading />,
});

function TabLoading() {
  return (
    <div className="flex justify-center py-12">
      <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  );
}

type TabId = 'general' | 'rank' | 'shopee' | 'accesstrade' | 'security';

interface Tab {
  id: TabId;
  name: string;
  icon: React.ElementType;
  color: string;
  description: string;
}

const tabs: Tab[] = [
  {
    id: 'general',
    name: 'Cài đặt chung',
    icon: Sliders,
    color: 'blue',
    description: 'Cấu hình hệ thống, cashback, thông báo'
  },
  {
    id: 'shopee',
    name: 'Shopee Reports',
    icon: ShoppingCart,
    color: 'orange',
    description: 'Cookie/API cho báo cáo và order sync'
  },
  {
    id: 'accesstrade',
    name: 'AccessTrade',
    icon: Link2,
    color: 'green',
    description: 'Quản lý tích hợp AccessTrade API'
  },
  {
    id: 'security',
    name: 'Bảo mật',
    icon: Shield,
    color: 'red',
    description: 'MFA, security settings, account protection'
  },
];

const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
  blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-500' },
  yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-500' },
  green: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-500' },
  red: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-500' },
};

// Inner component that uses useSearchParams
function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabId>('general');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Get tab from URL query parameter
  useEffect(() => {
    const tab = searchParams.get('tab') as TabId;
    if (tab === 'rank') {
      setActiveTab('rank');
      return;
    }
    if (tab && tabs.find(t => t.id === tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Update URL when tab changes
  const handleTabChange = (tabId: TabId) => {
    setActiveTab(tabId);
    router.push(`/dashboard/settings?tab=${tabId}`, { scroll: false });
  };

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="min-h-screen">
        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-lg">
              <Settings className="h-6 w-6 text-gray-700" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
              <p className="text-gray-500 text-sm">Quản lý tất cả cấu hình hệ thống tại đây</p>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white rounded-xl border mb-6">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const colors = colorClasses[tab.color];
              const Icon = tab.icon;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-2 px-5 py-4 border-b-2 transition-all min-w-fit ${
                    isActive 
                      ? `${colors.border} ${colors.bg}` 
                      : 'border-transparent hover:bg-gray-50'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? colors.text : 'text-gray-400'}`} />
                  <div className="text-left">
                    <p className={`font-medium text-sm ${isActive ? colors.text : 'text-gray-700'}`}>
                      {tab.name}
                    </p>
                    <p className="text-xs text-gray-500 hidden md:block">
                      {tab.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl border p-6">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'rank' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-amber-100 p-2">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Cấu hình Rank đã chuyển sang Hạt gạo</h2>
                  <p className="mt-2 text-sm">
                    Rank cashback hiện được quản lý cùng tỷ giá và quà tặng tại trang Quản lý hạt gạo để tránh chỉnh trùng nhiều nơi.
                  </p>
                  <button
                    onClick={() => router.push('/dashboard/coins')}
                    className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
                  >
                    Mở Quản lý hạt gạo
                  </button>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'shopee' && <ShopeeSettings />}
          {activeTab === 'accesstrade' && <AccessTradeSettings />}
          {activeTab === 'security' && <SecuritySettings />}
        </div>
      </div>
    </AdminLayout>
  );
}

// Main export with Suspense boundary
export default function UnifiedSettingsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SettingsContent />
    </Suspense>
  );
}
