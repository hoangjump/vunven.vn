'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { UserNotification } from '@/types';
import { getRelativeTime } from '@/lib/utils';
import { FadeInView } from '@/components/ui/fade-in-view';
import {
  BellIcon,
  CheckIcon,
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
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-section">
        {/* Page heading */}
        <FadeInView direction="up">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <h1 className="text-display-lg text-ink">Thông báo</h1>
              {unreadCount > 0 && (
                <span className="bg-vv-orange text-on-primary text-badge px-2 py-1 rounded-full">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllReadMutation.mutate()}
                className="text-body-sm text-vv-orange hover:text-vv-orangeHover flex items-center gap-1 transition-colors"
              >
                <CheckIcon className="w-4 h-4" />
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>
        </FadeInView>

        {/* Notifications list */}
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-surface-soft rounded-md animate-pulse"
              />
            ))}
          </div>
        ) : notifications.length > 0 ? (
          <FadeInView direction="up" delay={0.1}>
            <div className="divide-y divide-hairline border border-hairline rounded-md overflow-hidden">
              {notifications.map((notification) => (
                <div
                  key={notification.notificationId}
                  className={`p-4 transition ${
                    !notification.isRead ? 'bg-surface-soft' : 'bg-canvas'
                  }`}
                >
                  <div className="flex gap-4">
                    <div className="text-2xl flex-shrink-0">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-grow min-w-0">
                      <h3
                        className={`text-title-md ${
                          !notification.isRead ? 'text-ink' : 'text-vv-textMuted'
                        }`}
                      >
                        {notification.title}
                      </h3>
                      <p className="text-body-sm text-vv-textMuted mt-1">
                        {notification.message}
                      </p>
                      <p className="text-caption-sm text-vv-textMuted mt-2">
                        {getRelativeTime(notification.createdAt)}
                      </p>
                      {notification.linkUrl && (
                        <a
                          href={notification.linkUrl}
                          className="inline-block mt-2 text-body-sm text-vv-orange hover:text-vv-orangeHover font-medium transition-colors"
                        >
                          Xem chi tiết →
                        </a>
                      )}
                    </div>
                    <div className="flex items-start flex-shrink-0">
                      {!notification.isRead && (
                        <button
                          onClick={() =>
                            markReadMutation.mutate(notification.notificationId)
                          }
                          className="text-vv-orange hover:text-vv-orangeHover p-1 transition-colors"
                          title="Đánh dấu đã đọc"
                          aria-label="Đánh dấu đã đọc"
                        >
                          <CheckIcon className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </FadeInView>
        ) : (
          <FadeInView direction="up" delay={0.1}>
            <div className="text-center py-16">
              <BellIcon className="w-16 h-16 text-vv-textMuted mx-auto mb-4" />
              <p className="text-body-md text-vv-textMuted">Không có thông báo nào</p>
            </div>
          </FadeInView>
        )}
      </div>
    </div>
  );
}
