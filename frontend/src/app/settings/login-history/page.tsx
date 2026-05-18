'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { loginHistoryService } from '@/lib/api';
import {
  ArrowLeft, Monitor, Smartphone, Globe,
  AlertTriangle, CheckCircle, ChevronLeft, ChevronRight,
  User, Bell, Shield, History, Key, Smartphone as SmartphoneIcon, LogOut,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface LoginRecord {
  id: number;
  ipAddress: string;
  userAgent: string;
  deviceType: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  country: string;
  city: string;
  loginMethod: string;
  status: string;
  failureReason: string | null;
  createdAt: string;
}

export default function LoginHistoryPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [records, setRecords] = useState<LoginRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await loginHistoryService.getMyHistory({ page, limit: 20 });
      setRecords(res.data?.items || res.data || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch {
      toast.error('Không thể tải lịch sử đăng nhập');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchHistory();
  }, [isAuthenticated, fetchHistory, router]);

  const getDeviceIcon = (type: string | undefined) => {
    if (type === 'mobile') return <Smartphone className="w-5 h-5" />;
    return <Monitor className="w-5 h-5" />;
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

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
              <h1 className="text-display-sm text-ink">Lịch sử đăng nhập</h1>
              <p className="text-body-sm text-vv-textMuted mt-0.5">Xem tất cả hoạt động đăng nhập</p>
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
              <Link href="/settings/devices" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
                <SmartphoneIcon className="h-4 w-4" />Thiết bị
              </Link>
              <Link href="/settings/login-history" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm font-medium text-ink bg-surface-soft">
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
              <h1 className="text-display-lg text-ink">Lịch sử đăng nhập</h1>
              <p className="text-body-sm text-vv-textMuted mt-1">Xem tất cả hoạt động đăng nhập vào tài khoản</p>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
              </div>
            ) : records.length === 0 ? (
              <div className="rounded-md border border-hairline bg-canvas p-12 shadow-card text-center">
                <Globe className="w-12 h-12 mx-auto mb-4 text-vv-textMuted" />
                <p className="text-body-md text-vv-textMuted">Chưa có lịch sử đăng nhập</p>
              </div>
            ) : (
              <>
                <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
                  <div className="divide-y divide-hairline">
                    {records.map((record) => (
                      <div key={record.id} className={`p-4 flex items-start gap-4 ${record.status !== 'success' ? 'bg-surface-soft/50' : ''}`}>
                        <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 ${record.status === 'success' ? 'bg-surface-soft text-vv-success' : 'bg-surface-soft text-vv-error'}`}>
                          {getDeviceIcon(record.deviceType)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {record.status === 'success' ? (
                              <span className="inline-flex items-center gap-1 text-caption-sm font-medium text-vv-success bg-surface-soft px-2 py-0.5 rounded-full">
                                <CheckCircle className="w-3 h-3" />Thành công
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-caption-sm font-medium text-vv-error bg-surface-soft px-2 py-0.5 rounded-full">
                                <AlertTriangle className="w-3 h-3" />Thất bại
                              </span>
                            )}
                            {record.loginMethod && <span className="text-caption-sm text-vv-textMuted capitalize">{record.loginMethod}</span>}
                            <span className="text-caption-sm text-vv-textMuted">{formatDate(record.createdAt)}</span>
                          </div>
                          <p className="text-body-sm font-medium text-ink truncate">
                            {record.browser || 'Unknown'}{record.browserVersion ? ` ${record.browserVersion}` : ''} trên {record.os || 'Unknown'}{record.osVersion ? ` ${record.osVersion}` : ''}
                          </p>
                          <p className="text-caption-sm text-vv-textMuted mt-0.5">
                            IP: {record.ipAddress}{record.city ? ` • ${record.city}` : ''}{record.country ? `, ${record.country}` : ''}
                          </p>
                          {record.failureReason && <p className="text-caption-sm text-vv-error mt-1">Lý do: {record.failureReason}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-sm border border-hairline bg-canvas disabled:opacity-50 hover:bg-surface-soft">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-body-sm text-vv-textMuted">Trang {page}/{totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-sm border border-hairline bg-canvas disabled:opacity-50 hover:bg-surface-soft">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
