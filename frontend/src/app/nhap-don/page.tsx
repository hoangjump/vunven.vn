'use client';

import { useState, useEffect, useCallback } from 'react';
import { Package, Search, Clock, CheckCircle, XCircle, Loader2, Plus, History, AlertCircle } from 'lucide-react';
import api from '@/lib/api';

interface OrderClaim {
  id: number;
  orderSn: string;
  status: 'pending' | 'approved' | 'rejected';
  orderAmount: number;
  cashbackAmount: number;
  xuEarned: number;
  failReason: string | null;
  createdAt: string;
  verifiedAt: string | null;
}

export default function OrderClaimsPage() {
  const [orderSn, setOrderSn] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [claims, setClaims] = useState<OrderClaim[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const fetchClaims = useCallback(async () => {
    try {
      const { data } = await api.get(`/order-claims/my-claims?page=${page}`);
      setClaims(data.claims || []);
      setTotal(data.total || 0);
    } catch {
      // silent
    } finally {
      setLoadingClaims(false);
    }
  }, [page]);

  useEffect(() => {
    fetchClaims();
  }, [fetchClaims]);

  const handleSubmit = async () => {
    const trimmed = orderSn.trim().toUpperCase();
    if (!trimmed) {
      setError('Vui lòng nhập mã đơn hàng');
      return;
    }
    if (!/^[A-Z0-9]{10,30}$/.test(trimmed)) {
      setError('Mã đơn hàng không hợp lệ. Ví dụ: 251227EUUVJCC4');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await api.post('/order-claims', { orderSn: trimmed });
      if (data.success) {
        setSuccess(data.message);
        setOrderSn('');
        fetchClaims();
      } else {
        setError(data.message || 'Có lỗi xảy ra');
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const statusConfig = {
    pending: { label: 'Chờ duyệt', color: 'text-amber-600 bg-amber-50', icon: Clock },
    approved: { label: 'Đã duyệt', color: 'text-green-600 bg-green-50', icon: CheckCircle },
    rejected: { label: 'Từ chối', color: 'text-red-600 bg-red-50', icon: XCircle },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl shadow-lg mb-3">
            <Package className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Nhập đơn tích hạt gạo</h1>
          <p className="text-sm text-gray-500 mt-1">
            Nhập mã đơn Shopee mua qua link MXH để nhận hạt gạo thưởng
          </p>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-orange-500" />
            Cách thức hoạt động
          </h3>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">1</span>
              <span>Mua hàng qua link Shopee từ MXH (Facebook, Zalo...)</span>
            </div>
            <div className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">2</span>
              <span>Copy mã đơn hàng từ Shopee và nhập vào bên dưới</span>
            </div>
            <div className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">3</span>
              <span>Hệ thống xác minh trong 24-48h → hạt gạo tự động cộng</span>
            </div>
          </div>
        </div>

        {/* Input form */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Mã đơn hàng Shopee
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={orderSn}
                onChange={(e) => {
                  setOrderSn(e.target.value.toUpperCase());
                  setError('');
                  setSuccess('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                placeholder="VD: 251227EUUVJCC4"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-300 focus:border-orange-400 outline-none text-sm font-mono tracking-wider"
                maxLength={30}
              />
            </div>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-5 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Nhập
            </button>
          </div>

          {error && (
            <p className="mt-2 text-sm text-red-500 flex items-center gap-1">
              <XCircle className="w-4 h-4" /> {error}
            </p>
          )}
          {success && (
            <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> {success}
            </p>
          )}
        </div>

        {/* Claims history */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-orange-500" />
            Lịch sử đơn ({total})
          </h3>

          {loadingClaims ? (
            <div className="text-center py-8 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              Đang tải...
            </div>
          ) : claims.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Chưa có đơn nào</p>
            </div>
          ) : (
            <div className="space-y-3">
              {claims.map((claim) => {
                const cfg = statusConfig[claim.status];
                const StatusIcon = cfg.icon;
                return (
                  <div
                    key={claim.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-sm font-medium text-gray-800 truncate">
                        {claim.orderSn}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(claim.createdAt).toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {claim.status === 'rejected' && claim.failReason && (
                        <p className="text-xs text-red-400 mt-0.5 truncate">{claim.failReason}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      {claim.status === 'approved' && claim.xuEarned > 0 && (
                        <span className="text-sm font-semibold text-green-600">
                          +{claim.xuEarned} hạt gạo
                        </span>
                      )}
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                    </div>
                  </div>
                );
              })}

              {total > 20 && (
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 text-sm rounded-lg border disabled:opacity-30"
                  >
                    ←
                  </button>
                  <span className="text-sm text-gray-500 py-1">
                    Trang {page}
                  </span>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={claims.length < 20}
                    className="px-3 py-1 text-sm rounded-lg border disabled:opacity-30"
                  >
                    →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer note */}
        <p className="text-xs text-center text-gray-400 pb-4">
          Đơn từ MXH sẽ ít hạt gạo thưởng hơn so với đơn qua app/extension.
          <br />Hệ thống xác minh tự động trong 24-48h.
        </p>
      </div>
    </div>
  );
}
