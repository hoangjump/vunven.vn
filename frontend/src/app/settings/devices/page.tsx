'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { userDeviceService } from '@/lib/api';
import { ArrowLeft, Smartphone, Monitor, Tablet, Shield, ShieldCheck, ShieldX, Trash2 } from 'lucide-react';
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const trustedDevices = devices.filter(d => d.isTrusted);
  const otherDevices = devices.filter(d => !d.isTrusted);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="text-gray-400 hover:text-gray-600">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Thiết bị của tôi</h1>
              <p className="text-gray-500 mt-1">Quản lý các thiết bị đã đăng nhập vào tài khoản</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : devices.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <Shield className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>Chưa có thiết bị nào được ghi nhận</p>
          </div>
        ) : (
          <>
            {/* Trusted Devices */}
            {trustedDevices.length > 0 && (
              <div className="mb-8">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-500" />
                  Thiết bị tin cậy ({trustedDevices.length})
                </h2>
                <div className="space-y-3">
                  {trustedDevices.map((device) => (
                    <DeviceCard
                      key={device.deviceId}
                      device={device}
                      onToggleTrust={handleToggleTrust}
                      onRemove={handleRemove}
                      getDeviceIcon={getDeviceIcon}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Other Devices */}
            <div>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                {trustedDevices.length > 0 ? `Thiết bị khác (${otherDevices.length})` : `Tất cả thiết bị (${devices.length})`}
              </h2>
              {otherDevices.length === 0 && trustedDevices.length > 0 ? (
                <div className="bg-white rounded-xl border p-6 text-center text-gray-500 text-sm">
                  Tất cả thiết bị đều đã tin cậy
                </div>
              ) : (
                <div className="space-y-3">
                  {otherDevices.map((device) => (
                    <DeviceCard
                      key={device.deviceId}
                      device={device}
                      onToggleTrust={handleToggleTrust}
                      onRemove={handleRemove}
                      getDeviceIcon={getDeviceIcon}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function DeviceCard({
  device,
  onToggleTrust,
  onRemove,
  getDeviceIcon,
  formatDate,
}: {
  device: { id: number; deviceId: string; deviceName: string; deviceType: string; browser: string; os: string; isTrusted: boolean; lastActiveAt: string; createdAt: string };
  onToggleTrust: (device: any) => void;
  onRemove: (deviceId: string) => void;
  getDeviceIcon: (type: string) => React.ReactNode;
  formatDate: (date: string) => string;
}) {
  return (
    <div className={`bg-white rounded-xl border p-4 flex items-center gap-4 ${device.isTrusted ? 'border-green-200' : ''}`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${device.isTrusted ? 'bg-green-50 text-green-500' : 'bg-gray-100 text-gray-500'}`}>
        {getDeviceIcon(device.deviceType)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">
          {device.deviceName || `${device.browser} trên ${device.os}`}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          {device.browser} • {device.os}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          Sử dụng: {formatDate(device.lastActiveAt)} • Thêm: {formatDate(device.createdAt)}
        </p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => onToggleTrust(device)}
          className={`p-2 rounded-lg transition-colors ${device.isTrusted ? 'text-green-500 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-50 hover:text-green-500'}`}
          title={device.isTrusted ? 'Bỏ tin cậy' : 'Đánh dấu tin cậy'}
        >
          {device.isTrusted ? <ShieldCheck className="w-4 h-4" /> : <ShieldX className="w-4 h-4" />}
        </button>
        <button
          onClick={() => onRemove(device.deviceId)}
          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          title="Xoá thiết bị"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
