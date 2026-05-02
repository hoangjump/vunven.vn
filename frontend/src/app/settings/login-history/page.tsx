'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { loginHistoryService } from '@/lib/api';
import { ArrowLeft, Monitor, Smartphone, Globe, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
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
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <Link href="/profile" className="text-gray-400 hover:text-gray-600">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Lịch sử đăng nhập</h1>
              <p className="text-gray-500 mt-1">Xem tất cả hoạt động đăng nhập vào tài khoản</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <Globe className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>Chưa có lịch sử đăng nhập</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {records.map((record) => (
                <div
                  key={record.id}
                  className={`bg-white rounded-xl border p-4 flex items-start gap-4 ${record.status !== 'success' ? 'border-red-200 bg-red-50/30' : ''}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${record.status === 'success' ? 'bg-green-50 text-green-500' : 'bg-red-50 text-red-500'}`}>
                    {getDeviceIcon(record.deviceType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {record.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> Thành công
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> Thất bại
                        </span>
                      )}
                      {record.loginMethod && (
                        <span className="text-xs text-gray-400 capitalize">{record.loginMethod}</span>
                      )}
                      <span className="text-xs text-gray-400">{formatDate(record.createdAt)}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {record.browser || 'Unknown'}{record.browserVersion ? ` ${record.browserVersion}` : ''} trên {record.os || 'Unknown'}{record.osVersion ? ` ${record.osVersion}` : ''}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      IP: {record.ipAddress}
                      {record.city ? ` • ${record.city}` : ''}
                      {record.country ? `, ${record.country}` : ''}
                    </p>
                    {record.failureReason && (
                      <p className="text-xs text-red-500 mt-1">Lý do: {record.failureReason}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border bg-white disabled:opacity-50 hover:bg-gray-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-gray-600">Trang {page}/{totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded-lg border bg-white disabled:opacity-50 hover:bg-gray-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
