'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { cmsAdminService, CmsContact } from '@/lib/api';
import {
  Search,
  Mail,
  Phone,
  Clock,
  Filter,
  X,
  MessageSquare,
  Eye,
  Reply,
  CheckCircle,
  AlertCircle,
  User,
  Calendar,
} from 'lucide-react';

type ContactStatus = 'new' | 'read' | 'replied' | 'resolved' | 'spam';
type ContactCategory = 'general' | 'support' | 'partnership' | 'press' | 'feedback' | 'complaint';

const statusLabels: Record<ContactStatus, { label: string; color: string; bg: string }> = {
  new: { label: 'Mới', color: 'text-orange-600', bg: 'bg-orange-100' },
  read: { label: 'Đã đọc', color: 'text-blue-600', bg: 'bg-blue-100' },
  replied: { label: 'Đã trả lời', color: 'text-green-600', bg: 'bg-green-100' },
  resolved: { label: 'Đã giải quyết', color: 'text-emerald-600', bg: 'bg-emerald-100' },
  spam: { label: 'Spam', color: 'text-gray-600', bg: 'bg-gray-100' },
};

const categoryLabels: Record<ContactCategory, { label: string; color: string }> = {
  general: { label: 'Chung', color: 'text-gray-600' },
  support: { label: 'Hỗ trợ', color: 'text-blue-600' },
  partnership: { label: 'Hợp tác', color: 'text-purple-600' },
  press: { label: 'Báo chí', color: 'text-green-600' },
  feedback: { label: 'Phản hồi', color: 'text-cyan-600' },
  complaint: { label: 'Khiếu nại', color: 'text-red-600' },
};

export default function CmsContactsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [contacts, setContacts] = useState<CmsContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState<CmsContact | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [replyText, setReplyText] = useState('');

  const fetchContacts = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const response = await cmsAdminService.getContacts(params);
      const data = response.data || response;
      if (Array.isArray(data)) {
        setContacts(data);
      } else if (response.success && response.data) {
        setContacts(response.data);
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
      fetchContacts();
    }
  }, [isAuthenticated, fetchContacts]);

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      await cmsAdminService.updateContactStatus(id, status);
      fetchContacts();
      if (selectedContact?.contactId === id) {
        setSelectedContact((prev) => prev ? { ...prev, status: status as ContactStatus } : null);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleReply = async () => {
    if (!selectedContact || !replyText.trim()) return;
    try {
      await cmsAdminService.replyContact(selectedContact.contactId, replyText);
      setShowReplyModal(false);
      setReplyText('');
      fetchContacts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể gửi phản hồi');
    }
  };

  const filteredContacts = contacts.filter(
    (contact) =>
      contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contact.subject || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý liên hệ</h1>
          <p className="text-gray-600">Xem và phản hồi tin nhắn từ khách hàng</p>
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
                  placeholder="Tìm kiếm theo tên, email, chủ đề..."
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
                <option value="pending">Chờ xử lý</option>
                <option value="in_progress">Đang xử lý</option>
                <option value="resolved">Đã giải quyết</option>
                <option value="closed">Đã đóng</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contacts List */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto" />
              <p className="mt-4 text-gray-600">Đang tải...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">Chưa có tin nhắn liên hệ nào</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.contactId}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    contact.status === 'new' ? 'bg-orange-50/50' : ''
                  }`}
                  onClick={() => {
                    setSelectedContact(contact);
                    setShowDetailModal(true);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900">{contact.name}</h3>
                          <p className="text-sm text-gray-500">{contact.email}</p>
                        </div>
                      </div>
                      <h4 className="font-medium text-gray-800 mb-1">{contact.subject}</h4>
                      <p className="text-gray-600 text-sm line-clamp-2">{contact.message}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className={`font-medium ${categoryLabels[contact.category].color}`}>
                          {categoryLabels[contact.category].label}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(contact.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                        {contact.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {contact.phone}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${statusLabels[contact.status].bg} ${statusLabels[contact.status].color}`}
                      >
                        {statusLabels[contact.status].label}
                      </span>
                      {contact.repliedAt && (
                        <span className="flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle className="h-3 w-3" />
                          Đã phản hồi
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Chi tiết liên hệ</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Contact Info */}
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                  <User className="h-8 w-8 text-gray-500" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{selectedContact.name}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mt-1">
                    <span className="flex items-center gap-1">
                      <Mail className="h-4 w-4" />
                      {selectedContact.email}
                    </span>
                    {selectedContact.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        {selectedContact.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${categoryLabels[selectedContact.category].color} bg-gray-100`}
                    >
                      {categoryLabels[selectedContact.category].label}
                    </span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${statusLabels[selectedContact.status].bg} ${statusLabels[selectedContact.status].color}`}
                    >
                      {statusLabels[selectedContact.status].label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Message */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">{selectedContact.subject}</h4>
                <p className="text-gray-600 whitespace-pre-wrap">{selectedContact.message}</p>
                <div className="flex items-center gap-1 text-xs text-gray-500 mt-3">
                  <Clock className="h-3 w-3" />
                  {new Date(selectedContact.createdAt).toLocaleString('vi-VN')}
                </div>
              </div>

              {/* Admin Note */}
              {selectedContact.reply && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                    <Reply className="h-4 w-4" />
                    Phản hồi của Admin
                  </h4>
                  <p className="text-blue-800">{selectedContact.reply}</p>
                  {selectedContact.repliedAt && (
                    <div className="flex items-center gap-1 text-xs text-blue-600 mt-2">
                      <Clock className="h-3 w-3" />
                      {new Date(selectedContact.repliedAt).toLocaleString('vi-VN')}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setShowReplyModal(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Reply className="h-4 w-4" />
                  Phản hồi
                </button>
                <select
                  value={selectedContact.status}
                  onChange={(e) => handleUpdateStatus(selectedContact.contactId, e.target.value)}
                  className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="new">Mới</option>
                  <option value="read">Đã đọc</option>
                  <option value="replied">Đã trả lời</option>
                  <option value="resolved">Đã giải quyết</option>
                  <option value="spam">Spam</option>
                </select>
                <a
                  href={`mailto:${selectedContact.email}?subject=Re: ${selectedContact.subject}`}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  Gửi email
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {showReplyModal && selectedContact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg">
            <div className="border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Phản hồi liên hệ</h2>
              <button
                onClick={() => {
                  setShowReplyModal(false);
                  setReplyText('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-gray-600">
                  Gửi đến: <strong>{selectedContact.name}</strong> ({selectedContact.email})
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Chủ đề: <strong>{selectedContact.subject}</strong>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nội dung phản hồi
                </label>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={5}
                  placeholder="Nhập nội dung phản hồi..."
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowReplyModal(false);
                    setReplyText('');
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleReply}
                  disabled={!replyText.trim()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Gửi phản hồi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
