'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { userDeviceService } from '@/lib/api';
import {
  ArrowLeft, Smartphone, Monitor, Tablet,
  Shield, ShieldCheck, ShieldX, Trash2,
  User, Bell, History, Key, LogOut,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Device {
  id: number;
  deviceId: string;
  deviceName: string;
  deviceType: string;
  browser: string;
  os: string;
  isTrusted: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export default function DevicesPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDevices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await userDeviceService.getMyDevices();
      setDevices(res.data || []);
    } catch {
      toast.error('Không thể tải danh sách thiết bị');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchDevices();
  }, [isAuthenticated, fetchDevices, router]);

  const handleToggleTrust = async (device: Device) => {
    try {
      if (device.isTrusted) {
        await userDeviceService.untrustDevice(device.deviceId);
        toast.success('Đã bỏ tin cậy thiết bị');
      } else {
        await userDeviceService.trustDevice(device.deviceId);
        toast.success('Đã đánh dấu tin cậy thiết bị');
      }
      setDevices(prev => prev.map(d => d.deviceId === device.deviceId ? { ...d, isTrusted: !d.isTrusted } : d));
    } catch {
      toast.error('Không thể cập nhật thiết bị');
    }
  };

  const handleRemove = async (deviceId: string) => {
    if (!confirm('Xoá thiết bị này? Bạn sẽ cần xác thực lại khi đăng nhập từ thiết bị này.')) return;
    try {
      await userDeviceService.removeDevice(deviceId);
      toast.success('Đã xoá thiết bị');
      setDevices(prev => prev.filter(d => d.deviceId !== deviceId));
    } catch {
      toast.error('Không thể xoá thiết bị');
    }
  };

  const getDeviceIcon = (type: string) => {
    if (type === 'mobile') return <Smartphone className="w-5 h-5" />;
    if (type === 'tablet') return <Tablet className="w-5 h-5" />;
    return <Monitor className="w-5 h-5" />;
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const trustedDevices = devices.filter(d => d.isTrusted);
  const otherDevices = devices.filter(d => !d.isTrusted);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Mobile header */}
      <div className="md:hidden bg-canvas border-b border-hairline">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="text-vv-textMuted hover:text-ink">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-display-sm text-ink">Thiết bị của tôi</h1>
              <p className="text-body-sm text-vv-textMuted mt-0.5">Quản lý các thiết bị đã đăng nhập</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-[1280px]">
        <div className="grid grid-cols-1 gap-8 desktop:grid-cols-[240px_1fr]">
          {/* Left sidebar */}
          <aside className="hidden desktop:block">
            <nav className="sticky top-24 space-y-1">
              <Link href="/profile" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <User className="h-4 w-4" />Hồ sơ
              </Link>
              <Link href="/settings/notifications" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <Bell className="h-4 w-4" />Thông báo
              </Link>
              <Link href="/settings/sessions" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <Shield className="h-4 w-4" />Phiên đăng nhập
              </Link>
              <Link href="/settings/devices" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm font-medium text-ink bg-surface-soft">
                <Smartphone className="h-4 w-4" />Thiết bị
              </Link>
              <Link href="/settings/login-history" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <History className="h-4 w-4" />Lịch sử đăng nhập
              </Link>
              <Link href="/change-password" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <Key className="h-4 w-4" />Đổi mật khẩu
              </Link>
              <div className="pt-2 border-t border-hairline mt-2">
                <Link href="/profile" className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-vv-error hover:bg-surface-soft">
                  <LogOut className="h-4 w-4" />Đăng xuất
                </Link>
              </div>
            </nav>
          </aside>

          {/* Content */}
          <div className="space-y-6">
            <div className="hidden desktop:block">
              <h1 className="text-display-lg text-ink">Thiết bị của tôi</h1>
              <p className="text-body-sm text-vv-textMuted mt-1">Quản lý các thiết bị đã đăng nhập vào tài khoản</p>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
              </div>
            ) : devices.length === 0 ? (
              <div className="rounded-md border border-hairline bg-canvas p-12 shadow-card text-center">
                <Shield className="w-12 h-12 mx-auto mb-4 text-vv-textMuted" />
                <p className="text-body-md text-vv-textMuted">Chưa có thiết bị nào được ghi nhận</p>
              </div>
            ) : (
              <>
                {trustedDevices.length > 0 && (
                  <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
                    <div className="px-6 py-4 border-b border-hairline flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-vv-success" />
                      <h2 className="text-title-md text-ink">Thiết bị tin cậy ({trustedDevices.length})</h2>
                    </div>
                    <div className="divide-y divide-hairline">
                      {trustedDevices.map((device) => (
                        <DeviceCard key={device.deviceId} device={device} onToggleTrust={handleToggleTrust} onRemove={handleRemove} getDeviceIcon={getDeviceIcon} formatDate={formatDate} />
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
                  <div className="px-6 py-4 border-b border-hairline">
                    <h2 className="text-title-md text-ink">
                      {trustedDevices.length > 0 ? `Thiết bị khác (${otherDevices.length})` : `Tất cả thiết bị (${devices.length})`}
                    </h2>
                  </div>
                  {otherDevices.length === 0 && trustedDevices.length > 0 ? (
                    <div className="p-6 text-center text-body-sm text-vv-textMuted">Tất cả thiết bị đều đã tin cậy</div>
                  ) : (
                    <div className="divide-y divide-hairline">
                      {otherDevices.map((device) => (
                        <DeviceCard key={device.deviceId} device={device} onToggleTrust={handleToggleTrust} onRemove={handleRemove} getDeviceIcon={getDeviceIcon} formatDate={formatDate} />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DeviceCard({
  device, onToggleTrust, onRemove, getDeviceIcon, formatDate,
}: {
  device: Device;
  onToggleTrust: (device: Device) => void;
  onRemove: (deviceId: string) => void;
  getDeviceIcon: (type: string) => React.ReactNode;
  formatDate: (date: string) => string;
}) {
  return (
    <div className={`p-4 flex items-center gap-4 ${device.isTrusted ? 'bg-surface-soft/50' : ''}`}>
      <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 ${device.isTrusted ? 'bg-surface-soft text-vv-success' : 'bg-surface-soft text-vv-textMuted'}`}>
        {getDeviceIcon(device.deviceType)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-body-sm font-medium text-ink">{device.deviceName || `${device.browser} trên ${device.os}`}</p>
        <p className="text-caption-sm text-vv-textMuted mt-0.5">{device.browser} • {device.os}</p>
        <p className="text-caption-sm text-vv-textMuted mt-0.5">Sử dụng: {formatDate(device.lastActiveAt)} • Thêm: {formatDate(device.createdAt)}</p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => onToggleTrust(device)}
          className={`p-2 rounded-sm transition-colors ${device.isTrusted ? 'text-vv-success hover:bg-surface-soft' : 'text-vv-textMuted hover:bg-surface-soft hover:text-vv-success'}`}
          title={device.isTrusted ? 'Bỏ tin cậy' : 'Đánh dấu tin cậy'}
        >
          {device.isTrusted ? <ShieldCheck className="w-4 h-4" /> : <ShieldX className="w-4 h-4" />}
        </button>
        <button
          onClick={() => onRemove(device.deviceId)}
          className="p-2 text-vv-textMuted hover:text-vv-error hover:bg-surface-soft rounded-sm transition-colors"
          title="Xoá thiết bị"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
