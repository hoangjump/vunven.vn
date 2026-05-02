'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api';
import { 
  DollarSign, ChevronLeft, ChevronRight,
  Calendar, AlertCircle, CheckCircle, Clock, XCircle, 
  CreditCard, Building, Wallet, QrCode, Download,
  CheckSquare, Square, MinusSquare, Loader2, FileSpreadsheet,
  ArrowUpDown, Banknote
} from 'lucide-react';

interface Withdrawal {
  withdrawalId?: number;
  id?: string;
  userId: string;
  user?: { email: string; fullName: string };
  amount: number;
  fee: number;
  netAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'rejected' | 'cancelled';
  method?: string;
  paymentMethod?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  accountDetails?: {
    bankName?: string;
    bankAccount?: string;
    bankAccountNumber?: string;
    accountHolder?: string;
    bankAccountName?: string;
  };
  note?: string;
  adminNote?: string;
  requestedAt?: string;
  createdAt: string;
  processedAt?: string;
  completedAt?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function WithdrawalsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [qrModal, setQrModal] = useState<{
    show: boolean; bankName: string; bankAccount: string;
    accountHolder: string; amount: number; wdId: number | string; requestedAt: string;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const response = await adminService.getWithdrawals(
        pagination.page, pagination.limit,
        statusFilter !== 'all' ? statusFilter : undefined,
      );
      if (response.success) {
        const wdData = response.data?.data || response.data?.withdrawals || response.data || [];
        setWithdrawals(Array.isArray(wdData) ? wdData : []);
        if (response.data?.meta) {
          setPagination(prev => ({ ...prev, total: response.data.meta.total || 0, totalPages: response.data.meta.totalPages || 1 }));
        } else if (response.data?.pagination) {
          setPagination(response.data.pagination);
        }
      } else {
        setWithdrawals([]);
      }
    } catch (err: any) {
      setWithdrawals([]);
      setError(err.response?.data?.message || 'Không thể tải danh sách');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) fetchWithdrawals();
  }, [isAuthenticated, pagination.page, statusFilter]);

  // Clear selection on filter/page change
  useEffect(() => { setSelectedIds(new Set()); }, [statusFilter, pagination.page]);

  if (!isAuthenticated) return null;

  // ===== Helpers =====
  const getWdId = (wd: Withdrawal) => wd.withdrawalId || wd.id || '';
  const getAcct = (wd: Withdrawal) => wd.accountDetails || {};

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + 'đ';

  const statusMap: Record<string, { color: string; bg: string; icon: any; text: string }> = {
    pending: { color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', icon: Clock, text: 'Chờ xử lý' },
    processing: { color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200', icon: Loader2, text: 'Đang xử lý' },
    completed: { color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: CheckCircle, text: 'Hoàn thành' },
    rejected: { color: 'text-red-700', bg: 'bg-red-50 border-red-200', icon: XCircle, text: 'Từ chối' },
    cancelled: { color: 'text-gray-600', bg: 'bg-gray-50 border-gray-200', icon: XCircle, text: 'Đã hủy' },
  };

  const getPaymentIcon = (method: string) => {
    if (method === 'bank_transfer') return <Building className="h-4 w-4 text-blue-500" />;
    if (['momo', 'zalopay', 'ewallet'].includes(method)) return <Wallet className="h-4 w-4 text-pink-500" />;
    return <CreditCard className="h-4 w-4 text-gray-500" />;
  };

  // ===== Selection =====
  const selectableWds = withdrawals.filter(wd => wd.status === 'pending' || wd.status === 'processing');
  const allSelectableIds = selectableWds.map(wd => getWdId(wd));
  const isAllSelected = allSelectableIds.length > 0 && allSelectableIds.every(id => selectedIds.has(id));
  const isSomeSelected = allSelectableIds.some(id => selectedIds.has(id));

  const toggleSelect = (id: string | number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allSelectableIds));
    }
  };

  // ===== Selected summary =====
  const selectedWithdrawals = withdrawals.filter(wd => selectedIds.has(getWdId(wd)));
  const selectedTotal = selectedWithdrawals.reduce((sum, wd) => sum + Math.round(Number(wd.amount)), 0);
  const selectedPendingCount = selectedWithdrawals.filter(wd => wd.status === 'pending').length;
  const selectedProcessingCount = selectedWithdrawals.filter(wd => wd.status === 'processing').length;

  // ===== Actions =====
  const handleProcess = async (wdId: number | string) => {
    try {
      setProcessingId(String(wdId));
      await adminService.processWithdrawal(String(wdId));
      await fetchWithdrawals();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể xử lý');
    } finally { setProcessingId(null); }
  };

  const handleApprove = async (wdId: number | string) => {
    try {
      setProcessingId(String(wdId));
      await adminService.approveWithdrawal(String(wdId));
      await fetchWithdrawals();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể duyệt');
    } finally { setProcessingId(null); }
  };

  const handleReject = async (wdId: number | string) => {
    const reason = prompt('Nhập lý do từ chối:');
    if (!reason) return;
    try {
      setProcessingId(String(wdId));
      await adminService.rejectWithdrawal(String(wdId), reason);
      await fetchWithdrawals();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể từ chối');
    } finally { setProcessingId(null); }
  };

  // ===== Batch Actions =====
  const handleBatchProcess = async () => {
    const ids = selectedWithdrawals.filter(wd => wd.status === 'pending').map(wd => getWdId(wd));
    if (ids.length === 0) return;
    if (!confirm('Xử lý ' + ids.length + ' yêu cầu đổi thưởng?')) return;
    setBatchProcessing(true);
    let ok = 0, fail = 0;
    for (const id of ids) { try { await adminService.processWithdrawal(String(id)); ok++; } catch { fail++; } }
    setBatchProcessing(false);
    setSelectedIds(new Set());
    setSuccess('Đã xử lý ' + ok + '/' + ids.length + ' yêu cầu' + (fail > 0 ? ' (' + fail + ' lỗi)' : ''));
    await fetchWithdrawals();
  };

  const handleBatchComplete = async () => {
    const ids = selectedWithdrawals.filter(wd => wd.status === 'processing').map(wd => getWdId(wd));
    if (ids.length === 0) return;
    if (!confirm('Hoàn thành ' + ids.length + ' yêu cầu đổi thưởng?')) return;
    setBatchProcessing(true);
    let ok = 0, fail = 0;
    for (const id of ids) { try { await adminService.approveWithdrawal(String(id)); ok++; } catch { fail++; } }
    setBatchProcessing(false);
    setSelectedIds(new Set());
    setSuccess('Hoàn thành ' + ok + '/' + ids.length + ' yêu cầu' + (fail > 0 ? ' (' + fail + ' lỗi)' : ''));
    await fetchWithdrawals();
  };

  const handleBatchReject = async () => {
    const ids = selectedWithdrawals.map(wd => getWdId(wd));
    if (ids.length === 0) return;
    const reason = prompt('Nhập lý do từ chối cho ' + ids.length + ' yêu cầu:');
    if (!reason) return;
    setBatchProcessing(true);
    let ok = 0, fail = 0;
    for (const id of ids) { try { await adminService.rejectWithdrawal(String(id), reason); ok++; } catch { fail++; } }
    setBatchProcessing(false);
    setSelectedIds(new Set());
    setSuccess('Từ chối ' + ok + '/' + ids.length + ' yêu cầu' + (fail > 0 ? ' (' + fail + ' lỗi)' : ''));
    await fetchWithdrawals();
  };

  // ===== Export CSV for bank batch transfer =====
  const handleExportCSV = () => {
    const items = selectedWithdrawals.length > 0
      ? selectedWithdrawals
      : withdrawals.filter(wd => wd.status === 'pending' || wd.status === 'processing');
    if (items.length === 0) { setError('Không có yêu cầu nào để xuất'); return; }

    const header = ['STT', 'Ngân hàng', 'Số tài khoản', 'Tên chủ TK', 'Số tiền', 'Nội dung CK', 'User', 'Email', 'ID'];
    const rows = items.map((wd, i) => {
      const acct = getAcct(wd);
      const wdId = getWdId(wd);
      return [
        i + 1,
        acct.bankName || wd.bankName || '',
        acct.bankAccount || acct.bankAccountNumber || wd.bankAccountNumber || '',
        acct.accountHolder || acct.bankAccountName || wd.bankAccountName || '',
        Math.round(Number(wd.amount)),
        'vunven ' + wdId,
        wd.user?.fullName || '',
        wd.user?.email || '',
        wdId,
      ];
    });
    const totalAmount = items.reduce((s, wd) => s + Math.round(Number(wd.amount)), 0);
    rows.push(['', '', '', 'TỔNG CỘNG', totalAmount, '', '', '', '']);

    const csvContent = '\uFEFF' + [header, ...rows].map(r => r.map(c => '"' + c + '"').join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rut-tien_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    setSuccess('Đã xuất ' + items.length + ' yêu cầu (' + formatCurrency(totalAmount) + ')');
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Đổi thưởng</h1>
            <p className="text-sm text-gray-500 mt-1">Quản lý yêu cầu đổi thưởng</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Xuất CSV
            </button>
            <div className="flex items-center gap-2 bg-orange-50 px-4 py-2 rounded-lg border border-orange-200">
              <DollarSign className="h-4 w-4 text-orange-600" />
              <span className="font-semibold text-orange-600 text-sm">{pagination.total} yêu cầu</span>
            </div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-2">
          {['all', 'pending', 'processing', 'completed', 'rejected'].map(s => {
            const labels: Record<string, string> = { all: 'Tất cả', pending: 'Chờ xử lý', processing: 'Đang xử lý', completed: 'Hoàn thành', rejected: 'Từ chối' };
            const isActive = statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPagination(prev => ({ ...prev, page: 1 })); }}
                className={'px-4 py-2 rounded-lg text-sm font-medium transition ' + (isActive ? 'bg-orange-500 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}
              >
                {labels[s]}
              </button>
            );
          })}
        </div>

        {/* Alerts */}
        {error && (
          <div className="bg-red-50 border border-red-200 p-3 rounded-lg flex items-center">
            <AlertCircle className="h-4 w-4 text-red-500 mr-2 flex-shrink-0" />
            <span className="text-red-700 text-sm flex-1">{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600"><XCircle className="h-4 w-4" /></button>
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg flex items-center">
            <CheckCircle className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
            <span className="text-emerald-700 text-sm flex-1">{success}</span>
            <button onClick={() => setSuccess(null)} className="text-emerald-400 hover:text-emerald-600"><XCircle className="h-4 w-4" /></button>
          </div>
        )}

        {/* Batch action bar (sticky) */}
        {selectedIds.size > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-4 sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">
                Đã chọn <strong>{selectedIds.size}</strong> · <strong>{formatCurrency(selectedTotal)}</strong>
              </span>
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              {selectedPendingCount > 0 && (
                <button onClick={handleBatchProcess} disabled={batchProcessing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 text-white text-xs font-medium rounded-lg hover:bg-blue-600 disabled:opacity-50 transition">
                  {batchProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowUpDown className="h-3 w-3" />}
                  Xử lý ({selectedPendingCount})
                </button>
              )}
              {selectedProcessingCount > 0 && (
                <button onClick={handleBatchComplete} disabled={batchProcessing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-white text-xs font-medium rounded-lg hover:bg-emerald-600 disabled:opacity-50 transition">
                  {batchProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                  Hoàn thành ({selectedProcessingCount})
                </button>
              )}
              <button onClick={handleExportCSV} disabled={batchProcessing}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50 transition">
                <Download className="h-3 w-3" /> Xuất CSV
              </button>
              <button onClick={handleBatchReject} disabled={batchProcessing}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white text-xs font-medium rounded-lg hover:bg-red-600 disabled:opacity-50 transition">
                <XCircle className="h-3 w-3" /> Từ chối
              </button>
              <button onClick={() => setSelectedIds(new Set())}
                className="px-3 py-1.5 text-gray-500 text-xs hover:text-gray-700">Bỏ chọn</button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50/80">
                <tr>
                  <th className="pl-4 pr-2 py-3 w-10">
                    <button onClick={toggleSelectAll} className="text-gray-400 hover:text-gray-600">
                      {isAllSelected ? <CheckSquare className="h-5 w-5 text-blue-500" />
                        : isSomeSelected ? <MinusSquare className="h-5 w-5 text-blue-400" />
                        : <Square className="h-5 w-5" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Người dùng</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Số tiền</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngân hàng</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="pl-4 py-4"><div className="h-4 w-4 bg-gray-200 rounded" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-32" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-20 ml-auto" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-36" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-20" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-24" /></td>
                      <td className="px-4 py-4"><div className="h-4 bg-gray-200 rounded w-20 mx-auto" /></td>
                    </tr>
                  ))
                ) : withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-gray-400">
                      <Banknote className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">Không có yêu cầu đổi thưởng</p>
                    </td>
                  </tr>
                ) : withdrawals.map((wd) => {
                  const wdId = getWdId(wd);
                  const acct = getAcct(wd);
                  const st = statusMap[wd.status] || statusMap.pending;
                  const StatusIcon = st.icon;
                  const isSelectable = wd.status === 'pending' || wd.status === 'processing';
                  const isSelected = selectedIds.has(wdId);
                  const bankName = acct.bankName || wd.bankName || '';
                  const bankAccount = acct.bankAccount || acct.bankAccountNumber || wd.bankAccountNumber || '';
                  const accountHolder = acct.accountHolder || acct.bankAccountName || wd.bankAccountName || '';
                  const method = wd.method || wd.paymentMethod || '';

                  return (
                    <tr key={wdId} className={'transition ' + (isSelected ? 'bg-blue-50/50' : 'hover:bg-gray-50/50')}>
                      <td className="pl-4 pr-2 py-3">
                        {isSelectable ? (
                          <button onClick={() => toggleSelect(wdId)} className="text-gray-400 hover:text-gray-600">
                            {isSelected ? <CheckSquare className="h-5 w-5 text-blue-500" /> : <Square className="h-5 w-5" />}
                          </button>
                        ) : <div className="h-5 w-5" />}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                            {wd.user?.fullName?.charAt(0) || 'U'}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">{wd.user?.fullName || '—'}</div>
                            <div className="text-xs text-gray-400 truncate">{wd.user?.email || ''}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="text-sm font-semibold text-gray-900">{formatCurrency(Number(wd.amount))}</div>
                        <div className="text-xs text-gray-400 flex items-center justify-end gap-1">
                          {getPaymentIcon(method)}
                          <span className="capitalize">{method.replace('_', ' ') || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {bankName ? (
                          <div className="space-y-0.5">
                            <div className="text-sm font-medium text-gray-900">{bankName}</div>
                            <div className="text-xs font-mono text-gray-600">{bankAccount}</div>
                            <div className="text-xs text-gray-400">{accountHolder}</div>
                          </div>
                        ) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ' + st.bg + ' ' + st.color}>
                          <StatusIcon className={'h-3 w-3' + (wd.status === 'processing' ? ' animate-spin' : '')} />
                          {st.text}
                        </span>
                        {wd.adminNote && <div className="text-xs text-gray-400 mt-1 max-w-[120px] truncate" title={wd.adminNote}>{wd.adminNote}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs text-gray-500">{formatDate(wd.requestedAt || wd.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {wd.status === 'pending' && (
                            <>
                              {bankAccount && (
                                <button
                                  onClick={() => setQrModal({ show: true, bankName, bankAccount, accountHolder, amount: Math.round(Number(wd.amount)), wdId, requestedAt: wd.requestedAt || wd.createdAt })}
                                  className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition" title="QR Chuyển khoản">
                                  <QrCode className="h-4 w-4" />
                                </button>
                              )}
                              <button onClick={() => handleProcess(wdId)} disabled={processingId === String(wdId)}
                                className="px-2.5 py-1 bg-blue-500 text-white text-xs rounded-md hover:bg-blue-600 disabled:opacity-50 transition">Xử lý</button>
                              <button onClick={() => handleReject(wdId)} disabled={processingId === String(wdId)}
                                className="px-2.5 py-1 text-red-600 border border-red-200 text-xs rounded-md hover:bg-red-50 disabled:opacity-50 transition">Từ chối</button>
                            </>
                          )}
                          {wd.status === 'processing' && (
                            <>
                              {bankAccount && (
                                <button
                                  onClick={() => setQrModal({ show: true, bankName, bankAccount, accountHolder, amount: Math.round(Number(wd.amount)), wdId, requestedAt: wd.requestedAt || wd.createdAt })}
                                  className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition" title="QR Chuyển khoản">
                                  <QrCode className="h-4 w-4" />
                                </button>
                              )}
                              <button onClick={() => handleApprove(wdId)} disabled={processingId === String(wdId)}
                                className="px-2.5 py-1 bg-emerald-500 text-white text-xs rounded-md hover:bg-emerald-600 disabled:opacity-50 transition">Hoàn thành</button>
                              <button onClick={() => handleReject(wdId)} disabled={processingId === String(wdId)}
                                className="px-2.5 py-1 text-red-600 border border-red-200 text-xs rounded-md hover:bg-red-50 disabled:opacity-50 transition">Từ chối</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
              <div className="text-xs text-gray-500">
                {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} / {pagination.total}
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))} disabled={pagination.page === 1}
                  className="p-1.5 border rounded-md disabled:opacity-30 hover:bg-gray-50">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-3 py-1 bg-orange-50 text-orange-600 rounded-md text-sm font-medium">
                  {pagination.page}/{pagination.totalPages}
                </span>
                <button onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))} disabled={pagination.page === pagination.totalPages}
                  className="p-1.5 border rounded-md disabled:opacity-30 hover:bg-gray-50">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QR Code Modal */}
      {qrModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setQrModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <QrCode className="h-5 w-5" />
                <h3 className="font-semibold">QR Chuyển khoản</h3>
              </div>
              <button onClick={() => setQrModal(null)} className="text-white/80 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            {(() => {
              const ts = qrModal.requestedAt ? new Date(qrModal.requestedAt).getTime().toString().slice(-6) : Date.now().toString().slice(-6);
              const qrDes = 'vunven+' + qrModal.wdId + '+' + ts;
              const qrUrl = 'https://qr.sepay.vn/img?acc=' + encodeURIComponent(qrModal.bankAccount) + '&bank=' + encodeURIComponent(qrModal.bankName) + '&amount=' + qrModal.amount + '&des=' + encodeURIComponent(qrDes) + '&template=compact';
              return (
                <>
                  <div className="px-6 py-4 bg-gray-50 border-b">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-gray-500 text-xs">Ngân hàng</span><p className="font-semibold text-gray-900">{qrModal.bankName}</p></div>
                      <div><span className="text-gray-500 text-xs">Số tiền</span><p className="font-semibold text-orange-600">{qrModal.amount.toLocaleString('vi-VN')}đ</p></div>
                      <div><span className="text-gray-500 text-xs">Số tài khoản</span><p className="font-semibold font-mono text-gray-900">{qrModal.bankAccount}</p></div>
                      <div><span className="text-gray-500 text-xs">Chủ TK</span><p className="font-semibold text-gray-900">{qrModal.accountHolder}</p></div>
                    </div>
                    <div className="mt-3 pt-3 border-t"><span className="text-gray-500 text-xs">Nội dung CK</span><p className="font-semibold font-mono text-blue-600 text-sm">{qrDes}</p></div>
                  </div>
                  <div className="px-6 py-5 flex flex-col items-center">
                    <img src={qrUrl} alt="QR" className="w-56 h-56 object-contain rounded-lg border" />
                    <p className="text-xs text-gray-400 mt-3">Quét mã QR bằng app ngân hàng</p>
                  </div>
                  <div className="px-6 py-3 border-t bg-gray-50 flex gap-3">
                    <a href={qrUrl} target="_blank" rel="noopener noreferrer" className="flex-1 text-center px-4 py-2 bg-white border text-gray-700 rounded-lg text-sm hover:bg-gray-50">Tải QR</a>
                    <button onClick={() => { setQrModal(null); handleProcess(qrModal.wdId); }} className="flex-1 px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 font-medium">✓ Đã chuyển</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
