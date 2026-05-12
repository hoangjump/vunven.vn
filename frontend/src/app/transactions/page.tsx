'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { accessTradeUserService } from '@/lib/api';
import { CashbackTransaction, TransactionStatus } from '@/types';
import { formatCurrency, formatXu, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import FadeIn from '@/components/animata/effects/fade-in';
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
  Layers,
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
    meta: result?.data?.meta || result?.meta || { total: 0, page: 1, limit: 10, totalPages: 0 }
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

const statusConfig: Record<
  TransactionStatus,
  { 
    label: string; 
    variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning';
    icon: typeof Clock;
  }
> = {
  pending: {
    label: 'Chờ gạo về',
    variant: 'warning',
    icon: Clock,
  },
  confirmed: {
    label: 'Đã xác nhận',
    variant: 'default',
    icon: CheckCircle,
  },
  approved: {
    label: 'Có thể gom',
    variant: 'success',
    icon: CheckCircle,
  },
  rejected: {
    label: 'Không hợp lệ',
    variant: 'destructive',
    icon: XCircle,
  },
  paid: {
    label: 'Đã xử lý',
    variant: 'success',
    icon: Banknote,
  },
};

export default function TransactionsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<'shopee' | 'accesstrade'>('shopee');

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

  // AT orders query
  const [atPage, setAtPage] = useState(1);
  const [atStatus, setAtStatus] = useState('');
  const [atRegion, setAtRegion] = useState('');
  const { data: atData, isLoading: atLoading } = useQuery({
    queryKey: ['at-orders', atStatus, atRegion, atPage],
    queryFn: () => accessTradeUserService.getMyOrders({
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

  // Calculate summary stats
  const stats = useMemo(() => {
    const allTx = Array.isArray(transactions) ? transactions : [];
    const totalCashback = allTx.reduce((sum, tx) => sum + Number(tx.cashbackAmount || 0), 0);
    const pendingCount = allTx.filter(tx => tx.status === 'pending').length;
    const confirmedCount = allTx.filter(tx => tx.status === 'confirmed').length;
    const approvedCount = allTx.filter(tx => ['approved', 'paid'].includes(tx.status)).length;
    
    return { totalCashback, pendingCount, confirmedCount, approvedCount };
  }, [transactions]);

  if (authLoading) {
    return (
      <div className="container py-10 flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="h-8 w-8 text-primary" />
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="container max-w-7xl px-4 py-5 md:px-6 md:py-8">
      {/* Header */}
      <FadeIn direction="down" delay={0}>
        <div className="mb-5">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <a href="/dashboard" className="hover:text-foreground">Tổng quan</a>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">Lịch sử nhận hạt gạo</span>
          </nav>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Lịch sử nhận hạt gạo</h1>
              <p className="mt-1 text-sm text-muted-foreground">Theo dõi đơn mua hàng, hạt gạo đang chờ xác nhận và hạt gạo đã có thể gom vào hũ.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${source === 'shopee' ? 'bg-gray-950 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  onClick={() => { setSource('shopee'); setPage(1); }}
                >
                  Shopee
                </button>
                <button
                  type="button"
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${source === 'accesstrade' ? 'bg-gray-950 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  onClick={() => { setSource('accesstrade'); setAtPage(1); }}
                >
                  TikTok / Lazada / Khác
                </button>
              </div>
              <Button asChild size="sm" className="h-10 rounded-xl bg-orange-500 hover:bg-orange-600">
                <a href="/merchants">
                  <ShoppingBag className="mr-1.5 h-4 w-4" />
                  Mua sắm ngay
                </a>
              </Button>
            </div>
          </div>
        </div>
      </FadeIn>

      {source === 'shopee' && (<>
      {/* Stats Cards */}
      <FadeIn direction="up" delay={0.1}>
        <div className="mb-4 grid grid-cols-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:grid-cols-4">
          {[
            ['Tổng hạt gạo thưởng', `+${formatXu(stats.totalCashback)}`, 'text-green-600'],
            ['Chờ gạo về', `${stats.pendingCount} đơn`, 'text-gray-950'],
            ['Đã xác nhận', `${stats.confirmedCount} đơn`, 'text-gray-950'],
            ['Có thể gom', `${stats.approvedCount} đơn`, 'text-gray-950'],
          ].map(([label, value, color]) => (
            <div key={label} className="border-b border-r border-gray-100 p-4 last:border-r-0 md:border-b-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
              <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn direction="up" delay={0.2}>
        <div className="mb-4 md:mb-6">
          <div className="flex gap-1.5 md:gap-2 overflow-x-auto scrollbar-hide pb-1">
            {statusFilters.map((filter) => {
              const Icon = filter.icon;
              const isActive = status === filter.value;
              return (
                <Button
                  key={filter.value}
                  variant={isActive ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setStatus(filter.value);
                    setPage(1);
                  }}
                  className={`gap-1 md:gap-1.5 whitespace-nowrap rounded-full px-3 md:px-4 h-8 md:h-9 text-xs md:text-sm flex-shrink-0 ${isActive ? '' : 'border-gray-200'}`}
                >
                  <Icon className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  {filter.label}
                </Button>
              );
            })}
          </div>
        </div>
      </FadeIn>

      {/* Results Info */}
      {!isLoading && (
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            Hiển thị <span className="font-semibold text-foreground">{transactions.length}</span> trong{' '}
            <span className="font-semibold text-foreground">{totalItems}</span> giao dịch
          </p>
          {status && (
            <Button variant="ghost" size="sm" onClick={() => setStatus('')}>
              Xóa bộ lọc
            </Button>
          )}
        </div>
      )}

      {/* Transactions List */}
      <FadeIn direction="up" delay={0.3}>
        {isLoading ? (
          <Card>
            <CardContent className="p-0">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="p-5 border-b last:border-0 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-muted rounded-xl" />
                    <div className="flex-1">
                      <div className="h-5 bg-muted rounded w-40 mb-2" />
                      <div className="h-4 bg-muted/50 rounded w-56" />
                    </div>
                    <div className="text-right">
                      <div className="h-6 bg-muted rounded w-24 mb-2" />
                      <div className="h-4 bg-muted/50 rounded w-20" />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : transactions.length > 0 ? (
          <>
            <Card className="rounded-xl border-gray-200 shadow-sm">
              <CardContent className="p-0">
                {transactions.map((tx, index) => {
                  const statusInfo = statusConfig[tx.status];
                  // Parse orderId: format "orderSn_itemId_modelId"
                  const orderParts = tx.orderId?.split('_') || [];
                  const baseOrderSn = orderParts[0] || tx.orderId;
                  const modelId = orderParts.length >= 3 ? orderParts[orderParts.length - 1] : null;
                  const sameOrderItems = transactions.filter(t => t.orderId?.split('_')[0] === baseOrderSn);
                  const isGroupedOrder = sameOrderItems.length >= 2;
                  const groupIndex = isGroupedOrder ? sameOrderItems.indexOf(tx) : -1;
                  const isFirstInGroup = groupIndex === 0;

                  return (
                    <motion.div
                      key={tx.transactionId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`group relative border-b p-3 transition-colors last:border-0 hover:bg-gray-50 md:px-4 ${isGroupedOrder && !isFirstInGroup ? 'border-l-4 border-l-blue-200 bg-blue-50/30 dark:bg-blue-950/10' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        {/* Merchant Logo */}
                        <div className="relative flex-shrink-0">
                          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50 md:h-10 md:w-10">
                            {tx.merchant?.logoUrl ? (
                              <img 
                                src={tx.merchant.logoUrl} 
                                alt={tx.merchant.merchantName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                  (e.target as HTMLImageElement).parentElement!.querySelector('.fallback-icon')?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <Store className={`fallback-icon h-4 w-4 text-gray-400 md:h-5 md:w-5 ${tx.merchant?.logoUrl ? 'hidden' : ''}`} />
                          </div>
                        </div>

                        {/* Transaction Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 md:gap-2 mb-0.5 md:mb-1">
                            <h4 className="max-w-[200px] truncate text-sm font-semibold md:max-w-none">
                              {tx.itemName || tx.merchant?.merchantName || 'Cửa hàng'}
                            </h4>
                            {isGroupedOrder && isFirstInGroup && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 text-[10px] md:text-xs px-1.5 py-0">
                                <Layers className="h-2.5 w-2.5 mr-0.5" />
                                Gộp ({sameOrderItems.length} SP)
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                            <span className="hidden md:flex items-center gap-1">
                              <ShoppingBag className="h-3.5 w-3.5" />
                              {tx.merchant?.merchantName || 'Shopee'}
                            </span>
                            <span className="hidden md:inline">•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" />
                              {formatDate(tx.purchaseDate)}
                            </span>
                            {baseOrderSn && (
                              <>
                                <span className="text-gray-300">•</span>
                                <span className="font-mono text-[10px] md:text-xs text-gray-400">
                                  #{baseOrderSn}
                                </span>
                              </>
                            )}
                            {isGroupedOrder && modelId && (
                              <span className="font-mono text-[10px] md:text-xs text-blue-400">
                                SKU:{modelId}
                              </span>
                            )}
                          </div>
                          {tx.status === 'pending' && tx.estimatedApproveDate && (
                            <p className="text-[10px] md:text-xs text-orange-500 mt-0.5 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Dự kiến duyệt: {new Date(tx.estimatedApproveDate).toLocaleDateString('vi-VN')}
                            </p>
                          )}
                        </div>

                        {/* Amount */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-base font-bold text-green-600 dark:text-green-400">
                            +{formatXu(tx.cashbackAmount)}
                          </p>
                          <Badge variant={statusInfo.variant} className="text-[10px] px-1.5 py-0 mt-0.5">
                            {statusInfo.label}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button
                  variant="outline"
                  size="sm"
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
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setPage(pageNum)}
                        className="w-9 h-9 p-0"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Sau
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        ) : (
          /* Empty State */
          <Card className="rounded-xl border-dashed border-gray-200 shadow-none">
            <CardContent className="py-12 text-center">
              <ShoppingBag className="mx-auto mb-4 h-8 w-8 text-gray-400" />
              <h3 className="mb-2 text-lg font-semibold">Chưa có giao dịch</h3>
              <p className="mx-auto mb-5 max-w-sm text-sm text-muted-foreground">
                {status 
                  ? 'Không tìm thấy giao dịch nào với trạng thái này.' 
                  : 'Hãy bắt đầu mua sắm qua Vun Vén để nhận hạt gạo thưởng!'}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {status && (
                  <Button variant="outline" onClick={() => setStatus('')}>
                    Xem tất cả
                  </Button>
                )}
                <Button asChild className="bg-orange-500 hover:bg-orange-600">
                  <a href="/merchants">
                    Khám phá cửa hàng
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </FadeIn>
      </>)}

      {/* Help Section */}
      <FadeIn direction="up" delay={0.4}>
        <Card className="mt-6 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30">
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                <HelpCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold mb-1">Cần hỗ trợ về giao dịch?</h4>
                <p className="text-sm text-muted-foreground">
                  Nếu có giao dịch nào chưa được ghi nhận hoặc bạn cần giải đáp thắc mắc, 
                  đội ngũ hỗ trợ luôn sẵn sàng giúp đỡ bạn.
                </p>
              </div>
              <Button variant="outline" asChild className="flex-shrink-0">
                <a href="/support">Liên hệ hỗ trợ</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </FadeIn>

      {/* AccessTrade Orders Section */}
      {source === 'accesstrade' && (
        <FadeIn direction="up" delay={0.2}>
          {/* AT Filters */}
          <div className="flex flex-wrap gap-2 mb-4 mt-4">
            {[{ v: '', l: 'Tất cả' }, { v: 'pending', l: 'Đang chờ' }, { v: 'approved', l: 'Đã duyệt' }, { v: 'rejected', l: 'Từ chối' }].map(f => (
              <Button
                key={f.v}
                variant={atStatus === f.v ? 'default' : 'outline'}
                size="sm"
                className="rounded-xl text-xs"
                onClick={() => { setAtStatus(f.v); setAtPage(1); }}
              >
                {f.l}
              </Button>
            ))}
            <span className="border-l mx-1" />
            {[{ v: '', l: 'Tất cả đối tác' }, { v: 'tiktokshop', l: 'TikTok Shop' }, { v: 'lazada', l: 'Lazada' }, { v: 'vn', l: 'Khác' }].map(f => (
              <Button
                key={f.v}
                variant={atRegion === f.v ? 'default' : 'outline'}
                size="sm"
                className="rounded-xl text-xs"
                onClick={() => { setAtRegion(f.v); setAtPage(1); }}
              >
                {f.l}
              </Button>
            ))}
          </div>

          {/* AT Results */}
          <p className="text-sm text-muted-foreground mb-3">
            Hiển thị <span className="font-semibold text-foreground">{atOrders.length}</span> trong{' '}
            <span className="font-semibold text-foreground">{atTotal}</span> đơn hàng
          </p>

          {atLoading ? (
            <Card>
              <CardContent className="p-0">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="p-5 border-b last:border-0 animate-pulse">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-muted rounded-xl" />
                      <div className="flex-1">
                        <div className="h-5 bg-muted rounded w-40 mb-2" />
                        <div className="h-4 bg-muted/50 rounded w-56" />
                      </div>
                      <div className="text-right">
                        <div className="h-6 bg-muted rounded w-24 mb-2" />
                        <div className="h-4 bg-muted/50 rounded w-20" />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : atOrders.length > 0 ? (
            <>
              <Card className="rounded-xl border-gray-200 shadow-sm">
                <CardContent className="p-0">
                  {atOrders.map((order: any, index: number) => {
                    const normalizedRegion = String(order.region || 'vn').toLowerCase();
                    const regionLabel: Record<string, string> = { vn: 'Đối tác khác', tiktokshop: 'TikTok Shop', lazada: 'Lazada' };
                    const regionColor: Record<string, string> = { vn: 'bg-gray-100 text-gray-700', tiktokshop: 'bg-pink-100 text-pink-700', lazada: 'bg-indigo-100 text-indigo-700' };
                    const statusLabel: Record<string, { text: string; color: string }> = {
                      pending: { text: 'Đang chờ', color: 'bg-amber-100 text-amber-700' },
                      approved: { text: 'Đã duyệt', color: 'bg-green-100 text-green-700' },
                      rejected: { text: 'Từ chối', color: 'bg-red-100 text-red-700' },
                    };
                    const sInfo = statusLabel[order.status] || statusLabel.pending;

                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-b p-3 transition-colors last:border-0 hover:bg-gray-50 md:px-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-100 bg-gray-50 md:h-10 md:w-10">
                            <Store className="h-4 w-4 text-gray-400 md:h-5 md:w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <h4 className="max-w-[180px] truncate text-sm font-semibold md:max-w-none">
                                {order.productName || order.merchantName || 'Đơn hàng'}
                              </h4>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${regionColor[normalizedRegion] || 'bg-gray-100 text-gray-700'}`}>
                                {regionLabel[normalizedRegion] || 'Đối tác khác'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {order.conversionTime ? formatDate(order.conversionTime) : formatDate(order.createdAt)}
                              </span>
                              <span className="text-gray-300">•</span>
                              <span className="font-mono text-[10px] text-gray-400">#{order.conversionId}</span>
                              {order.quantity > 1 && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>x{order.quantity}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-base font-bold text-green-600">
                              +{formatXu(order.cashbackAmount)}
                            </p>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${sInfo.color}`}>
                              {sInfo.text}
                            </span>
                            {order.coinsCredited && (
                              <p className="mt-0.5 text-[10px] text-green-500">Đã cộng hạt gạo</p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* AT Pagination */}
              {atTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button variant="outline" size="sm" onClick={() => setAtPage(p => Math.max(1, p - 1))} disabled={atPage === 1}>
                    <ChevronLeft className="h-4 w-4 mr-1" /> Trước
                  </Button>
                  <span className="text-sm text-muted-foreground">Trang {atPage}/{atTotalPages}</span>
                  <Button variant="outline" size="sm" onClick={() => setAtPage(p => Math.min(atTotalPages, p + 1))} disabled={atPage === atTotalPages}>
                    Sau <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <Card className="rounded-xl border-dashed border-gray-200 shadow-none">
              <CardContent className="py-12 text-center">
                <ShoppingBag className="mx-auto mb-4 h-8 w-8 text-gray-400" />
                <h3 className="mb-2 text-lg font-semibold">Chưa có đơn hàng</h3>
                <p className="mx-auto mb-5 max-w-sm text-sm text-muted-foreground">
                  Mua sắm qua TikTok Shop, Lazada thông qua Vun Vén để nhận hạt gạo thưởng!
                </p>
              </CardContent>
            </Card>
          )}
        </FadeIn>
      )}
    </div>
  );
}
