'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { staffApi } from '@/lib/api';
import StaffLayout from '@/components/layout/StaffLayout';
import {
  FileText,
  Briefcase,
  MessageSquare,
  Users2,
  HelpCircle,
  MessageCircle,
  Hash,
  Clock,
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, hasPermission, permissions, setPermissions } = useAuthStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    // Re-fetch permissions if empty (fallback if login fetch failed)
    if (permissions.length === 0 && user?.role !== 'super_admin') {
      setLoading(true);
      staffApi.getMyPermissions()
        .then((res) => {
          if (res.success && res.data?.permissions) {
            setPermissions(res.data.permissions);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch permissions:', err);
        })
        .finally(() => setLoading(false));
    }
  }, [isAuthenticated, router, permissions.length, user?.role]);

  if (!isAuthenticated) return null;

  const cmsModules = [
    { 
      name: 'Bài viết', 
      description: 'Quản lý bài viết blog', 
      href: '/dashboard/cms/posts', 
      icon: FileText, 
      module: 'cms_posts',
      color: 'bg-blue-500'
    },
    { 
      name: 'Tuyển dụng', 
      description: 'Quản lý tin tuyển dụng', 
      href: '/dashboard/cms/careers', 
      icon: Briefcase, 
      module: 'cms_careers',
      color: 'bg-green-500'
    },
    { 
      name: 'Liên hệ', 
      description: 'Xem tin nhắn liên hệ', 
      href: '/dashboard/cms/contacts', 
      icon: MessageSquare, 
      module: 'cms_contacts',
      color: 'bg-yellow-500'
    },
    { 
      name: 'Đối tác', 
      description: 'Quản lý yêu cầu đối tác', 
      href: '/dashboard/cms/partnerships', 
      icon: Users2, 
      module: 'cms_partnerships',
      color: 'bg-purple-500'
    },
    { 
      name: 'FAQ', 
      description: 'Quản lý câu hỏi thường gặp', 
      href: '/dashboard/cms/faqs', 
      icon: HelpCircle, 
      module: 'cms_faqs',
      color: 'bg-indigo-500'
    },
  ];

  const socialModules = [
    { 
      name: 'Social Feed', 
      description: 'Quản lý bài đăng cộng đồng', 
      href: '/dashboard/social/feed', 
      icon: MessageCircle, 
      module: 'social_feed',
      color: 'bg-pink-500'
    },
    { 
      name: 'Chat Zones', 
      description: 'Quản lý phòng chat', 
      href: '/dashboard/social/chat-zones', 
      icon: Hash, 
      module: 'chat_zones',
      color: 'bg-teal-500'
    },
  ];

  const accessibleCmsModules = cmsModules.filter(m => hasPermission(m.module, 'read'));
  const accessibleSocialModules = socialModules.filter(m => hasPermission(m.module, 'read'));

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-[#0f172a] to-[#1e293b] rounded-2xl p-6 text-white shadow-lg">
          <h1 className="text-2xl font-bold">Xin chào, {user?.fullName}!</h1>
          <p className="mt-1 text-slate-300">
            Chào mừng bạn đến với Staff Portal - nhanvien.vunven.vn
          </p>
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
            <Clock className="h-4 w-4" />
            <span>{new Date().toLocaleDateString('vi-VN', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</span>
          </div>
        </div>

        {/* CMS Modules */}
        {accessibleCmsModules.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quản lý CMS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {accessibleCmsModules.map((module) => (
                <Link
                  key={module.href}
                  href={module.href}
                  className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 group border border-gray-100 hover:border-gray-200"
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${module.color} text-white group-hover:scale-110 transition-transform`}>
                      <module.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{module.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{module.description}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Social Modules */}
        {accessibleSocialModules.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quản lý Social</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {accessibleSocialModules.map((module) => (
                <Link
                  key={module.href}
                  href={module.href}
                  className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 group border border-gray-100 hover:border-gray-200"
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${module.color} text-white group-hover:scale-110 transition-transform`}>
                      <module.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{module.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{module.description}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* No permissions */}
        {!loading && accessibleCmsModules.length === 0 && accessibleSocialModules.length === 0 && (
          <div className="bg-white rounded-xl p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <HelpCircle className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Chưa có quyền truy cập</h3>
            <p className="text-gray-500 mt-2">
              Liên hệ Admin để được cấp quyền truy cập các module.
            </p>
          </div>
        )}

        {/* Loading permissions */}
        {loading && (
          <div className="bg-white rounded-xl p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700 mx-auto mb-4"></div>
            <p className="text-gray-500">Đang tải quyền truy cập...</p>
          </div>
        )}
      </div>
    </StaffLayout>
  );
}
