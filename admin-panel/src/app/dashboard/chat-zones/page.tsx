'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { getApiBaseUrl } from '@/lib/utils';
import { MessageCircle, Trash2, Eye, Search, RefreshCw, AlertTriangle, Plus, Edit, Hash, Users, Settings, X } from 'lucide-react';

// Helper to get token from zustand persisted storage
const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const storage = localStorage.getItem('admin-auth-storage');
    if (storage) {
      const parsed = JSON.parse(storage);
      return parsed.state?.token || null;
    }
  } catch (e) {
    console.error('Failed to parse auth storage:', e);
  }
  return null;
};

interface ChatZone {
  zoneId: number;
  name: string;
  slug: string;
  description: string | null;
  iconEmoji: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  _count?: {
    messages: number;
  };
}

interface ChatMessage {
  messageId: number;
  zoneId: number;
  userId: number;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  isDeleted: boolean;
  user: {
    userId: number;
    fullName: string;
    email: string;
    avatar: string | null;
  };
}

export default function ChatZonesAdminPage() {
  const apiUrl = getApiBaseUrl();
  const [zones, setZones] = useState<ChatZone[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedZone, setSelectedZone] = useState<ChatZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'zone' | 'message'; id: number } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingZone, setEditingZone] = useState<ChatZone | null>(null);

  const [zoneForm, setZoneForm] = useState({
    name: '',
    slug: '',
    description: '',
    iconEmoji: '💬',
    isActive: true,
    sortOrder: 0,
  });

  useEffect(() => {
    fetchZones();
  }, []);

  useEffect(() => {
    if (selectedZone) {
      fetchMessages(selectedZone.zoneId);
    }
  }, [selectedZone]);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/chat-zones`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setZones(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch zones:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (zoneId: number) => {
    try {
      setLoadingMessages(true);
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/chat-zones/${zoneId}/messages`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setMessages(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSaveZone = async () => {
    try {
      setActionLoading(true);
      const token = getToken();
      const url = editingZone
        ? `${apiUrl}/admin/chat-zones/${editingZone.zoneId}`
        : `${apiUrl}/admin/chat-zones`;
      const response = await fetch(url, {
        method: editingZone ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(zoneForm),
      });
      
      if (response.ok) {
        fetchZones();
        setShowZoneModal(false);
        resetZoneForm();
      }
    } catch (error) {
      console.error('Failed to save zone:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    
    try {
      setActionLoading(true);
      const token = getToken();
      const url = deleteTarget.type === 'zone'
        ? `${apiUrl}/admin/chat-zones/${deleteTarget.id}`
        : `${apiUrl}/admin/chat-zones/messages/${deleteTarget.id}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        if (deleteTarget.type === 'zone') {
          setZones(zones.filter(z => z.zoneId !== deleteTarget.id));
          if (selectedZone?.zoneId === deleteTarget.id) {
            setSelectedZone(null);
          }
        } else {
          setMessages(messages.filter(m => m.messageId !== deleteTarget.id));
        }
        setShowDeleteModal(false);
        setDeleteTarget(null);
      }
    } catch (error) {
      console.error('Failed to delete:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleZoneActive = async (zone: ChatZone) => {
    try {
      const token = getToken();
      const response = await fetch(`${apiUrl}/admin/chat-zones/${zone.zoneId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...zone, isActive: !zone.isActive }),
      });
      
      if (response.ok) {
        setZones(zones.map(z => 
          z.zoneId === zone.zoneId ? { ...z, isActive: !z.isActive } : z
        ));
      }
    } catch (error) {
      console.error('Failed to toggle zone:', error);
    }
  };

  const openEditZone = (zone: ChatZone) => {
    setEditingZone(zone);
    setZoneForm({
      name: zone.name,
      slug: zone.slug,
      description: zone.description || '',
      iconEmoji: zone.iconEmoji || '💬',
      isActive: zone.isActive,
      sortOrder: zone.sortOrder,
    });
    setShowZoneModal(true);
  };

  const resetZoneForm = () => {
    setEditingZone(null);
    setZoneForm({
      name: '',
      slug: '',
      description: '',
      iconEmoji: '💬',
      isActive: true,
      sortOrder: 0,
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN');
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MessageCircle className="h-7 w-7 text-purple-600" />
              Quản lý Chat Zones
            </h1>
            <p className="text-gray-500 mt-1">Quản lý các phòng chat và tin nhắn</p>
          </div>
          <button
            onClick={() => {
              resetZoneForm();
              setShowZoneModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <Plus className="h-4 w-4" />
            Tạo phòng chat
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Hash className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng phòng chat</p>
                <p className="text-xl font-bold">{zones.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <MessageCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Hoạt động</p>
                <p className="text-xl font-bold">{zones.filter(z => z.isActive).length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng tin nhắn</p>
                <p className="text-xl font-bold">{zones.reduce((sum, z) => sum + (z._count?.messages || 0), 0)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Zones List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b">
                <h3 className="font-semibold">Danh sách phòng chat</h3>
              </div>
              {loading ? (
                <div className="p-8 text-center">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                </div>
              ) : zones.length === 0 ? (
                <div className="p-8 text-center">
                  <Hash className="h-10 w-10 mx-auto text-gray-300" />
                  <p className="mt-2 text-gray-500">Chưa có phòng chat</p>
                </div>
              ) : (
                <div className="divide-y max-h-[500px] overflow-y-auto">
                  {zones.map((zone) => (
                    <div
                      key={zone.zoneId}
                      className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedZone?.zoneId === zone.zoneId ? 'bg-purple-50 border-l-4 border-purple-500' : ''
                      } ${!zone.isActive ? 'opacity-50' : ''}`}
                      onClick={() => setSelectedZone(zone)}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{zone.iconEmoji || '💬'}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{zone.name}</p>
                          <p className="text-xs text-gray-500">#{zone.slug} • {zone._count?.messages || 0} tin nhắn</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditZone(zone);
                            }}
                            className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleZoneActive(zone);
                            }}
                            className={`p-1.5 rounded ${zone.isActive ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Messages Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b flex items-center justify-between">
                <div>
                  {selectedZone ? (
                    <h3 className="font-semibold flex items-center gap-2">
                      <span>{selectedZone.iconEmoji || '💬'}</span>
                      {selectedZone.name}
                    </h3>
                  ) : (
                    <h3 className="font-semibold text-gray-500">Chọn phòng chat để xem tin nhắn</h3>
                  )}
                </div>
                {selectedZone && (
                  <button
                    onClick={() => fetchMessages(selectedZone.zoneId)}
                    disabled={loadingMessages}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingMessages ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>
              
              <div className="max-h-[500px] overflow-y-auto">
                {!selectedZone ? (
                  <div className="p-12 text-center">
                    <MessageCircle className="h-16 w-16 mx-auto text-gray-200" />
                    <p className="mt-4 text-gray-500">Chọn một phòng chat để xem và quản lý tin nhắn</p>
                  </div>
                ) : loadingMessages ? (
                  <div className="p-8 text-center">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="p-8 text-center">
                    <MessageCircle className="h-10 w-10 mx-auto text-gray-300" />
                    <p className="mt-2 text-gray-500">Chưa có tin nhắn</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {messages.map((message) => (
                      <div key={message.messageId} className={`p-3 hover:bg-gray-50 ${message.isDeleted ? 'opacity-50 bg-gray-100' : ''}`}>
                        <div className="flex items-start gap-3">
                          {message.user?.avatar ? (
                            <img src={message.user.avatar} alt="" className="w-8 h-8 rounded-full" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-purple-600">
                                {message.user?.fullName?.charAt(0) || '?'}
                              </span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">{message.user?.fullName || 'Unknown'}</span>
                              <span className="text-xs text-gray-400">{formatDate(message.createdAt)}</span>
                              {message.isDeleted && (
                                <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Đã xóa</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 mt-0.5">{message.content}</p>
                            {message.imageUrl && (
                              <a href={message.imageUrl} target="_blank" rel="noopener noreferrer" className="block mt-2">
                                <img
                                  src={message.imageUrl}
                                  alt="Hình ảnh"
                                  className="max-w-[300px] max-h-[200px] rounded-lg border object-cover hover:opacity-90 transition"
                                  loading="lazy"
                                />
                              </a>
                            )}
                          </div>
                          {!message.isDeleted && (
                            <button
                              onClick={() => {
                                setDeleteTarget({ type: 'message', id: message.messageId });
                                setShowDeleteModal(true);
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Zone Modal */}
      {showZoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {editingZone ? 'Chỉnh sửa phòng chat' : 'Tạo phòng chat mới'}
              </h3>
              <button onClick={() => setShowZoneModal(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên phòng</label>
                <input
                  type="text"
                  value={zoneForm.name}
                  onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="VD: Hỏi đáp chung"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                <input
                  type="text"
                  value={zoneForm.slug}
                  onChange={(e) => setZoneForm({ ...zoneForm, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="VD: hoi-dap-chung"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  value={zoneForm.description}
                  onChange={(e) => setZoneForm({ ...zoneForm, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  rows={2}
                  placeholder="Mô tả ngắn về phòng chat"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Icon Emoji</label>
                  <input
                    type="text"
                    value={zoneForm.iconEmoji}
                    onChange={(e) => setZoneForm({ ...zoneForm, iconEmoji: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 text-center text-2xl"
                    maxLength={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thứ tự</label>
                  <input
                    type="number"
                    value={zoneForm.sortOrder}
                    onChange={(e) => setZoneForm({ ...zoneForm, sortOrder: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={zoneForm.isActive}
                  onChange={(e) => setZoneForm({ ...zoneForm, isActive: e.target.checked })}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="isActive" className="text-sm text-gray-700">Kích hoạt</label>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowZoneModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveZone}
                disabled={actionLoading || !zoneForm.name || !zoneForm.slug}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {actionLoading ? 'Đang lưu...' : (editingZone ? 'Cập nhật' : 'Tạo')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold">
                Xóa {deleteTarget.type === 'zone' ? 'phòng chat' : 'tin nhắn'}?
              </h3>
            </div>
            <p className="text-gray-600 mb-4">
              Bạn có chắc muốn xóa? Hành động này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteTarget(null);
                }}
                disabled={actionLoading}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? 'Đang xóa...' : 'Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
