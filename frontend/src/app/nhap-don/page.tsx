'use client';

import { useState, useEffect, useCallback } from 'react';
import { Package, Search, Clock, CheckCircle, XCircle, Loader2, Plus, History, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { FadeInView } from '@/components/ui/fade-in-view';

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
    pending: { label: 'Chờ duyệt', color: 'text-vv-warning bg-surface-soft', icon: Clock },
    approved: { label: 'Đã duyệt', color: 'text-vv-success bg-surface-soft', icon: CheckCircle },
    rejected: { label: 'Từ chối', color: 'text-vv-error bg-surface-soft', icon: XCircle },
  };

  return (
    <div className="min-h-screen bg-canvas py-8">
      <div className="max-w-[480px] mx-auto px-4 space-y-6">

        {/* Header */}
        <FadeInView>
          <div className="text-center">
            <Package className="h-6 w-6 mx-auto mb-2 text-vv-textMuted" />
            <h1 className="text-display-md text-ink">Nhập đơn tích hạt gạo</h1>
            <p className="text-body-sm text-vv-textMuted mt-1">
              Nhập mã đơn Shopee mua qua link MXH để nhận hạt gạo thưởng
            </p>
          </div>
        </FadeInView>

        {/* How it works */}
        <FadeInView delay={0.1}>
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-5">
            <h3 className="text-title-md text-ink mb-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-vv-orange" />
              Cách thức hoạt động
            </h3>
            <div className="space-y-3 text-body-sm text-vv-textMuted">
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-surface-soft text-vv-orange rounded-full flex items-center justify-center text-micro-label font-bold border border-hairline">1</span>
                <span>Mua hàng qua link Shopee từ MXH (Facebook, Zalo...)</span>
              </div>
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-surface-soft text-vv-orange rounded-full flex items-center justify-center text-micro-label font-bold border border-hairline">2</span>
                <span>Copy mã đơn hàng từ Shopee và nhập vào bên dưới</span>
              </div>
              <div className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-surface-soft text-vv-orange rounded-full flex items-center justify-center text-micro-label font-bold border border-hairline">3</span>
                <span>Hệ thống xác minh trong 24-48h → hạt gạo tự động cộng</span>
              </div>
            </div>
          </div>
        </FadeInView>

        {/* Input form — ReservationCard pattern */}
        <FadeInView delay={0.2}>
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-6 space-y-4">
            {/* Price prominent */}
            <div>
              <p className="text-display-md text-ink">Nhập đơn</p>
              <p className="text-body-sm text-vv-textMuted">Hạt gạo thưởng tùy giá trị đơn hàng</p>
            </div>

            {/* Stacked field */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vv-textMuted" />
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
                  className="w-full h-14 pl-10 pr-4 border border-hairline rounded-sm focus:border-2 focus:border-ink outline-none text-body-sm font-mono tracking-wider bg-canvas transition-colors"
                  maxLength={30}
                />
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={handleSubmit}
                disabled={loading}
                className="min-w-[80px]"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Nhập
              </Button>
            </div>

            {error && (
              <p className="text-caption-sm text-vv-error flex items-center gap-1">
                <XCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </p>
            )}
            {success && (
              <p className="text-caption-sm text-vv-success flex items-center gap-1">
                <CheckCircle className="w-4 h-4 flex-shrink-0" /> {success}
              </p>
            )}

            {/* Fee breakdown (hairline border-t) */}
            <div className="border-t border-hairline pt-4 space-y-2">
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Hạt gạo thưởng</span>
                <span className="text-ink">Tùy giá trị đơn</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Thời gian xác minh</span>
                <span className="text-ink">24–48 giờ</span>
              </div>
            </div>
          </div>
        </FadeInView>

        {/* Claims history */}
        <FadeInView delay={0.3}>
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-5">
            <h3 className="text-title-md text-ink mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-vv-orange" />
              Lịch sử đơn ({total})
            </h3>

            {loadingClaims ? (
              <div className="text-center py-8 text-vv-textMuted">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                <p className="text-body-sm">Đang tải...</p>
              </div>
            ) : claims.length === 0 ? (
              <div className="text-center py-8 text-vv-textMuted">
                <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-body-sm">Chưa có đơn nào</p>
              </div>
            ) : (
              <div className="space-y-2">
                {claims.map((claim) => {
                  const cfg = statusConfig[claim.status];
                  const StatusIcon = cfg.icon;
                  return (
                    <div
                      key={claim.id}
                      className="flex items-center justify-between p-3 rounded-sm bg-surface-soft hover:bg-surface-strong transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-body-sm font-medium text-ink truncate">
                          {claim.orderSn}
                        </p>
                        <p className="text-caption-sm text-vv-textMuted mt-0.5">
                          {new Date(claim.createdAt).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        {claim.status === 'rejected' && claim.failReason && (
                          <p className="text-caption-sm text-vv-error mt-0.5 truncate">{claim.failReason}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-3">
                        {claim.status === 'approved' && claim.xuEarned > 0 && (
                          <span className="text-body-sm font-semibold text-vv-success">
                            +{claim.xuEarned} hạt gạo
                          </span>
                        )}
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-caption-sm font-medium ${cfg.color}`}>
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
                      className="h-8 px-3 text-button-sm rounded-sm border border-hairline disabled:opacity-30 text-ink hover:bg-surface-soft transition-colors"
                    >
                      ←
                    </button>
                    <span className="text-body-sm text-vv-textMuted py-1">
                      Trang {page}
                    </span>
                    <button
                      onClick={() => setPage(p => p + 1)}
                      disabled={claims.length < 20}
                      className="h-8 px-3 text-button-sm rounded-sm border border-hairline disabled:opacity-30 text-ink hover:bg-surface-soft transition-colors"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </FadeInView>

        {/* Footer note */}
        <FadeInView delay={0.4}>
          <p className="text-caption-sm text-center text-vv-textMuted pb-4">
            Đơn từ MXH sẽ ít hạt gạo thưởng hơn so với đơn qua app/extension.
            <br />Hệ thống xác minh tự động trong 24-48h.
          </p>
        </FadeInView>
      </div>
    </div>
  );
}
