'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { cmsAdminService, CmsPartnership } from '@/lib/api';
import {
  Search,
  Mail,
  Phone,
  Globe,
  Building2,
  Clock,
  Filter,
  X,
  Users2,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Calendar,
  ExternalLink,
} from 'lucide-react';

type PartnershipStatus = 'pending' | 'reviewing' | 'approved' | 'rejected';
type PartnershipType = 'merchant' | 'affiliate' | 'advertiser' | 'technology' | 'other';

const statusLabels: Record<PartnershipStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'Chờ duyệt', color: 'text-orange-600', bg: 'bg-orange-100' },
  reviewing: { label: 'Đang xem xét', color: 'text-blue-600', bg: 'bg-blue-100' },
  approved: { label: 'Đã duyệt', color: 'text-green-600', bg: 'bg-green-100' },
  rejected: { label: 'Từ chối', color: 'text-red-600', bg: 'bg-red-100' },
};

const typeLabels: Record<PartnershipType, { label: string; color: string; icon: string }> = {
  merchant: { label: 'Nhà bán hàng', color: 'text-blue-600', icon: '🏪' },
  affiliate: { label: 'Affiliate', color: 'text-purple-600', icon: '🔗' },
  advertiser: { label: 'Nhà quảng cáo', color: 'text-green-600', icon: '📢' },
  technology: { label: 'Công nghệ', color: 'text-orange-600', icon: '💻' },
  other: { label: 'Khác', color: 'text-gray-600', icon: '📋' },
};

export default function CmsPartnershipsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [partnerships, setPartnerships] = useState<CmsPartnership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPartnership, setSelectedPartnership] = useState<CmsPartnership | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [actionNote, setActionNote] = useState('');
  const [showActionModal, setShowActionModal] = useState<'approve' | 'reject' | null>(null);

  const fetchPartnerships = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const response = await cmsAdminService.getPartnerships(params);
      const data = response.data || response;
      if (Array.isArray(data)) {
        setPartnerships(data);
      } else if (response.success && response.data) {
        setPartnerships(response.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPartnerships();
    }
  }, [isAuthenticated, fetchPartnerships]);

  const handleUpdateStatus = async (status: 'approved' | 'rejected' | 'reviewing') => {
    if (!selectedPartnership) return;
    try {
      await cmsAdminService.updatePartnershipStatus(selectedPartnership.partnershipId, status, actionNote || undefined);
      setShowActionModal(null);
      setShowDetailModal(false);
      setActionNote('');
      fetchPartnerships();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái');
    }
  };

  const filteredPartnerships = partnerships.filter(
    (partnership) =>
      partnership.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      partnership.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      partnership.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý đối tác</h1>
          <p className="text-gray-600">Xem và duyệt đơn đăng ký đối tác</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-600">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto">
              <X className="h-5 w-5 text-red-500" />
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm theo tên công ty, người liên hệ, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="pending">Chờ duyệt</option>
                <option value="reviewing">Đang xem xét</option>
                <option value="approved">Đã duyệt</option>
                <option value="rejected">Từ chối</option>
              </select>
            </div>
          </div>
        </div>

        {/* Partnerships Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto" />
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          ) : filteredPartnerships.length === 0 ? (
            <div className="p-8 text-center">
              <Users2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">Chưa có đơn đăng ký đối tác nào</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Công ty
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Người liên hệ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Loại hình
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày đăng ký
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPartnerships.map((partnership) => (
                  <tr
                    key={partnership.partnershipId}
                    className={`hover:bg-gray-50 ${partnership.status === 'pending' ? 'bg-orange-50/50' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl">
                          {typeLabels[partnership.partnershipType].icon}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{partnership.companyName}</p>
                          {partnership.website && (
                            <a
                              href={partnership.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                            >
                              <Globe className="h-3 w-3" />
                              Website
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-gray-900">{partnership.contactName}</p>
                        <p className="text-sm text-gray-500">{partnership.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-medium ${typeLabels[partnership.partnershipType].color}`}>
                        {typeLabels[partnership.partnershipType].label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${statusLabels[partnership.status].bg} ${statusLabels[partnership.status].color}`}
                      >
                        {statusLabels[partnership.status].label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-gray-500 text-sm">
                        <Calendar className="h-4 w-4" />
                        {new Date(partnership.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedPartnership(partnership);
                          setShowDetailModal(true);
                        }}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Xem chi tiết"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedPartnership && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Chi tiết đơn đối tác</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Company Info */}
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-3xl">
                  {typeLabels[selectedPartnership.partnershipType].icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedPartnership.companyName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mt-1">
                    <span className={`font-medium ${typeLabels[selectedPartnership.partnershipType].color}`}>
                      {typeLabels[selectedPartnership.partnershipType].label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusLabels[selectedPartnership.status].bg} ${statusLabels[selectedPartnership.status].color}`}
                    >
                      {statusLabels[selectedPartnership.status].label}
                    </span>
                  </div>
                  {selectedPartnership.website && (
                    <a
                      href={selectedPartnership.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      <Globe className="h-4 w-4" />
                      {selectedPartnership.website}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Contact Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <User className="h-5 w-5 text-gray-400" />
                  Thông tin liên hệ
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Người liên hệ</p>
                    <p className="font-medium text-gray-900">{selectedPartnership.contactName}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Email</p>
                    <a
                      href={`mailto:${selectedPartnership.email}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {selectedPartnership.email}
                    </a>
                  </div>
                  {selectedPartnership.phone && (
                    <div>
                      <p className="text-gray-500">Điện thoại</p>
                      <a
                        href={`tel:${selectedPartnership.phone}`}
                        className="font-medium text-gray-900"
                      >
                        {selectedPartnership.phone}
                      </a>
                    </div>
                  )}
                  <div>
                    <p className="text-gray-500">Ngày đăng ký</p>
                    <p className="font-medium text-gray-900">
                      {new Date(selectedPartnership.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Mô tả hợp tác</h4>
                <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">
                  {selectedPartnership.message}
                </p>
              </div>

              {/* Admin Note */}
              {selectedPartnership.notes && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">Ghi chú Admin</h4>
                  <p className="text-blue-800">{selectedPartnership.notes}</p>
                </div>
              )}

              {/* Actions */}
              {selectedPartnership.status === 'pending' || selectedPartnership.status === 'reviewing' ? (
                <div className="flex flex-wrap gap-3 pt-4 border-t">
                  {selectedPartnership.status === 'pending' && (
                    <button
                      onClick={() => handleUpdateStatus('reviewing')}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                      Đang xem xét
                    </button>
                  )}
                  <button
                    onClick={() => setShowActionModal('approve')}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Duyệt
                  </button>
                  <button
                    onClick={() => setShowActionModal('reject')}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <XCircle className="h-4 w-4" />
                    Từ chối
                  </button>
                  <a
                    href={`mailto:${selectedPartnership.email}?subject=Đơn đăng ký đối tác - ${selectedPartnership.companyName}`}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                    Gửi email
                  </a>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  Đơn này đã được xử lý
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Modal (Approve/Reject) */}
      {showActionModal && selectedPartnership && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="border-b px-6 py-4">
              <h2 className="text-xl font-bold text-gray-900">
                {showActionModal === 'approve' ? 'Duyệt đơn đối tác' : 'Từ chối đơn đối tác'}
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-600">
                {showActionModal === 'approve'
                  ? `Bạn có chắc chắn muốn duyệt đơn đăng ký đối tác của ${selectedPartnership.companyName}?`
                  : `Bạn có chắc chắn muốn từ chối đơn đăng ký đối tác của ${selectedPartnership.companyName}?`}
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ghi chú (không bắt buộc)
                </label>
                <textarea
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  rows={3}
                  placeholder={
                    showActionModal === 'approve'
                      ? 'Ghi chú khi duyệt...'
                      : 'Lý do từ chối...'
                  }
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowActionModal(null);
                    setActionNote('');
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={() => handleUpdateStatus(showActionModal === 'approve' ? 'approved' : 'rejected')}
                  className={`px-4 py-2 text-white rounded-lg transition-colors ${
                    showActionModal === 'approve'
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {showActionModal === 'approve' ? 'Duyệt' : 'Từ chối'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
