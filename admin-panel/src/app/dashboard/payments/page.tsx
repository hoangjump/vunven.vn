'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  CreditCard,
  Check,
  X,
  Clock,
  Search,
  Filter,
  Eye,
} from 'lucide-react';
import { paymentService } from '@/lib/api';

function PageLoading() {
  return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  );
}

interface Payment {
  id: number;
  orderCode: string;
  amount: number;
  description: string;
  paymentStatus: 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED';
  paymentType: 'NAP_TIEN' | 'MUA_XU' | 'DICH_VU';
  transactionCode?: string;
  userId?: number;
  user?: {
    userId: number;
    email?: string;
    fullName?: string;
  };
  createdAt: string;
  paidAt?: string;
}

function PaymentsContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchPayments();
  }, [isAuthenticated, router, page, statusFilter, typeFilter]);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (typeFilter !== 'all') params.paymentType = typeFilter;
      if (search) params.search = search;

      const response = await fetch('/api/admin/payments?' + new URLSearchParams(params), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`,
        },
      });
      const data = await response.json();
      setPayments(data.payments || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, typeFilter, search]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-700';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-700';
      case 'FAILED':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PAID':
        return <Check className="h-4 w-4" />;
      case 'PENDING':
        return <Clock className="h-4 w-4" />;
      case 'CANCELLED':
        return <X className="h-4 w-4" />;
      case 'FAILED':
        return <X className="h-4 w-4" />;
      default:
        return null;
    }
  };

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <CreditCard className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Quản Lý Thanh Toán</h1>
              <p className="text-gray-500 text-sm">Theo dõi giao dịch PayOS</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-4">
            {/* Search */}
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm kiếm order code, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchPayments()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="PENDING">Chờ thanh toán</option>
              <option value="PAID">Đã thanh toán</option>
              <option value="CANCELLED">Đã hủy</option>
              <option value="FAILED">Thất bại</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
            >
              <option value="all">Tất cả loại</option>
              <option value="NAP_TIEN">Nạp tiền</option>
              <option value="MUA_XU">Mua hạt gạo</option>
              <option value="DICH_VU">Dịch vụ</option>
            </select>

            <button
              onClick={fetchPayments}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Lọc
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <div className="text-sm text-gray-500 mb-1">Tổng giao dịch</div>
            <div className="text-2xl font-bold text-gray-900">{total}</div>
          </div>
          <div className="bg-green-50 rounded-xl p-4">
            <div className="text-sm text-green-600 mb-1">Đã thanh toán</div>
            <div className="text-2xl font-bold text-green-700">
              {payments.filter((p) => p.paymentStatus === 'PAID').length}
            </div>
          </div>
          <div className="bg-yellow-50 rounded-xl p-4">
            <div className="text-sm text-yellow-600 mb-1">Chờ thanh toán</div>
            <div className="text-2xl font-bold text-yellow-700">
              {payments.filter((p) => p.paymentStatus === 'PENDING').length}
            </div>
          </div>
          <div className="bg-orange-50 rounded-xl p-4">
            <div className="text-sm text-orange-600 mb-1">Tổng tiền (tháng)</div>
            <div className="text-2xl font-bold text-orange-700">
              {payments
                .filter((p) => p.paymentStatus === 'PAID')
                .reduce((sum, p) => sum + p.amount, 0)
                .toLocaleString('vi-VN')}
              đ
            </div>
          </div>
        </div>

        {/* Payments Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Order Code</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">User</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Số tiền</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Loại</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Trạng thái</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Ngày tạo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center">
                      <div className="flex justify-center">
                        <div className="h-6 w-6 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
                      </div>
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Không có giao dịch nào
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm font-medium text-gray-900">{payment.orderCode}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{payment.user?.fullName || `User ${payment.userId}`}</div>
                          <div className="text-gray-500">{payment.user?.email || ''}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-900">
                          {payment.amount.toLocaleString('vi-VN')}đ
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                          {payment.paymentType === 'NAP_TIEN' ? 'Nạp tiền' : payment.paymentType === 'MUA_XU' ? 'Mua hạt gạo' : 'Dịch vụ'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${getStatusBadge(payment.paymentStatus)}`}>
                          {getStatusIcon(payment.paymentStatus)}
                          {payment.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(payment.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Eye className="h-4 w-4 text-gray-600" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > 20 && (
            <div className="px-4 py-3 border-t flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Hiển thị {(page - 1) * 20 + 1}-{Math.min(page * 20, total)} / {total}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Trước
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * 20 >= total}
                  className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Payment Detail Modal */}
        {selectedPayment && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-lg">
              <h3 className="text-lg font-semibold mb-4">Chi tiết thanh toán</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Order Code:</span>
                  <span className="font-mono font-medium">{selectedPayment.orderCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Số tiền:</span>
                  <span className="font-semibold">{selectedPayment.amount.toLocaleString('vi-VN')}đ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Trạng thái:</span>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${getStatusBadge(selectedPayment.paymentStatus)}`}>
                    {getStatusIcon(selectedPayment.paymentStatus)}
                    {selectedPayment.paymentStatus}
                  </span>
                </div>
                {selectedPayment.transactionCode && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Mã GD:</span>
                    <span className="font-mono text-sm">{selectedPayment.transactionCode}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Ngày tạo:</span>
                  <span>{new Date(selectedPayment.createdAt).toLocaleString('vi-VN')}</span>
                </div>
                {selectedPayment.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ngày thanh toán:</span>
                    <span>{new Date(selectedPayment.paidAt).toLocaleString('vi-VN')}</span>
                  </div>
                )}
                <div className="pt-3 border-t">
                  <p className="text-sm text-gray-600">{selectedPayment.description}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="mt-6 w-full py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PaymentsContent />
    </Suspense>
  );
}
