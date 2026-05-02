'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StaffLayout from '@/components/layout/StaffLayout';
import { socialApi } from '@/lib/api';
import { Hash, Plus, Edit, Trash2, MessageCircle, X } from 'lucide-react';

interface ChatZone {
  zoneId: number;
  name: string;
  description: string;
  iconEmoji: string;
  isActive: boolean;
  memberCount: number;
  _count?: { messages: number };
  createdAt: string;
}

interface Message {
  messageId: number;
  content: string;
  imageUrl: string | null;
  userId: number;
  user?: { fullName: string; email?: string };
  createdAt: string;
  isDeleted?: boolean;
}

export default function ChatZonesPage() {
  const router = useRouter();
  const { isAuthenticated, hasPermission } = useAuthStore();
  const [zones, setZones] = useState<ChatZone[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<ChatZone | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newZone, setNewZone] = useState({ name: '', description: '', iconEmoji: '💬' });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (!hasPermission('chat_zones', 'read')) {
      router.push('/dashboard');
      return;
    }
    fetchZones();
  }, [isAuthenticated]);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const response = await socialApi.getChatZones();
      if (response.success) {
        setZones(response.data.zones || response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch zones:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (zoneId: number) => {
    try {
      const response = await socialApi.getMessages(zoneId, { limit: 50 });
      if (response.success) {
        setMessages(response.data.messages || response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSelectZone = (zone: ChatZone) => {
    setSelectedZone(zone);
    fetchMessages(zone.zoneId);
  };

  const handleCreateZone = async () => {
    if (!hasPermission('chat_zones', 'create')) {
      alert('Bạn không có quyền tạo');
      return;
    }
    if (!newZone.name) {
      alert('Vui lòng nhập tên phòng');
      return;
    }
    try {
      await socialApi.createChatZone(newZone);
      setShowCreateModal(false);
      setNewZone({ name: '', description: '', iconEmoji: '💬' });
      fetchZones();
    } catch (error) {
      alert('Không thể tạo phòng chat');
    }
  };

  const handleDeleteZone = async (id: number) => {
    if (!hasPermission('chat_zones', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa phòng chat này?')) return;
    try {
      await socialApi.deleteChatZone(id);
      if (selectedZone?.zoneId === id) {
        setSelectedZone(null);
        setMessages([]);
      }
      fetchZones();
    } catch (error) {
      alert('Không thể xóa phòng chat');
    }
  };

  const handleDeleteMessage = async (messageId: number) => {
    if (!hasPermission('chat_zones', 'delete')) {
      alert('Bạn không có quyền xóa');
      return;
    }
    if (!confirm('Bạn có chắc muốn xóa tin nhắn này?')) return;
    try {
      await socialApi.deleteMessage(messageId);
      if (selectedZone) {
        fetchMessages(selectedZone.zoneId);
      }
    } catch (error) {
      alert('Không thể xóa tin nhắn');
    }
  };

  if (!isAuthenticated) return null;

  return (
    <StaffLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý Chat Zones</h1>
            <p className="text-gray-500 mt-1">Quản lý các phòng chat cộng đồng</p>
          </div>
          {hasPermission('chat_zones', 'create') && (
            <button 
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Tạo phòng
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Zone List */}
          <div className="bg-white rounded-xl shadow">
            <div className="p-4 border-b">
              <h2 className="font-semibold">Danh sách phòng</h2>
            </div>
            <div className="divide-y max-h-[500px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">Đang tải...</div>
              ) : zones.length === 0 ? (
                <div className="p-8 text-center text-gray-500">Chưa có phòng nào</div>
              ) : (
                zones.map((zone) => (
                  <div
                    key={zone.zoneId}
                    onClick={() => handleSelectZone(zone)}
                    className={`p-4 cursor-pointer hover:bg-gray-50 ${
                      selectedZone?.zoneId === zone.zoneId ? 'bg-green-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{zone.iconEmoji || '💬'}</span>
                        <div>
                          <h3 className="font-medium">{zone.name}</h3>
                          <p className="text-xs text-gray-500">{zone._count?.messages || 0} tin nhắn</p>
                        </div>
                      </div>
                      {hasPermission('chat_zones', 'delete') && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteZone(zone.zoneId);
                          }}
                          className="p-2 hover:bg-gray-200 rounded"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow">
            <div className="p-4 border-b">
              <h2 className="font-semibold">
                {selectedZone ? `${selectedZone.iconEmoji} ${selectedZone.name}` : 'Tin nhắn'}
              </h2>
            </div>
            {selectedZone ? (
              <div className="divide-y max-h-[500px] overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">Chưa có tin nhắn</div>
                ) : (
                  messages.filter(m => !m.isDeleted).map((msg) => (
                    <div key={msg.messageId} className="p-4 hover:bg-gray-50 group">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium">
                              {msg.user?.fullName?.charAt(0) || 'U'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-sm">{msg.user?.fullName || 'Ẩn danh'}</p>
                            {msg.content && <p className="text-gray-700 mt-1">{msg.content}</p>}
                            {msg.imageUrl && (
                              <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer" className="block mt-2">
                                <img
                                  src={msg.imageUrl}
                                  alt="Hình ảnh"
                                  className="max-w-[300px] max-h-[200px] rounded-lg border object-cover hover:opacity-90 transition"
                                  loading="lazy"
                                />
                              </a>
                            )}
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(msg.createdAt).toLocaleString('vi-VN')}
                            </p>
                          </div>
                        </div>
                        {hasPermission('chat_zones', 'delete') && (
                          <button
                            onClick={() => handleDeleteMessage(msg.messageId)}
                            className="p-2 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100 transition"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                <Hash className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                <p>Chọn một phòng để xem tin nhắn</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Tạo phòng chat mới</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tên phòng</label>
                <input
                  type="text"
                  value={newZone.name}
                  onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="VD: Săn Deal"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mô tả</label>
                <textarea
                  value={newZone.description}
                  onChange={(e) => setNewZone({ ...newZone, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={3}
                  placeholder="Mô tả về phòng chat..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Icon Emoji</label>
                <input
                  type="text"
                  value={newZone.iconEmoji}
                  onChange={(e) => setNewZone({ ...newZone, iconEmoji: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="💬"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateZone}
                className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Tạo phòng
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
