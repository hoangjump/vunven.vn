'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { UserNotification } from '@/types';
import { getRelativeTime } from '@/lib/utils';
import {
  BellIcon,
  CheckIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

async function getNotifications() {
  const response = await api.get('/api/notifications');
  return response.data.data || response.data;
}

async function markAsRead(id: number) {
  const response = await api.patch(`/api/notifications/${id}/read`);
  return response.data;
}

async function markAllAsRead() {
  const response = await api.patch('/api/notifications/read-all');
  return response.data;
}

export default function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const { data: notifications = [], isLoading } = useQuery<UserNotification[]>({
    queryKey: ['notifications'],
    queryFn: getNotifications,
    enabled: isAuthenticated,
  });

  const markReadMutation = useMutation({
    mutationFn: markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (!isAuthenticated) {
    return null;
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'cashback':
        return '💰';
      case 'withdrawal':
        return '🏦';
      case 'promotion':
        return '🎉';
      default:
        return '📢';
    }
  };

  return (
    <div className="py-8">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <BellIcon className="w-8 h-8 text-primary-600" />
            <h1 className="text-2xl font-bold text-gray-900">Thông báo</h1>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {unreadCount} mới
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllReadMutation.mutate()}
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              <CheckIcon className="w-4 h-4" />
              Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>

        {/* Notifications */}
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-gray-200 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.notificationId}
                className={`card p-4 transition ${
                  !notification.isRead
                    ? 'bg-primary-50 border-primary-200'
                    : ''
                }`}
              >
                <div className="flex gap-4">
                  <div className="text-2xl">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-grow">
                    <h3
                      className={`font-semibold ${
                        !notification.isRead
                          ? 'text-gray-900'
                          : 'text-gray-700'
                      }`}
                    >
                      {notification.title}
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      {getRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    {!notification.isRead && (
                      <button
                        onClick={() =>
                          markReadMutation.mutate(notification.notificationId)
                        }
                        className="text-primary-600 hover:text-primary-700 p-1"
                        title="Đánh dấu đã đọc"
                      >
                        <CheckIcon className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
                {notification.linkUrl && (
                  <a
                    href={notification.linkUrl}
                    className="inline-block mt-3 text-sm text-primary-600 hover:text-primary-700 font-medium"
                  >
                    Xem chi tiết →
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <BellIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Không có thông báo nào</p>
          </div>
        )}
      </div>
    </div>
  );
}
