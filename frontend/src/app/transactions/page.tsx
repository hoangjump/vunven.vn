'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { accessTradeUserService } from '@/lib/api';
import { CashbackTransaction, TransactionStatus } from '@/types';
import { formatXu, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TransactionList } from '@/components/transactions/TransactionList';
import { FadeInView } from '@/components/ui/fade-in-view';
import {
  Clock,
  CheckCircle,
  XCircle,
  Banknote,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  HelpCircle,
  Calendar,
  Store,
} from 'lucide-react';

async function getTransactions(params: {
  status?: TransactionStatus;
  page?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.page) searchParams.set('page', String(params.page));
  searchParams.set('limit', '20');

  const response = await api.get(
    `/cashback/transactions?${searchParams.toString()}`
  );
  const result = response.data;
  return {
    data: result?.data?.data || result?.data || [],
    meta: result?.data?.meta || result?.meta || { total: 0, page: 1, limit: 10, totalPages: 0 },
  };
}

const statusFilters: { value: TransactionStatus | ''; label: string; icon: typeof Clock }[] = [
  { value: '', label: 'Tất cả', icon: FileText },
  { value: 'pending', label: 'Chờ gạo về', icon: Clock },
  { value: 'confirmed', label: 'Đã xác nhận', icon: CheckCircle },
  { value: 'approved', label: 'Có thể gom', icon: CheckCircle },
  { value: 'rejected', label: 'Không hợp lệ', icon: XCircle },
  { value: 'paid', label: 'Đã xử lý', icon: Banknote },
];

export default function TransactionsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<'shopee' | 'accesstrade'>('shopee');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const { data: txData, isLoading } = useQuery({
    queryKey: ['transactions', status, page],
    queryFn: () =>
      getTransactions({
        status: status || undefined,
        page,
      }),
    enabled: isAuthenticated,
  });

  const transactions: CashbackTransaction[] = txData?.data || [];
  const totalPages = txData?.meta?.totalPages || 1;
  const totalItems = txData?.meta?.total || 0;

  // Filter by date range (client-side)
  const filteredTransactions = useMemo(() => {
    if (!dateFrom && !dateTo) return transactions;
    return transactions.filter((tx) => {
      const txDate = new Date(tx.purchaseDate).getTime();
      if (dateFrom && txDate < new Date(dateFrom).getTime()) return false;
      if (dateTo && txDate > new Date(dateTo + 'T23:59:59').getTime()) return false;
      return true;
    });
  }, [transactions, dateFrom, dateTo]);

  // AT orders query
  const [atPage, setAtPage] = useState(1);
  const [atStatus, setAtStatus] = useState('');
  const [atRegion, setAtRegion] = useState('');
  const { data: atData, isLoading: atLoading } = useQuery({
    queryKey: ['at-orders', atStatus, atRegion, atPage],
    queryFn: () =>
      accessTradeUserService.getMyOrders({
        page: atPage,
        limit: 20,
        status: atStatus || undefined,
        region: atRegion || undefined,
      }),
    enabled: isAuthenticated && source === 'accesstrade',
  });
  const atOrders = atData?.data || [];
  const atTotalPages = atData?.meta?.totalPages || 1;
  const atTotal = atData?.meta?.total || 0;

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Loader2 className="h-8 w-8 text-vv-orange" />
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6">
        {/* ═══ PAGE TITLE (display-lg) ═══ */}
        <FadeInView direction="up">
          <h1 className="text-display-lg text-ink">Lịch sử nhận hạt gạo</h1>
          <p className="mt-2 text-body-sm text-vv-textMuted">
            Theo dõi đơn mua hàng, hạt gạo đang chờ xác nhận và hạt gạo đã có thể gom vào hũ.
          </p>
        </FadeInView>

        {/* ═══ FILTER BAR ═══ */}
        <FadeInView direction="up" delay={0.05}>
          <div className="mt-6 space-y-3">
            {/* Row 1: Date picker + Source toggle */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              {/* Date range filter */}
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-vv-textMuted" />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 rounded-sm border border-hairline bg-canvas px-3 text-body-sm text-ink outline-none focus:border-ink focus:border-2"
                  placeholder="Từ ngày"
                />
                <span className="text-body-sm text-vv-textMuted">—</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 rounded-sm border border-hairline bg-canvas px-3 text-body-sm text-ink outline-none focus:border-ink focus:border-2"
                  placeholder="Đến ngày"
                />
                {(dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="text-body-sm text-vv-textMuted hover:text-ink"
                  >
                    Xóa
                  </button>
                )}
              </div>

              {/* Source toggle */}
              <div className="flex rounded-full border border-hairline bg-canvas p-1">
                <button
                  type="button"
                  className={`rounded-full px-4 py-1.5 text-button-sm font-medium transition-colors ${
                    source === 'shopee'
                      ? 'bg-ink text-on-primary'
                      : 'text-vv-textMuted hover:bg-surface-soft'
                  }`}
                  onClick={() => {
                    setSource('shopee');
                    setPage(1);
                  }}
                >
                  Shopee
                </button>
                <button
                  type="button"
                  className={`rounded-full px-4 py-1.5 text-button-sm font-medium transition-colors ${
                    source === 'accesstrade'
                      ? 'bg-ink text-on-primary'
                      : 'text-vv-textMuted hover:bg-surface-soft'
                  }`}
                  onClick={() => {
                    setSource('accesstrade');
                    setAtPage(1);
                  }}
                >
                  TikTok / Lazada / Khác
                </button>
              </div>
            </div>

            {/* Row 2: Status segmented chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide md:gap-2">
              {statusFilters.map((filter) => {
                const Icon = filter.icon;
                const isActive = status === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => {
                      setStatus(filter.value);
                      setPage(1);
                    }}
                    className={`inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-button-sm font-medium transition-colors md:gap-1.5 md:px-4 md:py-2 ${
                      isActive
                        ? 'bg-ink text-on-primary'
                        : 'border border-hairline bg-canvas text-vv-textMuted hover:bg-surface-soft'
                    }`}
                  >
                    <Icon className="h-3 w-3 md:h-3.5 md:w-3.5" />
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>
        </FadeInView>

        {/* ═══ DIVIDER ═══ */}
        <div className="mt-4 border-t border-hairline" />

        {/* ═══ SHOPEE TRANSACTIONS ═══ */}
        {source === 'shopee' && (
          <>
            {/* Results count */}
            {!isLoading && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-body-sm text-vv-textMuted">
                  Hiển thị{' '}
                  <span className="font-semibold text-ink">{filteredTransactions.length}</span>{' '}
                  trong <span className="font-semibold text-ink">{totalItems}</span> giao dịch
                </p>
                {status && (
                  <button
                    type="button"
                    onClick={() => setStatus('')}
                    className="text-body-sm text-vv-textMuted hover:text-ink"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            )}

            {/* Transaction list body */}
            <FadeInView direction="up" delay={0.1}>
              <div className="mt-2">
                {isLoading ? (
                  <div className="divide-y divide-hairline">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3 py-4 animate-pulse">
                        <div className="h-10 w-10 rounded-sm bg-surface-soft" />
                        <div className="flex-1">
                          <div className="h-4 w-40 rounded bg-surface-soft mb-2" />
                          <div className="h-3 w-56 rounded bg-surface-soft" />
                        </div>
                        <div className="text-right">
                          <div className="h-5 w-20 rounded bg-surface-soft mb-1" />
                          <div className="h-3 w-16 rounded bg-surface-soft" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredTransactions.length > 0 ? (
                  <TransactionList transactions={filteredTransactions} />
                ) : (
                  /* Empty State */
                  <div className="py-16 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft">
                      <ShoppingBag className="h-8 w-8 text-vv-textMuted" />
                    </div>
                    <h3 className="text-title-md text-ink mb-2">Chưa có giao dịch</h3>
                    <p className="mx-auto max-w-sm text-body-sm text-vv-textMuted">
                      {status
                        ? 'Không tìm thấy giao dịch nào với trạng thái này.'
                        : 'Hãy bắt đầu mua sắm qua Vun Vén để nhận hạt gạo thưởng!'}
                    </p>
                    <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                      {status && (
                        <Button variant="outline" size="sm" onClick={() => setStatus('')}>
                          Xem tất cả
                        </Button>
                      )}
                      <Button variant="pill" size="sm" asChild>
                        <a href="/merchants">Khám phá cửa hàng</a>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </FadeInView>

            {/* Pagination */}
            {!isLoading && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2 border-t border-hairline pt-6">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-hairline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Trước
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setPage(pageNum)}
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-button-sm font-medium transition-colors ${
                          page === pageNum
                            ? 'bg-ink text-on-primary'
                            : 'text-vv-textMuted hover:bg-surface-soft'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full border-hairline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Sau
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}

        {/* ═══ ACCESSTRADE ORDERS ═══ */}
        {source === 'accesstrade' && (
          <FadeInView direction="up" delay={0.1}>
            {/* AT Filters */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {[
                { v: '', l: 'Tất cả' },
                { v: 'pending', l: 'Đang chờ' },
                { v: 'approved', l: 'Đã duyệt' },
                { v: 'rejected', l: 'Từ chối' },
              ].map((f) => (
                <button
                  key={f.v}
                  type="button"
                  className={`rounded-full px-3 py-1.5 text-button-sm font-medium transition-colors ${
                    atStatus === f.v
                      ? 'bg-ink text-on-primary'
                      : 'border border-hairline bg-canvas text-vv-textMuted hover:bg-surface-soft'
                  }`}
                  onClick={() => {
                    setAtStatus(f.v);
                    setAtPage(1);
                  }}
                >
                  {f.l}
                </button>
              ))}
              <span className="mx-1 h-5 border-l border-hairline" />
              {[
                { v: '', l: 'Tất cả đối tác' },
                { v: 'tiktokshop', l: 'TikTok Shop' },
                { v: 'lazada', l: 'Lazada' },
                { v: 'vn', l: 'Khác' },
              ].map((f) => (
                <button
                  key={f.v}
                  type="button"
                  className={`rounded-full px-3 py-1.5 text-button-sm font-medium transition-colors ${
                    atRegion === f.v
                      ? 'bg-ink text-on-primary'
                      : 'border border-hairline bg-canvas text-vv-textMuted hover:bg-surface-soft'
                  }`}
                  onClick={() => {
                    setAtRegion(f.v);
                    setAtPage(1);
                  }}
                >
                  {f.l}
                </button>
              ))}
            </div>

            {/* AT Results count */}
            <p className="mt-4 text-body-sm text-vv-textMuted">
              Hiển thị{' '}
              <span className="font-semibold text-ink">{atOrders.length}</span> trong{' '}
              <span className="font-semibold text-ink">{atTotal}</span> đơn hàng
            </p>

            {/* AT divider */}
            <div className="mt-3 border-t border-hairline" />

            {/* AT List */}
            <div className="mt-2">
              {atLoading ? (
                <div className="divide-y divide-hairline">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 py-4 animate-pulse">
                      <div className="h-10 w-10 rounded-sm bg-surface-soft" />
                      <div className="flex-1">
                        <div className="h-4 w-40 rounded bg-surface-soft mb-2" />
                        <div className="h-3 w-56 rounded bg-surface-soft" />
                      </div>
                      <div className="text-right">
                        <div className="h-5 w-20 rounded bg-surface-soft mb-1" />
                        <div className="h-3 w-16 rounded bg-surface-soft" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : atOrders.length > 0 ? (
                <>
                  <div className="divide-y divide-hairline">
                    {atOrders.map((order: any) => {
                      const normalizedRegion = String(order.region || 'vn').toLowerCase();
                      const regionLabel: Record<string, string> = {
                        vn: 'Đối tác khác',
                        tiktokshop: 'TikTok Shop',
                        lazada: 'Lazada',
                      };
                      const regionColor: Record<string, string> = {
                        vn: 'bg-surface-soft text-vv-textMuted',
                        tiktokshop: 'bg-pink-50 text-pink-700',
                        lazada: 'bg-indigo-50 text-indigo-700',
                      };
                      const statusLabel: Record<string, { text: string; variant: 'warning' | 'success' | 'destructive' }> = {
                        pending: { text: 'Đang chờ', variant: 'warning' },
                        approved: { text: 'Đã duyệt', variant: 'success' },
                        rejected: { text: 'Từ chối', variant: 'destructive' },
                      };
                      const sInfo = statusLabel[order.status] || statusLabel.pending;

                      return (
                        <div
                          key={order.id}
                          className="flex items-center gap-3 py-4 px-1 transition-colors hover:bg-surface-soft md:gap-4"
                        >
                          {/* Icon */}
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-sm border border-hairline bg-surface-soft md:h-11 md:w-11">
                            <Store className="h-5 w-5 text-vv-textMuted" />
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <h4 className="max-w-[180px] truncate text-body-sm font-semibold text-ink md:max-w-none md:text-body-md">
                                {order.productName || order.merchantName || 'Đơn hàng'}
                              </h4>
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                  regionColor[normalizedRegion] || 'bg-surface-soft text-vv-textMuted'
                                }`}
                              >
                                {regionLabel[normalizedRegion] || 'Đối tác khác'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-body-sm text-vv-textMuted">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {order.conversionTime
                                  ? formatDate(order.conversionTime)
                                  : formatDate(order.createdAt)}
                              </span>
                              <span className="text-hairline">·</span>
                              <span className="font-mono text-[11px] text-vv-textMuted">
                                #{order.conversionId}
                              </span>
                              {order.quantity > 1 && (
                                <>
                                  <span className="text-hairline">·</span>
                                  <span>x{order.quantity}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Amount */}
                          <div className="flex-shrink-0 text-right">
                            <p className="text-body-md font-bold text-vv-sprout">
                              +{formatXu(order.cashbackAmount)}
                            </p>
                            <Badge
                              variant={sInfo.variant}
                              className="mt-0.5 rounded-full px-2 py-0 text-[11px]"
                            >
                              {sInfo.text}
                            </Badge>
                            {order.coinsCredited && (
                              <p className="mt-0.5 text-[10px] text-vv-sprout">
                                Đã cộng hạt gạo
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* AT Pagination */}
                  {atTotalPages > 1 && (
                    <div className="mt-6 flex items-center justify-center gap-2 border-t border-hairline pt-6">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-hairline"
                        onClick={() => setAtPage((p) => Math.max(1, p - 1))}
                        disabled={atPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" /> Trước
                      </Button>
                      <span className="text-body-sm text-vv-textMuted">
                        Trang {atPage}/{atTotalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full border-hairline"
                        onClick={() => setAtPage((p) => Math.min(atTotalPages, p + 1))}
                        disabled={atPage === atTotalPages}
                      >
                        Sau <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                /* AT Empty State */
                <div className="py-16 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft">
                    <ShoppingBag className="h-8 w-8 text-vv-textMuted" />
                  </div>
                  <h3 className="text-title-md text-ink mb-2">Chưa có đơn hàng</h3>
                  <p className="mx-auto max-w-sm text-body-sm text-vv-textMuted">
                    Mua sắm qua TikTok Shop hoặc Lazada để nhận hạt gạo thưởng.
                  </p>
                  <Button variant="pill" size="sm" asChild className="mt-5">
                    <a href="/merchants">Khám phá cửa hàng</a>
                  </Button>
                </div>
              )}
            </div>
          </FadeInView>
        )}

        {/* ═══ HELP SECTION ═══ */}
        <FadeInView direction="up" delay={0.15}>
          <div className="mt-8 border-t border-hairline pt-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-soft">
                <HelpCircle className="h-5 w-5 text-vv-textMuted" />
              </div>
              <div className="flex-1">
                <h4 className="text-title-md text-ink">Cần hỗ trợ về giao dịch?</h4>
                <p className="mt-0.5 text-body-sm text-vv-textMuted">
                  Nếu có giao dịch nào chưa được ghi nhận hoặc bạn cần giải đáp thắc mắc, đội ngũ
                  hỗ trợ luôn sẵn sàng giúp đỡ bạn.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild className="rounded-full border-hairline">
                <a href="/support">Liên hệ hỗ trợ</a>
              </Button>
            </div>
          </div>
        </FadeInView>
      </div>
    </div>
  );
}
