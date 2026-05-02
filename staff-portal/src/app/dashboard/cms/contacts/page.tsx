'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { cmsApi } from '@/lib/api';
import { MessageSquare, Eye, Clock, CheckCircle, XCircle } from 'lucide-react';

interface Contact {
  contactId: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function ContactsPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('cms_contacts', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchContacts();
  }, [isAuthenticated]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await cmsApi.getContacts({ limit: 50 });
      setContacts(response?.data || []);
    } catch (error) {
      console.error('Failed to fetch contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    if (!hasPermission('cms_contacts', 'update')) {
      alert('Bạn không có quyền cập nhật');
      return;
    }
    try {
      await cmsApi.updateContactStatus(id, status);
      fetchContacts();
      setSelectedContact(null);
    } catch (error) {
      alert('Không thể cập nhật trạng thái');
    }
  };

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Liên hệ</h1>
          <p className="text-gray-500 mt-1">Xem và xử lý các tin nhắn liên hệ</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact List */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow">
            <div className="p-4 border-b">
              <h2 className="font-semibold">Danh sách liên hệ</h2>
            </div>
            <div className="divide-y max-h-[600px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">Đang tải...</div>
              ) : contacts.length === 0 ? (
                <div className="p-8 text-center text-gray-500">Chưa có liên hệ nào</div>
              ) : (
                contacts.map((contact) => (
                  <div
                    key={contact.contactId}
                    onClick={() => setSelectedContact(contact)}
                    className={`p-4 cursor-pointer hover:bg-gray-50 ${
                      selectedContact?.contactId === contact.contactId ? 'bg-green-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{contact.name}</h3>
                        <p className="text-sm text-gray-500">{contact.email}</p>
                        <p className="text-sm text-gray-600 mt-1 truncate max-w-md">{contact.subject}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        contact.status === 'new' ? 'bg-blue-100 text-blue-800' :
                        contact.status === 'replied' ? 'bg-green-100 text-green-800' :
                        contact.status === 'closed' ? 'bg-gray-100 text-gray-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {contact.status === 'new' ? 'Mới' :
                         contact.status === 'replied' ? 'Đã trả lời' :
                         contact.status === 'closed' ? 'Đã đóng' : contact.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(contact.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Contact Detail */}
          <div className="bg-white rounded-xl shadow">
            <div className="p-4 border-b">
              <h2 className="font-semibold">Chi tiết</h2>
            </div>
            {selectedContact ? (
              <div className="p-4 space-y-4">
                <div>
                  <label className="text-sm text-gray-500">Họ tên</label>
                  <p className="font-medium">{selectedContact.name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Email</label>
                  <p className="font-medium">{selectedContact.email}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Điện thoại</label>
                  <p className="font-medium">{selectedContact.phone || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Chủ đề</label>
                  <p className="font-medium">{selectedContact.subject}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Nội dung</label>
                  <p className="whitespace-pre-wrap text-sm bg-gray-50 p-3 rounded-lg mt-1">
                    {selectedContact.message}
                  </p>
                </div>

                {hasPermission('cms_contacts', 'update') && (
                  <div className="pt-4 border-t flex gap-2">
                    <button
                      onClick={() => handleUpdateStatus(selectedContact.contactId, 'replied')}
                      className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Đã trả lời
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(selectedContact.contactId, 'closed')}
                      className="flex-1 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center gap-2"
                    >
                      <XCircle className="h-4 w-4" />
                      Đóng
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                <p>Chọn một liên hệ để xem chi tiết</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </StaffLayout>
  );
}
