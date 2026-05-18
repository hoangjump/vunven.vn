'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { priceAlertService } from '@/lib/api';
import {
  ArrowLeft, Bell, BellOff, Trash2, Pause, Play,
  TrendingDown, ExternalLink, Loader2
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface PriceAlert {
  id: number;
  product_name: string;
  product_url: string;
  product_image: string;
  current_price: number;
  target_price: number;
  platform: string;
  is_active: boolean;
  is_triggered: boolean;
  triggered_at: string | null;
  created_at: string;
}

export default function PriceAlertsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await priceAlertService.getMyAlerts();
      setAlerts(res.data?.items || res.data || []);
    } catch {
      toast.error('Không thể tải danh sách cảnh báo giá');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchAlerts();
  }, [isAuthenticated, fetchAlerts, router]);

  const handleTogglePause = async (id: number) => {
    try {
      const alert = alerts.find(a => a.id === id);
      await priceAlertService.update(id, { isActive: !alert?.is_active });
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_active: !a.is_active } : a));
      toast.success('Đã cập nhật');
    } catch {
      toast.error('Không thể cập nhật');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xoá cảnh báo giá này?')) return;
    try {
      await priceAlertService.delete(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
      toast.success('Đã xoá cảnh báo');
    } catch {
      toast.error('Không thể xoá');
    }
  };

  const formatPrice = (price: number) => price.toLocaleString('vi-VN') + 'đ';

  const activeAlerts = alerts.filter(a => a.is_active && !a.is_triggered);
  const triggeredAlerts = alerts.filter(a => a.is_triggered);
  const pausedAlerts = alerts.filter(a => !a.is_active && !a.is_triggered);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="bg-canvas border-b border-hairline">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-vv-textMuted hover:text-ink">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-ink">Cảnh báo giá</h1>
              <p className="text-vv-textMuted mt-1">Theo dõi giá sản phẩm và nhận thông báo khi giảm</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-20 text-vv-textMuted">
            <Bell className="w-12 h-12 mx-auto mb-4 text-vv-textMuted" />
            <p className="mb-2">Bạn chưa có cảnh báo giá nào</p>
            <p className="text-sm">Tạo cảnh báo từ trang sản phẩm để theo dõi giá</p>
          </div>
        ) : (
          <>
            {/* Triggered */}
            {triggeredAlerts.length > 0 && (
              <div className="mb-8">
                <h2 className="text-sm font-semibold text-green-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4" /> Đã giảm giá ({triggeredAlerts.length})
                </h2>
                <div className="space-y-3">
                  {triggeredAlerts.map(alert => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onToggle={handleTogglePause}
                      onDelete={handleDelete}
                      formatPrice={formatPrice}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Active */}
            {activeAlerts.length > 0 && (
              <div className="mb-8">
                <h2 className="text-sm font-semibold text-vv-textMuted uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-vv-orange" /> Đang theo dõi ({activeAlerts.length})
                </h2>
                <div className="space-y-3">
                  {activeAlerts.map(alert => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onToggle={handleTogglePause}
                      onDelete={handleDelete}
                      formatPrice={formatPrice}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Paused */}
            {pausedAlerts.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-vv-textMuted uppercase tracking-wider mb-3 flex items-center gap-2">
                  <BellOff className="w-4 h-4" /> Tạm dừng ({pausedAlerts.length})
                </h2>
                <div className="space-y-3">
                  {pausedAlerts.map(alert => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onToggle={handleTogglePause}
                      onDelete={handleDelete}
                      formatPrice={formatPrice}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function AlertCard({
  alert, onToggle, onDelete, formatPrice,
}: {
  alert: PriceAlert;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  formatPrice: (p: number) => string;
}) {
  const priceReached = alert.current_price <= alert.target_price;

  return (
    <div className={`bg-canvas rounded-md border border-hairline p-4 flex gap-4 shadow-card ${alert.is_triggered ? 'border-green-200 bg-green-50/30' : !alert.is_active ? 'opacity-60' : ''}`}>
      {alert.product_image && (
        <img
          src={alert.product_image}
          alt={alert.product_name}
          className="w-16 h-16 rounded-sm object-cover flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-ink text-sm line-clamp-2">{alert.product_name}</p>
        <div className="flex items-center gap-3 mt-1">
          <span className="text-sm">
            Hiện: <span className={`font-semibold ${priceReached ? 'text-green-600' : 'text-ink'}`}>{formatPrice(alert.current_price)}</span>
          </span>
          <span className="text-sm text-vv-textMuted">
            Mục tiêu: <span className="font-medium">{formatPrice(alert.target_price)}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-vv-textMuted bg-surface-soft px-2 py-0.5 rounded-full capitalize">{alert.platform}</span>
          {alert.is_triggered && (
            <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
              <TrendingDown className="w-3 h-3" /> Đã giảm!
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col items-center gap-1 flex-shrink-0">
        {alert.product_url && (
          <a
            href={alert.product_url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-vv-textMuted hover:text-blue-500 hover:bg-blue-50 rounded-sm transition-colors"
            title="Xem sản phẩm"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
        {!alert.is_triggered && (
          <button
            onClick={() => onToggle(alert.id)}
            className={`p-2 rounded-sm transition-colors ${alert.is_active ? 'text-vv-orange hover:bg-orange-50' : 'text-vv-textMuted hover:bg-surface-soft'}`}
            title={alert.is_active ? 'Tạm dừng' : 'Tiếp tục'}
          >
            {alert.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        )}
        <button
          onClick={() => onDelete(alert.id)}
          className="p-2 text-vv-textMuted hover:text-red-500 hover:bg-red-50 rounded-sm transition-colors"
          title="Xoá"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
