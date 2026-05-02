'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { cmsApi } from '@/lib/api';
import { Users2, Eye, Mail, Phone, Globe, CheckCircle, XCircle, Clock } from 'lucide-react';

interface Partnership {
  partnershipId: number;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  website?: string;
  message: string;
  status: 'pending' | 'reviewing' | 'approved' | 'rejected';
  notes?: string;
  createdAt: string;
}

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Chờ xử lý', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'reviewing', label: 'Đang xem xét', color: 'bg-blue-100 text-blue-800' },
  { value: 'approved', label: 'Đã duyệt', color: 'bg-green-100 text-green-800' },
  { value: 'rejected', label: 'Từ chối', color: 'bg-red-100 text-red-800' },
];

export default function PartnershipsPage() {
  const router = useRouter();
  const { isAuthenticated, user, hasPermission } = useAuthStore();
  const [partnerships, setPartnerships] = useState<Partnership[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPartnership, setSelectedPartnership] = useState<Partnership | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [adminNotes, setAdminNotes] = useState('');
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPartnerships();
    }
  }, [isAuthenticated, statusFilter]);

  const fetchPartnerships = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const response = await cmsApi.getPartnerships(params);
      setPartnerships(response?.data || []);
    } catch (error) {
      console.error('Failed to fetch partnerships:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = (partnership: Partnership) => {
    setSelectedPartnership(partnership);
    setNewStatus(partnership.status);
    setAdminNotes(partnership.notes || '');
    setShowModal(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedPartnership) return;
    if (!hasPermission('cms_partnerships', 'update')) {
      alert('Bạn không có quyền cập nhật');
      return;
    }
    try {
      await cmsApi.updatePartnershipStatus(selectedPartnership.partnershipId, newStatus, adminNotes);
      setShowModal(false);
      fetchPartnerships();
    } catch (error) {
      alert('Không thể cập nhật trạng thái');
    }
  };

  const getStatusBadge = (status: string) => {
    const option = STATUS_OPTIONS.find(s => s.value === status);
    return option ? (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${option.color}`}>
        {option.label}
      </span>
    ) : null;
  };

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Yêu cầu Đối tác</h1>
          <p className="text-gray-600 mt-1">Quản lý các yêu cầu hợp tác từ đối tác</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Chờ xử lý</p>
                <p className="text-xl font-bold">
                  {partnerships.filter(p => p.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Phone className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đang xem xét</p>
                <p className="text-xl font-bold">
                  {partnerships.filter(p => p.status === 'reviewing').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đã duyệt</p>
                <p className="text-xl font-bold">
                  {partnerships.filter(p => p.status === 'approved').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Từ chối</p>
                <p className="text-xl font-bold">
                  {partnerships.filter(p => p.status === 'rejected').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex gap-4 items-center">
            <label className="font-medium">Lọc theo trạng thái:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="all">Tất cả</option>
              {STATUS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold">Danh sách yêu cầu</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Công ty</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Người liên hệ</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">SĐT</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Trạng thái</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Ngày gửi</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Đang tải...
                    </td>
                  </tr>
                ) : partnerships.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center">
                      <Users2 className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                      <p className="text-gray-500">Chưa có yêu cầu đối tác nào</p>
                    </td>
                  </tr>
                ) : (
                  partnerships.map((partnership) => (
                    <tr key={partnership.partnershipId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{partnership.companyName}</td>
                      <td className="px-4 py-3">{partnership.contactName}</td>
                      <td className="px-4 py-3">
                        <a href={`mailto:${partnership.email}`} className="text-blue-600 hover:underline flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {partnership.email}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <a href={`tel:${partnership.phone}`} className="text-blue-600 hover:underline flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {partnership.phone}
                        </a>
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(partnership.status)}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {new Date(partnership.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openDetail(partnership)}
                          className="p-2 hover:bg-gray-100 rounded text-blue-600"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {showModal && selectedPartnership && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold">Chi tiết yêu cầu đối tác</h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-500">Công ty</label>
                  <p className="font-medium">{selectedPartnership.companyName}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Người liên hệ</label>
                  <p className="font-medium">{selectedPartnership.contactName}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Email</label>
                  <a href={`mailto:${selectedPartnership.email}`} className="text-blue-600 hover:underline block">
                    {selectedPartnership.email}
                  </a>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Số điện thoại</label>
                  <a href={`tel:${selectedPartnership.phone}`} className="text-blue-600 hover:underline block">
                    {selectedPartnership.phone}
                  </a>
                </div>
                {selectedPartnership.website && (
                  <div className="col-span-2">
                    <label className="text-sm text-gray-500">Website</label>
                    <a href={selectedPartnership.website} target="_blank" rel="noopener noreferrer" 
                       className="text-blue-600 hover:underline flex items-center gap-1">
                      <Globe className="h-4 w-4" />
                      {selectedPartnership.website}
                    </a>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm text-gray-500">Nội dung</label>
                <p className="mt-1 p-3 bg-gray-50 rounded-lg whitespace-pre-wrap">
                  {selectedPartnership.message}
                </p>
              </div>

              <div>
                <label className="text-sm text-gray-500 block mb-1">Trạng thái</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-500 block mb-1">Ghi chú Admin</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Ghi chú nội bộ..."
                />
              </div>
            </div>

            <div className="p-6 border-t flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Đóng
              </button>
              <button
                onClick={handleUpdateStatus}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Cập nhật
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
