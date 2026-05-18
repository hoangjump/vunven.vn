'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { sessionService } from '@/lib/api';
import {
  ArrowLeft, Shield, Monitor, Smartphone, Trash2, LogOut,
  User, Bell, History, Key,
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Session {
  id: number;
  deviceType: string;
  browser: string;
  os: string;
  ipAddress: string;
  loginMethod: string;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
}

export default function SessionsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<number | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await sessionService.getMySessions();
      setSessions(res.data || []);
    } catch {
      toast.error('Không thể tải danh sách phiên');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchSessions();
  }, [isAuthenticated, fetchSessions, router]);

  const handleRevoke = async (id: number) => {
    try {
      setRevoking(id);
      await sessionService.revokeSession(id);
      toast.success('Đã thu hồi phiên đăng nhập');
      setSessions(prev => prev.filter(s => s.id !== id));
    } catch {
      toast.error('Không thể thu hồi phiên');
    } finally {
      setRevoking(null);
    }
  };

  const handleRevokeAll = async () => {
    if (!confirm('Thu hồi tất cả phiên khác? Bạn vẫn giữ phiên hiện tại.')) return;
    try {
      setRevokingAll(true);
      await sessionService.revokeAllOther();
      toast.success('Đã thu hồi tất cả phiên khác');
      setSessions([]);
    } catch {
      toast.error('Không thể thu hồi');
    } finally {
      setRevokingAll(false);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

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
              <h1 className="text-display-sm text-ink">Quản lý phiên đăng nhập</h1>
              <p className="text-body-sm text-vv-textMuted mt-0.5">Xem và thu hồi phiên đăng nhập</p>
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
              <Link href="/settings/sessions" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm font-medium text-ink bg-surface-soft">
                <Shield className="h-4 w-4" />Phiên đăng nhập
              </Link>
              <Link href="/settings/devices" className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-body-sm text-ink hover:bg-surface-soft">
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
              <h1 className="text-display-lg text-ink">Quản lý phiên đăng nhập</h1>
              <p className="text-body-sm text-vv-textMuted mt-1">Xem và thu hồi phiên đăng nhập trên các thiết bị</p>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vv-orange"></div>
              </div>
            ) : (
              <div className="rounded-md border border-hairline bg-canvas shadow-card overflow-hidden">
                <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
                  <h2 className="text-title-md text-ink">Phiên đang hoạt động ({sessions.length})</h2>
                  {sessions.length > 0 && (
                    <button onClick={handleRevokeAll} disabled={revokingAll} className="text-body-sm text-vv-error hover:text-vv-errorHover font-medium flex items-center gap-1 disabled:opacity-50">
                      <LogOut className="w-4 h-4" />{revokingAll ? 'Đang thu hồi...' : 'Thu hồi tất cả'}
                    </button>
                  )}
                </div>

                {sessions.length === 0 ? (
                  <div className="p-12 text-center">
                    <Shield className="w-12 h-12 mx-auto mb-3 text-vv-textMuted" />
                    <p className="text-body-md text-vv-textMuted">Không có phiên đăng nhập nào đang hoạt động</p>
                  </div>
                ) : (
                  <div className="divide-y divide-hairline">
                    {sessions.map((session) => (
                      <div key={session.id} className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-sm bg-surface-soft text-vv-textMuted flex items-center justify-center flex-shrink-0">
                          {session.deviceType === 'mobile' ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-body-sm font-medium text-ink">{session.browser || 'Unknown'} trên {session.os || 'Unknown'}</p>
                          <p className="text-caption-sm text-vv-textMuted mt-0.5">IP: {session.ipAddress}{session.loginMethod ? ` • ${session.loginMethod}` : ''}</p>
                          <p className="text-caption-sm text-vv-textMuted mt-0.5">Hoạt động: {formatDate(session.lastActiveAt)}</p>
                        </div>
                        <button
                          onClick={() => handleRevoke(session.id)}
                          disabled={revoking === session.id}
                          className="p-2 text-vv-textMuted hover:text-vv-error hover:bg-surface-soft rounded-sm transition-colors disabled:opacity-50"
                          title="Thu hồi phiên"
                        >
                          {revoking === session.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-vv-error"></div>
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
