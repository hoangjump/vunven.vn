'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { sessionService } from '@/lib/api';
import { ArrowLeft, Shield, Monitor, Smartphone, Trash2, LogOut } from 'lucide-react';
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="text-gray-400 hover:text-gray-600">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Quản lý phiên đăng nhập</h1>
              <p className="text-gray-500 mt-1">Xem và thu hồi phiên đăng nhập trên các thiết bị</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : (
          <>
            {/* Sessions List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                  Phiên đang hoạt động ({sessions.length})
                </h2>
                {sessions.length > 0 && (
                  <button
                    onClick={handleRevokeAll}
                    disabled={revokingAll}
                    className="text-sm text-red-500 hover:text-red-600 font-medium flex items-center gap-1 disabled:opacity-50"
                  >
                    <LogOut className="w-4 h-4" />
                    {revokingAll ? 'Đang thu hồi...' : 'Thu hồi tất cả'}
                  </button>
                )}
              </div>

              {sessions.length === 0 ? (
                <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
                  <Shield className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Không có phiên đăng nhập nào đang hoạt động</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div key={session.id} className="bg-white rounded-xl border p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center flex-shrink-0">
                        {session.deviceType === 'mobile' ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {session.browser || 'Unknown'} trên {session.os || 'Unknown'}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          IP: {session.ipAddress}
                          {session.loginMethod ? ` • ${session.loginMethod}` : ''}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Hoạt động: {formatDate(session.lastActiveAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRevoke(session.id)}
                        disabled={revoking === session.id}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Thu hồi phiên"
                      >
                        {revoking === session.id ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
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
