'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import Link from 'next/link';
import { cmsAdminService, CmsStats } from '@/lib/api';
import {
  FileText,
  Briefcase,
  MessageSquare,
  Users2,
  HelpCircle,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export default function CmsDashboardPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState<CmsStats | null>(null);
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
        const response = await cmsAdminService.getStats();
        const data = response.data || response;
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          setStats(data);
        } else if (response.success && response.data) {
          setStats(response.data);
        }
      } catch (err: any) {
        console.error('Failed to fetch CMS stats:', err);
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

  const statCards = stats
    ? [
        {
          title: 'Bài viết',
          value: stats.totalPosts,
          icon: FileText,
          color: 'bg-blue-500',
          href: '/dashboard/cms/posts',
          subtext: 'Tổng số bài viết',
        },
        {
          title: 'Vị trí tuyển dụng',
          value: stats.totalCareers,
          icon: Briefcase,
          color: 'bg-green-500',
          href: '/dashboard/cms/careers',
          subtext: `${stats.openCareers} đang tuyển`,
        },
        {
          title: 'Liên hệ',
          value: stats.totalContacts,
          icon: MessageSquare,
          color: 'bg-purple-500',
          href: '/dashboard/cms/contacts',
          subtext: `${stats.pendingContacts} chờ xử lý`,
        },
        {
          title: 'Đối tác',
          value: stats.totalPartnerships,
          icon: Users2,
          color: 'bg-orange-500',
          href: '/dashboard/cms/partnerships',
          subtext: `${stats.pendingPartnerships} chờ duyệt`,
        },
        {
          title: 'FAQ',
          value: stats.totalFaqs,
          icon: HelpCircle,
          color: 'bg-cyan-500',
          href: '/dashboard/cms/faqs',
          subtext: 'Câu hỏi thường gặp',
        },
      ]
    : [];

  const quickActions = [
    {
      title: 'Tạo bài viết mới',
      description: 'Viết blog, tin tức, hướng dẫn',
      href: '/dashboard/cms/posts?action=create',
      icon: FileText,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Đăng tuyển dụng',
      description: 'Thêm vị trí tuyển dụng mới',
      href: '/dashboard/cms/careers?action=create',
      icon: Briefcase,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Xem liên hệ',
      description: `${stats?.pendingContacts || 0} tin nhắn chờ phản hồi`,
      href: '/dashboard/cms/contacts',
      icon: MessageSquare,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Duyệt đối tác',
      description: `${stats?.pendingPartnerships || 0} đơn chờ duyệt`,
      href: '/dashboard/cms/partnerships',
      icon: Users2,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý CMS</h1>
          <p className="text-gray-600">
            Quản lý nội dung website: bài viết, tuyển dụng, liên hệ, đối tác
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Stats Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-6 shadow-sm animate-pulse">
                <div className="h-12 w-12 bg-gray-200 rounded-lg mb-4" />
                <div className="h-4 w-20 bg-gray-200 rounded mb-2" />
                <div className="h-8 w-16 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {statCards.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className={`${card.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}>
                  <card.icon className="h-6 w-6 text-white" />
                </div>
                <p className="text-sm text-gray-600">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                <p className="text-sm text-gray-500 mt-1">{card.subtext}</p>
              </Link>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Thao tác nhanh</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 border border-gray-100"
              >
                <div className={`${action.bg} w-12 h-12 rounded-lg flex items-center justify-center mb-3`}>
                  <action.icon className={`h-6 w-6 ${action.color}`} />
                </div>
                <h3 className="font-semibold text-gray-900">{action.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Items */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-500" />
              Cần xử lý
            </h2>
            <div className="space-y-3">
              {stats?.pendingContacts ? (
                <Link
                  href="/dashboard/cms/contacts?status=pending"
                  className="flex items-center justify-between p-3 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-orange-600" />
                    <span className="text-gray-900">Liên hệ chờ phản hồi</span>
                  </div>
                  <span className="bg-orange-500 text-white px-2 py-1 rounded-full text-sm font-semibold">
                    {stats.pendingContacts}
                  </span>
                </Link>
              ) : null}
              {stats?.pendingPartnerships ? (
                <Link
                  href="/dashboard/cms/partnerships?status=pending"
                  className="flex items-center justify-between p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Users2 className="h-5 w-5 text-purple-600" />
                    <span className="text-gray-900">Đơn đối tác chờ duyệt</span>
                  </div>
                  <span className="bg-purple-500 text-white px-2 py-1 rounded-full text-sm font-semibold">
                    {stats.pendingPartnerships}
                  </span>
                </Link>
              ) : null}
              {!stats?.pendingContacts && !stats?.pendingPartnerships && (
                <div className="flex items-center justify-center p-6 text-gray-500">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
                  Không có mục nào cần xử lý
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity Placeholder */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Thống kê nhanh
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Tổng bài viết</span>
                <span className="font-semibold">{stats?.totalPosts || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Vị trí đang tuyển</span>
                <span className="font-semibold text-green-600">{stats?.openCareers || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Tổng FAQ</span>
                <span className="font-semibold">{stats?.totalFaqs || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Liên hệ trong tháng</span>
                <span className="font-semibold">{stats?.totalContacts || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
