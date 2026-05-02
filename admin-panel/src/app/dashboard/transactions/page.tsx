'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api';
import { 
  CreditCard, Search, ChevronLeft, ChevronRight,
  AlertCircle, CheckCircle, Clock, XCircle,
  Undo2, ShieldCheck, Ban, Package, CheckSquare,
  Loader2, X, ChevronRight as ChevronRightIcon,
  ExternalLink, User, Store, Hash, Layers, Info,
  ArrowRight, Copy, ChevronDown
} from 'lucide-react';

interface Transaction {
  transactionId: number;
  id: string;
  userId: number;
  user?: { email: string; fullName: string };
  merchantId?: number;
  merchant?: { merchantName: string; logoUrl?: string };
  orderId?: string;
  itemName?: string;
  orderAmount: number;
  cashbackAmount: number;
  cashbackRate: number;
  status: 'pending' | 'confirmed' | 'approved' | 'paid' | 'rejected' | 'cancelled';
  purchaseDate?: string;
  confirmedDate?: string;
  approvedDate?: string;
  estimatedApproveDate?: string;
  rejectionReason?: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string; label: string; icon: any }> = {
  pending:   { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', label: 'Chờ duyệt', icon: Clock },
  confirmed: { bg: 'bg-blue-50',  text: 'text-blue-700',  dot: 'bg-blue-400',  label: 'Đã xác nhận', icon: CheckCircle },
  approved:  { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', label: 'Đã duyệt', icon: CheckCircle },
  paid:      { bg: 'bg-teal-50',  text: 'text-teal-700',  dot: 'bg-teal-400',  label: 'Đã thanh toán', icon: CheckCircle },
  rejected:  { bg: 'bg-red-50',   text: 'text-red-700',   dot: 'bg-red-400',   label: 'Từ chối', icon: XCircle },
  cancelled: { bg: 'bg-gray-50',  text: 'text-gray-600',  dot: 'bg-gray-400',  label: 'Đã hủy', icon: XCircle },
};

const MERCHANT_COLORS: Record<string, string> = {
  'Shopee': 'bg-orange-500',
  'TikTok Shop': 'bg-black',
  'Lazada': 'bg-blue-600',
  'TikTok': 'bg-gray-900',
  'Tiki': 'bg-blue-500',
};

export default function TransactionsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDialog, setConfirmDialog] = useState<{
    type: 'approve' | 'reject' | 'revoke';
    txIds: string[];
    count: number;
    orderId?: string;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  // Detail drawer
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1, limit: 20, total: 0, totalPages: 0,
  });

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await adminService.getTransactions(
        pagination.page, pagination.limit,
        statusFilter !== 'all' ? statusFilter : undefined
      );
      if (response.success) {
        const txData = response.data?.data || response.data?.transactions || response.data || [];
        setTransactions(Array.isArray(txData) ? txData : []);
        if (response.data?.meta) {
          setPagination(prev => ({
            ...prev,
            total: response.data.meta.total || 0,
            totalPages: response.data.meta.totalPages || 1,
          }));
        } else if (response.data?.pagination) {
          setPagination(response.data.pagination);
        }
      } else {
        setTransactions([]);
      }
    } catch (err: any) {
      console.error('Failed to fetch:', err);
      setTransactions([]);
      setError(err.response?.data?.message || 'Không thể tải danh sách giao dịch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) fetchTransactions();
  }, [isAuthenticated, pagination.page, statusFilter]);

  // Clear selection on page/filter change
  useEffect(() => { setSelectedIds(new Set()); }, [pagination.page, statusFilter]);

  const getTxId = (tx: Transaction) => String(tx.transactionId || tx.id);

  // Stats summary
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { pending: 0, confirmed: 0, approved: 0, rejected: 0, paid: 0 };
    transactions.forEach(tx => { if (counts[tx.status] !== undefined) counts[tx.status]++; });
    return counts;
  }, [transactions]);

  // Group transactions by exact order_sn to detect đơn gộp (same Shopee order, multiple items)
  const orderGroupsMap = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    transactions.forEach(tx => {
      if (!tx.orderId) return;
      const orderSn = tx.orderId.split('_')[0]; // e.g. "251215DW1V7D0T"
      if (!groups[orderSn]) groups[orderSn] = [];
      groups[orderSn].push(tx);
    });
    // Build txId → group map (only for groups with 2+ items = real đơn gộp)
    const txMap: Record<string, { key: string; items: Transaction[] }> = {};
    Object.entries(groups).forEach(([key, items]) => {
      if (items.length < 2) return;
      items.forEach(tx => {
        txMap[String(tx.transactionId || tx.id)] = { key, items };
      });
    });
    return txMap;
  }, [transactions]);

  if (!isAuthenticated) return null;

  // Selection helpers
  const selectableOnPage = transactions.filter(tx => ['pending', 'confirmed', 'approved'].includes(tx.status));
  const allSelected = selectableOnPage.length > 0 && selectableOnPage.every(tx => selectedIds.has(getTxId(tx)));
  
  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableOnPage.map(getTxId)));
    }
  };

  const toggleSelect = (txId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(txId)) next.delete(txId); else next.add(txId);
      return next;
    });
  };

  // Selected transactions by status
  const selectedTxs = transactions.filter(tx => selectedIds.has(getTxId(tx)));
  const selectedApprovable = selectedTxs.filter(tx => tx.status === 'pending' || tx.status === 'confirmed');
  const selectedRevokable = selectedTxs.filter(tx => tx.status === 'approved');

  // Batch handlers
  const handleBatchAction = (type: 'approve' | 'reject' | 'revoke') => {
    const ids = type === 'revoke' 
      ? selectedRevokable.map(tx => getTxId(tx))
      : selectedApprovable.map(tx => getTxId(tx));
    if (ids.length === 0) return;
    setConfirmDialog({ type, txIds: ids, count: ids.length });
  };

  // Single action
  const handleSingleAction = (type: 'approve' | 'reject' | 'revoke', tx: Transaction) => {
    setConfirmDialog({
      type,
      txIds: [getTxId(tx)],
      count: 1,
      orderId: tx.orderId,
    });
  };

  const executeAction = async () => {
    if (!confirmDialog) return;
    const { type, txIds } = confirmDialog;
    setActionLoading(true);
    setError(null);
    
    let successCount = 0;
    let failCount = 0;

    for (const id of txIds) {
      try {
        if (type === 'approve') await adminService.approveTransaction(id);
        else if (type === 'reject') await adminService.rejectTransaction(id, actionReason || 'Từ chối bởi admin');
        else if (type === 'revoke') await adminService.revokeTransaction(id, actionReason || 'Thu hồi bởi admin');
        successCount++;
      } catch (err: any) {
        failCount++;
        console.error(`Failed ${type} for ${id}:`, err);
      }
    }

    if (failCount > 0) {
      setError(`Hoàn tất: ${successCount} thành công, ${failCount} lỗi`);
    }

    setConfirmDialog(null);
    setActionReason('');
    setActionLoading(false);
    setSelectedIds(new Set());
    await fetchTransactions();
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yy = String(date.getFullYear()).slice(-2);
    const hh = String(date.getHours()).padStart(2, '0');
    const mi = String(date.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yy} ${hh}:${mi}`;
  };

  const formatCurrency = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';

  const truncateId = (id: string) => id.length <= 22 ? id : id.slice(0, 20) + '…';

  const openDetail = async (tx: Transaction) => {
    setDetailTx(tx);
    setDetailData(null);
    setDetailLoading(true);
    try {
      const res = await adminService.getTransactionDetail(getTxId(tx));
      if (res.success) setDetailData(res.data);
    } catch (err) {
      console.error('Failed to load detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Giao dịch</h1>
            <p className="text-sm text-gray-500 mt-0.5">Quản lý giao dịch cashback</p>
          </div>
          <div className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl shadow-md shadow-purple-200">
            <CreditCard className="h-4 w-4" />
            <span className="font-semibold text-sm">{pagination.total}</span>
          </div>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'pending', label: 'Chờ duyệt' },
            { key: 'confirmed', label: 'Xác nhận' },
            { key: 'approved', label: 'Đã duyệt' },
            { key: 'rejected', label: 'Từ chối' },
            { key: 'paid', label: 'Đã TT' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => { setStatusFilter(f.key); setPagination(p => ({ ...p, page: 1 })); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                statusFilter === f.key
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
            >
              {f.label}
              {f.key !== 'all' && statusCounts[f.key] > 0 && (
                <span className={`ml-1.5 px-1.5 py-0.5 text-[10px] rounded-full font-semibold ${
                  statusFilter === f.key ? 'bg-white/20' : 'bg-gray-100'
                }`}>
                  {statusCounts[f.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm Order ID, tên user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all shadow-sm"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)} className="hover:bg-red-100 rounded-full p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Batch Action Bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/60 px-4 py-3 rounded-xl shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-700">
              <CheckSquare className="h-4 w-4" />
              <span>{selectedIds.size} đã chọn</span>
            </div>
            <div className="h-4 w-px bg-indigo-200" />
            <div className="flex items-center gap-2 flex-1">
              {selectedApprovable.length > 0 && (
                <>
                  <button
                    onClick={() => handleBatchAction('approve')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Duyệt tất cả ({selectedApprovable.length})
                  </button>
                  <button
                    onClick={() => handleBatchAction('reject')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-red-600 border border-red-200 text-xs font-medium rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Từ chối ({selectedApprovable.length})
                  </button>
                </>
              )}
              {selectedRevokable.length > 0 && (
                <button
                  onClick={() => handleBatchAction('revoke')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-orange-600 border border-orange-200 text-xs font-medium rounded-lg hover:bg-orange-50 transition-colors"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Thu hồi ({selectedRevokable.length})
                </button>
              )}
            </div>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
            >
              Bỏ chọn
            </button>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="w-10 px-3 py-3 bg-gray-50/80">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  {['Đơn hàng', 'Người dùng', 'Nền tảng', 'Giá trị', 'Cashback', 'Trạng thái', 'Ngày', 'Hành động'].map(h => (
                    <th key={h} className={`px-3 py-3 bg-gray-50/80 text-[11px] font-semibold text-gray-500 uppercase tracking-wider ${
                      ['Giá trị', 'Cashback'].includes(h) ? 'text-right' : 
                      ['Trạng thái', 'Hành động'].includes(h) ? 'text-center' : 'text-left'
                    }`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-3 py-3.5"><div className="h-3.5 w-3.5 bg-gray-100 rounded" /></td>
                      <td className="px-3 py-3.5"><div className="space-y-1"><div className="h-3.5 bg-gray-100 rounded w-40" /><div className="h-3 bg-gray-50 rounded w-28" /></div></td>
                      <td className="px-3 py-3.5"><div className="h-3.5 bg-gray-100 rounded w-24" /></td>
                      <td className="px-3 py-3.5"><div className="h-3.5 bg-gray-100 rounded w-14" /></td>
                      <td className="px-3 py-3.5"><div className="h-3.5 bg-gray-100 rounded w-20 ml-auto" /></td>
                      <td className="px-3 py-3.5"><div className="h-3.5 bg-gray-100 rounded w-14 ml-auto" /></td>
                      <td className="px-3 py-3.5"><div className="h-5 bg-gray-100 rounded-full w-20 mx-auto" /></td>
                      <td className="px-3 py-3.5"><div className="h-3.5 bg-gray-100 rounded w-16" /></td>
                      <td className="px-3 py-3.5"><div className="h-6 bg-gray-100 rounded w-16 mx-auto" /></td>
                    </tr>
                  ))
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-16 text-center">
                      <Package className="h-12 w-12 mx-auto text-gray-200 mb-3" />
                      <p className="text-gray-500 font-medium">Không có giao dịch</p>
                      <p className="text-[11px] text-gray-400 mt-1">Thử đổi bộ lọc trạng thái</p>
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const txId = getTxId(tx);
                    const sc = STATUS_CONFIG[tx.status] || STATUS_CONFIG.pending;
                    const mName = tx.merchant?.merchantName || '—';
                    const mColor = MERCHANT_COLORS[mName] || 'bg-gray-400';
                    const isSelectable = ['pending', 'confirmed', 'approved'].includes(tx.status);
                    const isSelected = selectedIds.has(txId);

                    return (
                      <tr
                        key={txId}
                        className={`group transition-colors ${
                          isSelected 
                            ? 'bg-indigo-50/40 hover:bg-indigo-50/60' 
                            : 'hover:bg-gray-50/80'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="px-3 py-3">
                          {isSelectable ? (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(txId)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          ) : (
                            <div className="h-3.5 w-3.5" />
                          )}
                        </td>

                        {/* Order — clickable + đơn gộp dropdown */}
                        <td className="px-3 py-3">
                          <div className="flex items-start gap-1">
                            <button
                              onClick={() => openDetail(tx)}
                              className="text-left group/order flex-1 min-w-0"
                            >
                              <p className="text-[13px] font-mono font-medium text-gray-800 truncate max-w-[200px] group-hover/order:text-indigo-600 transition-colors" title={tx.orderId || String(txId)}>
                                #{truncateId(tx.orderId || String(txId))}
                              </p>
                              {tx.itemName && (
                                <p className="text-[11px] text-gray-400 truncate max-w-[200px] mt-0.5" title={tx.itemName}>
                                  {tx.itemName}
                                </p>
                              )}
                            </button>
                            {/* Đơn gộp badge + dropdown */}
                            {orderGroupsMap[txId] && (
                              <div className="relative">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedGroup(expandedGroup === txId ? null : txId);
                                  }}
                                  className={`mt-0.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium transition-colors ${
                                    expandedGroup === txId
                                      ? 'bg-indigo-100 text-indigo-700'
                                      : 'bg-gray-100 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600'
                                  }`}
                                  title={`Đơn gộp: ${orderGroupsMap[txId].items.length} sản phẩm`}
                                >
                                  <Layers className="h-3 w-3" />
                                  {orderGroupsMap[txId].items.length}
                                  <ChevronDown className={`h-2.5 w-2.5 transition-transform ${expandedGroup === txId ? 'rotate-180' : ''}`} />
                                </button>
                                {expandedGroup === txId && (
                                  <>
                                    <div className="fixed inset-0 z-30" onClick={() => setExpandedGroup(null)} />
                                    <div className="absolute left-0 top-full mt-1 z-40 w-[340px] bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
                                      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                                        <Layers className="h-3.5 w-3.5 text-indigo-500" />
                                        <span className="text-[11px] font-semibold text-gray-600">
                                          Đơn gộp — {orderGroupsMap[txId].items.length} sản phẩm
                                        </span>
                                      </div>
                                      <div className="max-h-[240px] overflow-y-auto">
                                        {orderGroupsMap[txId].items.map((gtx) => {
                                          const gId = String(gtx.transactionId || gtx.id);
                                          const isCurrent = gId === txId;
                                          const gsc = STATUS_CONFIG[gtx.status] || STATUS_CONFIG.pending;
                                          return (
                                            <div
                                              key={gId}
                                              className={`px-3 py-2 flex items-center gap-2 border-b border-gray-50 last:border-0 cursor-pointer transition-colors ${
                                                isCurrent ? 'bg-indigo-50/50' : 'hover:bg-gray-50'
                                              }`}
                                              onClick={() => { setExpandedGroup(null); openDetail(gtx); }}
                                            >
                                              <div className="flex-1 min-w-0">
                                                <p className="text-[11px] font-medium text-gray-700 truncate">{gtx.itemName || '—'}</p>
                                                <p className="text-[10px] text-gray-400 font-mono truncate">{gtx.orderId}</p>
                                              </div>
                                              <div className="text-right flex-shrink-0">
                                                <p className="text-[11px] font-semibold text-emerald-600 tabular-nums">{formatCurrency(Number(gtx.cashbackAmount))}</p>
                                                <p className="text-[10px] text-gray-400 tabular-nums">{formatCurrency(Number(gtx.orderAmount))}</p>
                                              </div>
                                              {isCurrent ? (
                                                <span className="text-[9px] text-indigo-600 bg-indigo-100 px-1 py-0.5 rounded font-medium flex-shrink-0">▸</span>
                                              ) : (
                                                <span className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded text-[9px] font-medium flex-shrink-0 ${gsc.bg} ${gsc.text}`}>
                                                  <span className={`w-1 h-1 rounded-full ${gsc.dot}`} />
                                                </span>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                      {/* Total */}
                                      <div className="px-3 py-2 bg-gray-50 border-t border-gray-200 flex items-center gap-2">
                                        <span className="flex-1 text-[11px] font-semibold text-gray-500">Tổng</span>
                                        <div className="text-right">
                                          <span className="text-[12px] font-bold text-emerald-700 tabular-nums">
                                            {formatCurrency(orderGroupsMap[txId].items.reduce((s, t) => s + (Number(t.cashbackAmount) || 0), 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* User */}
                        <td className="px-3 py-3">
                          <p className="text-[13px] font-medium text-gray-800 truncate max-w-[130px]">
                            {tx.user?.fullName || '—'}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate max-w-[130px]">
                            {tx.user?.email || `#${tx.userId}`}
                          </p>
                        </td>

                        {/* Merchant */}
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${mColor} ring-2 ring-white`} />
                            <span className="text-[13px] text-gray-600">{mName}</span>
                          </span>
                        </td>

                        {/* Order amount */}
                        <td className="px-3 py-3 text-right">
                          <span className="text-[13px] text-gray-700 tabular-nums">
                            {formatCurrency(tx.orderAmount)}
                          </span>
                        </td>

                        {/* Cashback */}
                        <td className="px-3 py-3 text-right">
                          <span className="text-[13px] font-semibold text-emerald-600 tabular-nums">
                            {formatCurrency(tx.cashbackAmount)}
                          </span>
                          <span className="block text-[10px] text-gray-400 tabular-nums">
                            {tx.cashbackRate}%
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-3 py-3 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                            {sc.label}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="px-3 py-3">
                          <span className="text-[12px] text-gray-500 tabular-nums whitespace-nowrap">
                            {formatDate(tx.purchaseDate || tx.createdAt)}
                          </span>
                          {tx.status === 'pending' && tx.estimatedApproveDate && (
                            <p className="text-[10px] text-orange-500 mt-0.5 whitespace-nowrap">
                              ⏳ Duyệt: {new Date(tx.estimatedApproveDate).toLocaleDateString('vi-VN')}
                            </p>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1">
                            {(tx.status === 'pending' || tx.status === 'confirmed') && (
                              <>
                                <button
                                  onClick={() => handleSingleAction('approve', tx)}
                                  className="h-7 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 rounded-md hover:bg-emerald-100 transition-all active:scale-95"
                                  title="Duyệt"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span className="hidden xl:inline">Duyệt</span>
                                </button>
                                <button
                                  onClick={() => handleSingleAction('reject', tx)}
                                  className="h-7 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-all active:scale-95"
                                  title="Từ chối"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  <span className="hidden xl:inline">Từ chối</span>
                                </button>
                              </>
                            )}
                            {tx.status === 'approved' && (
                              <button
                                onClick={() => handleSingleAction('revoke', tx)}
                                className="h-7 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-orange-700 bg-orange-50 rounded-md hover:bg-orange-100 transition-all active:scale-95"
                                title="Thu hồi hạt gạo"
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                                <span className="hidden xl:inline">Thu hồi</span>
                              </button>
                            )}
                            {tx.status === 'rejected' && tx.rejectionReason && (
                              <span className="text-[11px] text-gray-400 truncate max-w-[80px]" title={tx.rejectionReason}>
                                {tx.rejectionReason.slice(0, 15)}{tx.rejectionReason.length > 15 ? '…' : ''}
                              </span>
                            )}
                            {tx.status === 'rejected' && !tx.rejectionReason && (
                              <span className="text-[11px] text-gray-300">—</span>
                            )}
                            {(tx.status === 'paid' || tx.status === 'cancelled') && (
                              <span className="text-[11px] text-gray-300">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100">
              <p className="text-[11px] text-gray-500 tabular-nums">
                {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} / {pagination.total}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="h-7 w-7 flex items-center justify-center rounded-md border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 text-[11px] font-medium text-gray-600 tabular-nums">
                  {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                  className="h-7 w-7 flex items-center justify-center rounded-md border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]" onClick={() => !actionLoading && (setConfirmDialog(null), setActionReason(''))}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[420px] mx-4 overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Dialog Header */}
            <div className={`px-5 pt-5 pb-4 ${
              confirmDialog.type === 'approve' ? 'bg-emerald-50/80' :
              confirmDialog.type === 'reject' ? 'bg-red-50/80' : 'bg-orange-50/80'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm ${
                  confirmDialog.type === 'approve' ? 'bg-emerald-100 text-emerald-600' :
                  confirmDialog.type === 'reject' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                }`}>
                  {confirmDialog.type === 'approve' && <ShieldCheck className="h-5 w-5" />}
                  {confirmDialog.type === 'reject' && <Ban className="h-5 w-5" />}
                  {confirmDialog.type === 'revoke' && <Undo2 className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[15px] font-semibold text-gray-900">
                    {confirmDialog.type === 'approve' && 'Duyệt giao dịch'}
                    {confirmDialog.type === 'reject' && 'Từ chối giao dịch'}
                    {confirmDialog.type === 'revoke' && 'Thu hồi giao dịch'}
                  </h3>
                  <p className="text-[12px] text-gray-500 truncate">
                    {confirmDialog.count > 1 
                      ? `${confirmDialog.count} giao dịch được chọn`
                      : `#${truncateId(confirmDialog.orderId || confirmDialog.txIds[0])}`
                    }
                  </p>
                </div>
                <button
                  onClick={() => { setConfirmDialog(null); setActionReason(''); }}
                  className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-black/5 transition-colors"
                >
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              </div>
            </div>

            {/* Dialog Body */}
            <div className="px-5 py-4 space-y-3">
              {confirmDialog.type === 'approve' && (
                <p className="text-sm text-gray-600">
                  {confirmDialog.count > 1 
                    ? `Duyệt ${confirmDialog.count} giao dịch và cộng hạt gạo cho người dùng?`
                    : 'Duyệt giao dịch này và cộng hạt gạo cho người dùng?'
                  }
                </p>
              )}

              {confirmDialog.type === 'reject' && (
                <>
                  <p className="text-sm text-gray-600">
                    {confirmDialog.count > 1 
                      ? `Từ chối ${confirmDialog.count} giao dịch?`
                      : 'Từ chối giao dịch này?'
                    }
                  </p>
                  <div>
                    <label className="text-[12px] font-medium text-gray-700">
                      Lý do <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="VD: Đơn không hợp lệ, trùng đơn..."
                      rows={2}
                      autoFocus
                      className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-300 resize-none"
                    />
                  </div>
                </>
              )}

              {confirmDialog.type === 'revoke' && (
                <>
                  <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200/60 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" />
                    <p className="text-[12px] text-orange-700 leading-relaxed">
                      {confirmDialog.count > 1 
                        ? `Thu hồi ${confirmDialog.count} giao dịch — hạt gạo đã cộng sẽ bị trừ lại.`
                        : 'Hạt gạo đã cộng sẽ bị trừ lại từ tài khoản người dùng.'
                      }
                    </p>
                  </div>
                  <div>
                    <label className="text-[12px] font-medium text-gray-700">
                      Lý do thu hồi <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="VD: Đơn bị huỷ, gian lận..."
                      rows={2}
                      autoFocus
                      className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-300 resize-none"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Dialog Footer */}
            <div className="px-5 py-3 bg-gray-50/80 border-t border-gray-100 flex justify-end gap-2">
              <button
                onClick={() => { setConfirmDialog(null); setActionReason(''); }}
                disabled={actionLoading}
                className="h-9 px-4 text-[13px] font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Huỷ
              </button>
              <button
                onClick={executeAction}
                disabled={actionLoading || ((confirmDialog.type === 'reject' || confirmDialog.type === 'revoke') && !actionReason.trim())}
                className={`h-9 px-4 text-[13px] font-medium text-white rounded-lg transition-all disabled:opacity-40 inline-flex items-center gap-1.5 ${
                  confirmDialog.type === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-200' :
                  confirmDialog.type === 'revoke' ? 'bg-orange-600 hover:bg-orange-700 shadow-sm shadow-orange-200' :
                  'bg-red-600 hover:bg-red-700 shadow-sm shadow-red-200'
                }`}
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {actionLoading ? 'Đang xử lý…' : (
                  confirmDialog.type === 'approve' ? `Duyệt${confirmDialog.count > 1 ? ` (${confirmDialog.count})` : ''}` :
                  confirmDialog.type === 'reject' ? `Từ chối${confirmDialog.count > 1 ? ` (${confirmDialog.count})` : ''}` :
                  `Thu hồi${confirmDialog.count > 1 ? ` (${confirmDialog.count})` : ''}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Detail Drawer */}
      {detailTx && (
        <div className="fixed inset-0 z-40" onClick={() => setDetailTx(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />
          <div
            className="absolute right-0 top-0 bottom-0 w-full max-w-[520px] bg-white shadow-2xl overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-5 py-4 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-[15px] font-semibold text-gray-900">Chi tiết giao dịch</h2>
                <p className="text-[12px] text-gray-400 font-mono truncate mt-0.5">
                  #{detailTx.orderId || getTxId(detailTx)}
                </p>
              </div>
              <button
                onClick={() => setDetailTx(null)}
                className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Transaction Info Card */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Thông tin đơn</span>
                  {(() => {
                    const sc = STATUS_CONFIG[detailTx.status] || STATUS_CONFIG.pending;
                    return (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <DetailRow label="Người dùng" icon={<User className="h-3.5 w-3.5" />}>
                    <p className="text-[13px] font-medium text-gray-800">{detailTx.user?.fullName || '—'}</p>
                    <p className="text-[11px] text-gray-400">{detailTx.user?.email}</p>
                  </DetailRow>
                  <DetailRow label="Nền tảng" icon={<Store className="h-3.5 w-3.5" />}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${MERCHANT_COLORS[detailTx.merchant?.merchantName || ''] || 'bg-gray-400'}`} />
                      <span className="text-[13px] font-medium">{detailTx.merchant?.merchantName || '—'}</span>
                    </span>
                  </DetailRow>
                  <DetailRow label="Giá trị đơn" icon={<CreditCard className="h-3.5 w-3.5" />}>
                    <span className="text-[13px] font-semibold text-gray-800 tabular-nums">{formatCurrency(detailTx.orderAmount)}</span>
                  </DetailRow>
                  <DetailRow label="Cashback" icon={<CreditCard className="h-3.5 w-3.5" />}>
                    <span className="text-[13px] font-semibold text-emerald-600 tabular-nums">{formatCurrency(detailTx.cashbackAmount)}</span>
                    <span className="text-[11px] text-gray-400 ml-1">{detailTx.cashbackRate}%</span>
                  </DetailRow>
                </div>

                {/* Order ID with copy */}
                <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-gray-200">
                  <Hash className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  <span className="text-[12px] font-mono text-gray-600 truncate flex-1">{detailTx.orderId || getTxId(detailTx)}</span>
                  <button 
                    onClick={() => copyToClipboard(detailTx.orderId || getTxId(detailTx))}
                    className="h-6 w-6 flex items-center justify-center rounded hover:bg-gray-100 transition-colors"
                    title="Copy Order ID"
                  >
                    <Copy className="h-3 w-3 text-gray-400" />
                  </button>
                </div>

                {/* Dates */}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
                  <span>Tạo: {formatDate(detailTx.createdAt)}</span>
                  {detailTx.purchaseDate && <span>Mua: {formatDate(detailTx.purchaseDate)}</span>}
                  {detailTx.confirmedDate && <span>XN: {formatDate(detailTx.confirmedDate)}</span>}
                  {detailTx.approvedDate && <span>Duyệt: {formatDate(detailTx.approvedDate)}</span>}
                  {detailTx.status === 'pending' && detailTx.estimatedApproveDate && (
                    <span className="text-orange-600 font-medium">
                      ⏳ Dự kiến duyệt: {new Date(detailTx.estimatedApproveDate).toLocaleDateString('vi-VN')}
                    </span>
                  )}
                </div>

                {detailTx.rejectionReason && (
                  <div className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-100 rounded-lg">
                    <AlertCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-[12px] text-red-700">{detailTx.rejectionReason}</p>
                  </div>
                )}
              </div>

              {detailLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  <span className="ml-2 text-sm text-gray-400">Đang tải...</span>
                </div>
              ) : detailData ? (
                <>
                  {/* Related Transactions = Đơn gộp */}
                  {detailData.relatedTransactions?.length > 0 && (() => {
                    const allTxs = [detailTx, ...detailData.relatedTransactions];
                    const totalCashback = allTxs.reduce((s: number, t: any) => s + (Number(t.cashbackAmount) || 0), 0);
                    const totalOrder = allTxs.reduce((s: number, t: any) => s + (Number(t.orderAmount) || 0), 0);
                    return (
                      <details className="group bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <summary className="px-4 py-3 flex items-center gap-3 cursor-pointer select-none hover:bg-gray-50/50 transition-colors list-none [&::-webkit-details-marker]:hidden">
                          <Layers className="h-4 w-4 text-indigo-500 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-gray-800">
                              Đơn gộp <span className="text-indigo-500">({allTxs.length} sản phẩm)</span>
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-[13px] font-bold text-emerald-600 tabular-nums">{formatCurrency(totalCashback)}</p>
                            <p className="text-[10px] text-gray-400 tabular-nums">{formatCurrency(totalOrder)}</p>
                          </div>
                          <ChevronDown className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180 flex-shrink-0" />
                        </summary>
                        <div className="border-t border-gray-100">
                          {/* Current tx */}
                          <div className="px-3 py-2.5 bg-indigo-50/40 border-b border-gray-100 flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-[12px] font-medium text-gray-800 truncate">{detailTx.itemName || 'Sản phẩm chính'}</p>
                              <p className="text-[11px] text-gray-400 font-mono truncate">{detailTx.orderId}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-[12px] font-semibold text-emerald-600 tabular-nums">{formatCurrency(Number(detailTx.cashbackAmount))}</p>
                              <p className="text-[10px] text-gray-400 tabular-nums">{formatCurrency(Number(detailTx.orderAmount))}</p>
                            </div>
                            <span className="text-[10px] text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded font-medium">Hiện tại</span>
                          </div>
                          {/* Related txs */}
                          {detailData.relatedTransactions.map((rtx: any) => {
                            const rsc = STATUS_CONFIG[rtx.status] || STATUS_CONFIG.pending;
                            return (
                              <div
                                key={rtx.transactionId}
                                className="px-3 py-2.5 border-b border-gray-50 last:border-0 flex items-center gap-3 hover:bg-gray-50/50 cursor-pointer transition-colors"
                                onClick={() => {
                                  const mapped: Transaction = {
                                    ...rtx,
                                    id: String(rtx.transactionId),
                                    user: detailTx.user,
                                  };
                                  openDetail(mapped);
                                }}
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="text-[12px] font-medium text-gray-700 truncate">{rtx.itemName || '—'}</p>
                                  <p className="text-[11px] text-gray-400 font-mono truncate">{rtx.orderId}</p>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <p className="text-[12px] font-semibold text-emerald-600 tabular-nums">{formatCurrency(Number(rtx.cashbackAmount))}</p>
                                  <p className="text-[10px] text-gray-400 tabular-nums">{formatCurrency(Number(rtx.orderAmount))}</p>
                                </div>
                                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${rsc.bg} ${rsc.text}`}>
                                  <span className={`w-1 h-1 rounded-full ${rsc.dot}`} />
                                  {rsc.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </details>
                    );
                  })()}

                  {/* Shopee Data — Đối soát */}
                  {detailData.shopeeOrders?.length > 0 && (() => {
                    const firstOrder = detailData.shopeeOrders[0];
                    const raw = firstOrder?.rawData;
                    const checkout = raw?.checkout;
                    const DIVISOR = 100000;
                    const fmtShopee = (v: number) => formatCurrency(Math.round(v / DIVISOR));

                    return (
                      <div className="space-y-3">
                        {/* Checkout Info */}
                        {checkout && (
                          <div className="bg-orange-50/60 border border-orange-200 rounded-xl p-4 space-y-3">
                            <div className="flex items-center gap-2">
                              <Info className="h-4 w-4 text-orange-500" />
                              <h3 className="text-[13px] font-semibold text-gray-800">Shopee Checkout</h3>
                              <span className="text-[10px] font-mono text-gray-400 ml-auto">#{checkout.checkout_id}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Trạng thái</span>
                                <span className={`font-medium ${checkout.conversion_status === 2 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                  {checkout.checkout_status || '—'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Thiết bị</span>
                                <span className="text-gray-700">{checkout.device || '—'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">User</span>
                                <span className={`font-medium ${checkout.user_status === 'New' ? 'text-emerald-600' : 'text-gray-600'}`}>
                                  {checkout.user_status || '—'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Attribution</span>
                                <span className="text-gray-700">{checkout.attribution_type === 2 ? 'Last-click' : checkout.attribution_type === 1 ? 'First-click' : checkout.attribution_type}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Gross Commission</span>
                                <span className="text-gray-700 font-medium tabular-nums">{checkout.gross_commission ? fmtShopee(checkout.gross_commission) : '—'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Net Commission</span>
                                <span className="text-gray-700 font-medium tabular-nums">{checkout.affiliate_net_commission ? fmtShopee(Number(checkout.affiliate_net_commission)) : '—'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Est. Commission</span>
                                <span className="text-orange-600 font-semibold tabular-nums">{checkout.estimated_total_commission ? fmtShopee(checkout.estimated_total_commission) : '—'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Capped</span>
                                <span className="text-gray-700 tabular-nums">{checkout.capped_commission ? fmtShopee(checkout.capped_commission) : '—'}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Items */}
                        <div className="flex items-center gap-2 mb-1">
                          <Package className="h-4 w-4 text-orange-500" />
                          <h3 className="text-[13px] font-semibold text-gray-800">
                            Sản phẩm ({detailData.shopeeOrders.length})
                          </h3>
                        </div>

                        {detailData.shopeeOrders.map((so: any, idx: number) => {
                          const r = so.rawData;
                          const item = r?.item;
                          const calc = r?.calculated;
                          const order = r?.order;

                          return (
                            <div key={so.id || idx} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                              {/* Item header */}
                              <div className="px-3 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                                <div className="flex-1 min-w-0">
                                  <p className="text-[12px] font-medium text-gray-800 truncate">{so.itemName || '—'}</p>
                                  <p className="text-[10px] text-gray-400 font-mono">
                                    item: {so.itemId} · model: {so.modelId}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  {order && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                      order.order_status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' :
                                      order.order_status === 'CANCELLED' ? 'bg-red-50 text-red-700' :
                                      'bg-amber-50 text-amber-700'
                                    }`}>
                                      {order.order_status}
                                    </span>
                                  )}
                                  {item && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                      item.display_item_status === 'Completed' ? 'bg-blue-50 text-blue-700' :
                                      item.display_item_status === 'Cancelled' ? 'bg-red-50 text-red-700' :
                                      'bg-gray-100 text-gray-600'
                                    }`}>
                                      {item.display_item_status || item.item_status}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Item details grid */}
                              <div className="px-3 py-2.5 space-y-2">
                                <div className="grid grid-cols-3 gap-2 text-[11px]">
                                  <div>
                                    <p className="text-gray-400">Shop</p>
                                    <p className="text-gray-700 font-medium truncate">{so.shopName || '—'}</p>
                                  </div>
                                  <div>
                                    <p className="text-gray-400">SL</p>
                                    <p className="text-gray-700 font-medium">{so.quantity || 1}</p>
                                  </div>
                                  <div>
                                    <p className="text-gray-400">Giá SP</p>
                                    <p className="text-gray-700 font-medium tabular-nums">{formatCurrency(Number(so.itemPrice) || 0)}</p>
                                  </div>
                                </div>

                                {/* Key reconciliation data */}
                                <div className="bg-gray-50 rounded-lg p-2.5 grid grid-cols-2 gap-2 text-[11px]">
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Đơn hàng (DB)</span>
                                    <span className="text-gray-700 font-semibold tabular-nums">{formatCurrency(Number(so.orderAmount) || 0)}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Commission (Shopee)</span>
                                    <span className="text-orange-600 font-semibold tabular-nums">
                                      {item?.item_commission ? fmtShopee(item.item_commission) : formatCurrency(Number(so.estimatedCommission) || 0)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">% Platform</span>
                                    <span className="text-gray-700 tabular-nums">
                                      {item?.platform_commission_rate ? `${(item.platform_commission_rate / 100).toFixed(1)}%` : `${so.commissionRate || 0}%`}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">% Brand</span>
                                    <span className="text-gray-700 tabular-nums">
                                      {item?.brand_commission_rate ? `${(item.brand_commission_rate / 100).toFixed(1)}%` : '0%'}
                                    </span>
                                  </div>
                                </div>

                                {/* Cashback calculated */}
                                {calc && (
                                  <div className="bg-emerald-50/50 rounded-lg p-2.5 grid grid-cols-2 gap-2 text-[11px]">
                                    <div className="flex justify-between">
                                      <span className="text-emerald-700/60">Cashback</span>
                                      <span className="text-emerald-700 font-bold tabular-nums">{formatCurrency(Number(so.cashbackAmount) || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-emerald-700/60">% Cashback</span>
                                      <span className="text-emerald-700 font-bold tabular-nums">{calc.cashbackRatePercent}%</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-emerald-700/60">Rank</span>
                                      <span className="text-emerald-700 font-medium capitalize">{calc.userRank || '—'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-emerald-700/60">Value ratio</span>
                                      <span className="text-emerald-700 tabular-nums">{calc.itemValueRatio ? `${(calc.itemValueRatio * 100).toFixed(1)}%` : '—'}</span>
                                    </div>
                                    {so.coinsCredited && (
                                      <div className="col-span-2 flex justify-between border-t border-emerald-200/50 pt-1.5 mt-0.5">
                                        <span className="text-emerald-700/60">Hạt gạo đã cộng</span>
                                        <span className="text-indigo-600 font-medium">✓ {so.coinsCreditedAt ? formatDate(so.coinsCreditedAt) : 'Đã cộng'}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Fraud info */}
                                {item?.is_fraud === 1 && (
                                  <div className="flex items-start gap-2 p-2 bg-red-50 border border-red-100 rounded-lg">
                                    <AlertCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                                    <p className="text-[11px] text-red-700">Fraud detected: {item.fraud_reason || 'Không rõ lý do'}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Full raw JSON toggle */}
                        <details className="group">
                          <summary className="text-[11px] text-indigo-600 cursor-pointer hover:text-indigo-700 select-none flex items-center gap-1">
                            <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
                            Xem toàn bộ raw data
                          </summary>
                          <pre className="mt-2 text-[10px] text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3 overflow-x-auto max-h-[300px] overflow-y-auto">
                            {JSON.stringify(detailData.shopeeOrders.map((so: any) => ({
                              id: so.id,
                              orderSn: so.orderSn,
                              itemId: so.itemId,
                              itemName: so.itemName,
                              rawData: so.rawData,
                            })), null, 2)}
                          </pre>
                        </details>
                      </div>
                    );
                  })()}

                  {/* No data case */}
                  {(!detailData.shopeeOrders || detailData.shopeeOrders.length === 0) && 
                   (!detailData.relatedTransactions || detailData.relatedTransactions.length === 0) && (
                    <div className="text-center py-6">
                      <Info className="h-8 w-8 mx-auto text-gray-200 mb-2" />
                      <p className="text-[12px] text-gray-400">Không có dữ liệu bổ sung</p>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}

function DetailRow({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-[11px] text-gray-500">
        {icon}
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}
