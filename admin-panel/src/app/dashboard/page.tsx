'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import Link from 'next/link';
import { adminService } from '@/lib/api';
import { 
  Users, DollarSign, ShoppingCart, TrendingUp,
  Settings, Database, CreditCard, UserCheck, Clock, AlertCircle
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalMerchants: number;
  totalTransactions: number;
  pendingTransactions: number;
  pendingWithdrawals: number;
  totalCashbackPaid: number;
  totalWithdrawalsPaid: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    async function fetchStats() {
      try {
        setLoading(true);
        const response = await adminService.getStats();
        if (response.success) {
          setStats(response.data);
        }
      } catch (err: any) {
        console.error('Failed to fetch stats:', err);
        setError(err.response?.data?.message || 'Không thể tải dữ liệu');
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      fetchStats();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const statCards = stats ? [
    {
      title: 'Tổng người dùng',
      value: formatNumber(stats.totalUsers),
      icon: Users,
      color: 'bg-blue-500',
      subtext: `${stats.totalMerchants} merchants hoạt động`,
    },
    {
      title: 'Cashback đã thanh toán',
      value: formatCurrency(stats.totalCashbackPaid),
      icon: DollarSign,
      color: 'bg-green-500',
      subtext: `Đổi thưởng: ${formatCurrency(stats.totalWithdrawalsPaid)}`,
    },
    {
      title: 'Tổng giao dịch',
      value: formatNumber(stats.totalTransactions),
      icon: ShoppingCart,
      color: 'bg-purple-500',
      subtext: `${stats.pendingTransactions} đang chờ duyệt`,
    },
    {
      title: 'Yêu cầu đổi thưởng',
      value: formatNumber(stats.pendingWithdrawals),
      icon: Clock,
      color: 'bg-orange-500',
      subtext: 'Đang chờ xử lý',
    },
  ] : [];

  const quickActions = [
    {
      title: 'Platform Configs',
      description: 'Quản lý Shopee Cookie & API',
      icon: Database,
      href: '/dashboard/platforms',
      color: 'bg-red-500',
    },
    {
      title: 'Quản lý người dùng',
      description: 'Xem & chỉnh sửa user',
      icon: UserCheck,
      href: '/dashboard/users',
      color: 'bg-blue-500',
    },
    {
      title: 'Giao dịch',
      description: 'Duyệt & theo dõi transactions',
      icon: CreditCard,
      href: '/dashboard/transactions',
      color: 'bg-green-500',
    },
    {
      title: 'Đổi thưởng',
      description: 'Xử lý yêu cầu đổi thưởng',
      icon: DollarSign,
      href: '/dashboard/withdrawals',
      color: 'bg-yellow-500',
    },
    {
      title: 'Cài đặt',
      description: 'Cấu hình hệ thống',
      icon: Settings,
      href: '/dashboard/settings',
      color: 'bg-gray-500',
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-2">
            Chào mừng trở lại, <span className="font-semibold">{user?.fullName}</span>
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            [...Array(4)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow p-6 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-24 mb-4"></div>
                    <div className="h-8 bg-gray-200 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-28"></div>
                  </div>
                  <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                </div>
              </div>
            ))
          ) : (
            statCards.map((stat, index) => (
              <div key={index} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-500">{stat.title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
                    <p className="text-sm text-gray-500 mt-2">{stat.subtext}</p>
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {quickActions.map((action, index) => (
              <Link
                key={index}
                href={action.href}
                className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-all hover:-translate-y-1"
              >
                <div className={`${action.color} p-3 rounded-lg inline-block mb-3`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900">{action.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Summary Cards */}
        {stats && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Items */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Cần xử lý</h3>
              <div className="space-y-4">
                <Link href="/dashboard/transactions" className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition">
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-yellow-600" />
                    <span className="text-gray-700">Giao dịch chờ duyệt</span>
                  </div>
                  <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    {stats.pendingTransactions}
                  </span>
                </Link>
                <Link href="/dashboard/withdrawals" className="flex items-center justify-between p-3 bg-orange-50 rounded-lg hover:bg-orange-100 transition">
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-5 w-5 text-orange-600" />
                    <span className="text-gray-700">Yêu cầu đổi thưởng</span>
                  </div>
                  <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    {stats.pendingWithdrawals}
                  </span>
                </Link>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tổng quan hệ thống</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Tổng người dùng</span>
                  <span className="font-semibold text-gray-900">{formatNumber(stats.totalUsers)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Merchants hoạt động</span>
                  <span className="font-semibold text-gray-900">{formatNumber(stats.totalMerchants)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Tổng giao dịch</span>
                  <span className="font-semibold text-gray-900">{formatNumber(stats.totalTransactions)}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-4">
                  <span className="text-gray-600">Cashback đã thanh toán</span>
                  <span className="font-semibold text-green-600">{formatCurrency(stats.totalCashbackPaid)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Đã đổi thưởng</span>
                  <span className="font-semibold text-blue-600">{formatCurrency(stats.totalWithdrawalsPaid)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
