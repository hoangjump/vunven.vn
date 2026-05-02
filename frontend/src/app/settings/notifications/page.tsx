'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { notificationPrefService } from '@/lib/api';
import { ArrowLeft, Bell, BellOff, Save, Loader2 } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface NotificationPreferences {
  cashback_confirmed: { telegram: boolean; email: boolean; push: boolean };
  cashback_pending: { telegram: boolean; email: boolean; push: boolean };
  withdrawal_approved: { telegram: boolean; email: boolean; push: boolean };
  withdrawal_rejected: { telegram: boolean; email: boolean; push: boolean };
  daily_checkin_reminder: { telegram: boolean; email: boolean; push: boolean };
  promotion: { telegram: boolean; email: boolean; push: boolean };
  system_announcement: { telegram: boolean; email: boolean; push: boolean };
  price_alert: { telegram: boolean; email: boolean; push: boolean };
  support_ticket_reply: { telegram: boolean; email: boolean; push: boolean };
  [key: string]: { telegram: boolean; email: boolean; push: boolean };
}

const NOTIFICATION_LABELS: Record<string, { label: string; desc: string }> = {
  cashback_confirmed: { label: 'Hạt gạo thưởng được duyệt', desc: 'Khi đơn tích hạt gạo được xác nhận' },
  cashback_pending: { label: 'Hạt gạo thưởng chờ duyệt', desc: 'Khi có đơn tích hạt gạo mới' },
  withdrawal_approved: { label: 'Đổi thưởng thành công', desc: 'Khi yêu cầu đổi thưởng được duyệt' },
  withdrawal_rejected: { label: 'Đổi thưởng bị từ chối', desc: 'Khi yêu cầu đổi thưởng bị từ chối' },
  daily_checkin_reminder: { label: 'Nhắc điểm danh', desc: 'Nhắc nhở điểm danh hàng ngày' },
  promotion: { label: 'Khuyến mãi', desc: 'Thông báo deal, mã giảm giá' },
  system_announcement: { label: 'Thông báo hệ thống', desc: 'Thông báo quan trọng từ VunVen' },
  price_alert: { label: 'Cảnh báo giá', desc: 'Khi sản phẩm theo dõi giảm giá' },
  support_ticket_reply: { label: 'Phản hồi hỗ trợ', desc: 'Khi nhận được trả lời từ hỗ trợ' },
};

const CHANNELS: { key: 'telegram' | 'email' | 'push'; label: string }[] = [
  { key: 'telegram', label: 'Telegram' },
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
];

export default function NotificationsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchPreferences = useCallback(async () => {
    try {
      setLoading(true);
      const res = await notificationPrefService.getPreferences();
      setPreferences(res.data || null);
    } catch {
      toast.error('Không thể tải tuỳ chỉnh thông báo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchPreferences();
  }, [isAuthenticated, fetchPreferences, router]);

  const handleToggle = (type: string, channel: 'telegram' | 'email' | 'push') => {
    if (!preferences) return;
    setPreferences({
      ...preferences,
      [type]: {
        ...preferences[type],
        [channel]: !preferences[type][channel],
      },
    });
  };

  const handleToggleAll = (channel: 'telegram' | 'email' | 'push') => {
    if (!preferences) return;
    const allEnabled = Object.keys(NOTIFICATION_LABELS).every(type => preferences[type]?.[channel]);
    const updated = { ...preferences };
    Object.keys(NOTIFICATION_LABELS).forEach(type => {
      if (updated[type]) {
        (updated[type] as Record<string, boolean>)[channel] = !allEnabled;
      }
    });
    setPreferences(updated);
  };

  const handleSave = async () => {
    if (!preferences) return;
    try {
      setSaving(true);
      await notificationPrefService.updatePreferences(preferences);
      toast.success('Đã lưu tuỳ chỉnh thông báo');
    } catch {
      toast.error('Không thể lưu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="text-gray-400 hover:text-gray-600">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">Tuỳ chỉnh thông báo</h1>
              <p className="text-gray-500 mt-1">Bật/tắt thông báo theo loại và kênh gửi</p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving || !preferences}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors font-medium"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : !preferences ? (
          <div className="text-center py-20 text-gray-500">
            <BellOff className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>Chưa có cài đặt thông báo</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-[1fr_80px_80px_80px] gap-2 px-4 py-3 bg-gray-50 border-b text-xs font-semibold text-gray-500 uppercase">
              <div>Loại thông báo</div>
              {CHANNELS.map((ch) => (
                <div key={ch.key} className="text-center">
                  <button
                    onClick={() => handleToggleAll(ch.key)}
                    className="hover:text-orange-500 transition-colors"
                    title={`Bật/tắt tất cả ${ch.label}`}
                  >
                    {ch.label}
                  </button>
                </div>
              ))}
            </div>

            {/* Rows */}
            {Object.entries(NOTIFICATION_LABELS).map(([type, { label, desc }]) => (
              <div key={type} className="grid grid-cols-[1fr_80px_80px_80px] gap-2 px-4 py-3 border-b last:border-b-0 items-center hover:bg-gray-50/50">
                <div>
                  <p className="text-sm font-medium text-gray-900">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
                {CHANNELS.map((ch) => (
                  <div key={ch.key} className="flex justify-center">
                    <button
                      onClick={() => handleToggle(type, ch.key)}
                      className={`w-10 h-6 rounded-full transition-colors relative ${
                        preferences[type]?.[ch.key] ? 'bg-orange-500' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                          preferences[type]?.[ch.key] ? 'translate-x-4' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
