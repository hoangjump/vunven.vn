'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { partnerAdminService, Partner, PartnerStats } from '@/lib/api';
import {
  Users2, Search, ChevronLeft, ChevronRight,
  Calendar, AlertCircle, Crown, TrendingUp,
  DollarSign,
} from 'lucide-react';

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function PartnersPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [partners, setPartners] = useState<Partner[]>([]);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    async function fetchPartners() {
      try {
        setLoading(true);
        const params: any = { page: pagination.page, limit: pagination.limit };
        if (search) params.search = search;
        if (tierFilter) params.tier = tierFilter;
        if (statusFilter) params.status = statusFilter;

        const response = await partnerAdminService.getAll(params);
        if (response.success && response.data) {
          const d = response.data as any;
          const partnersData = d.partners || d || [];
          setPartners(Array.isArray(partnersData) ? partnersData : []);
          setPagination({
            page: d.page || pagination.page,
            limit: d.limit || pagination.limit,
            total: d.total || 0,
            totalPages: d.totalPages || Math.ceil((d.total || 0) / pagination.limit),
          });
        } else {
          setPartners([]);
        }
      } catch (err: any) {
        console.error('Failed to fetch partners:', err);
        setError(err.response?.data?.message || 'Khong the tai danh sach doi tac');
        setPartners([]);
      } finally {
        setLoading(false);
      }
    }

    if (isAuthenticated) {
      fetchPartners();
    }
  }, [isAuthenticated, pagination.page, search, tierFilter, statusFilter]);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await partnerAdminService.getStats();
        if (response.success) {
          setStats(response.data);
        }
      } catch (err) {
        console.error('Failed to fetch partner stats:', err);
      }
    }

    if (isAuthenticated) {
      fetchStats();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const getTierBadge = (tier: string) => {
    const styles: Record<string, string> = {
      free: 'bg-gray-100 text-gray-700',
      pro: 'bg-blue-100 text-blue-700',
      ultra: 'bg-purple-100 text-purple-700',
    };
    const labels: Record<string, string> = {
      free: 'Free',
      pro: 'Pro',
      ultra: 'Ultra',
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[tier] || 'bg-gray-100 text-gray-800'}`}>
        <Crown className="h-3 w-3" />
        {labels[tier] || tier}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: 'bg-green-100 text-green-700',
      suspended: 'bg-red-100 text-red-700',
      pending: 'bg-yellow-100 text-yellow-700',
    };
    const labels: Record<string, string> = {
      active: 'Hoat dong',
      suspended: 'Tam ngung',
      pending: 'Cho duyet',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Quan ly doi tac</h1>
            <p className="text-gray-500 mt-2">Danh sach tat ca doi tac trong he thong</p>
          </div>
          <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg">
            <Users2 className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-blue-600">{pagination.total} doi tac</span>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Tong doi tac</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(stats.totalPartners)}</p>
                </div>
                <div className="bg-blue-500 p-3 rounded-lg">
                  <Users2 className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Phan loai</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-sm"><span className="font-semibold text-gray-700">{stats.totalFree ?? 0}</span> Free</span>
                    <span className="text-sm"><span className="font-semibold text-blue-600">{stats.totalPro ?? 0}</span> Pro</span>
                    <span className="text-sm"><span className="font-semibold text-purple-600">{stats.totalUltra ?? 0}</span> Ultra</span>
                  </div>
                </div>
                <div className="bg-purple-500 p-3 rounded-lg">
                  <Crown className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Trang thai</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-sm"><span className="font-semibold text-green-600">{stats.totalPartners ?? 0}</span> Total</span>
                  </div>
                </div>
                <div className="bg-green-500 p-3 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Doanh thu</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(stats.totalRevenue)}</p>
                </div>
                <div className="bg-orange-500 p-3 rounded-lg">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search & Filter */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Tim kiem theo nickname, email..."
                value={search}
                onChange={handleSearchChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">Tat ca tier</option>
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="ultra">Ultra</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">Tat ca trang thai</option>
              <option value="active">Hoat dong</option>
              <option value="suspended">Tam ngung</option>
              <option value="pending">Cho duyet</option>
            </select>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Partners Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nickname
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ten hien thi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tier
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trang thai
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngay tao
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  [...Array(5)].map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-12"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-40"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
                    </tr>
                  ))
                ) : partners.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      <Users2 className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                      <p>Khong co doi tac nao</p>
                    </td>
                  </tr>
                ) : (
                  partners.map((partner) => (
                    <tr
                      key={partner.partnerId}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => router.push(`/dashboard/partners/${partner.partnerId}`)}
                    >
                      <td className="px-6 py-4 text-sm text-gray-500">
                        #{partner.partnerId}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 overflow-hidden">
                            {partner.logoUrl ? (
                              <img src={partner.logoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              partner.nickname?.charAt(0)?.toUpperCase() || 'P'
                            )}
                          </div>
                          <span className="ml-3 text-sm font-medium text-gray-900">{partner.nickname}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {partner.displayName}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {partner.user?.email || '—'}
                      </td>
                      <td className="px-6 py-4">
                        {getTierBadge(partner.tier)}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(partner.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <Calendar className="h-4 w-4" />
                          {formatDate(partner.createdAt)}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Hien thi <span className="font-medium">{(pagination.page - 1) * pagination.limit + 1}</span> den{' '}
                  <span className="font-medium">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> trong{' '}
                  <span className="font-medium">{pagination.total}</span> ket qua
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg font-medium">
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.totalPages}
                    className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
