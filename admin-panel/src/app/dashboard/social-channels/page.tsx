'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { socialChannelsService, SocialChannelItem } from '@/lib/api';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Star,
  GripVertical,
  ExternalLink,
  X,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const platformOptions = [
  { value: 'telegram', label: 'Telegram', color: 'bg-blue-100 text-blue-700' },
  { value: 'zalo', label: 'Zalo', color: 'bg-sky-100 text-sky-700' },
  { value: 'facebook', label: 'Facebook', color: 'bg-indigo-100 text-indigo-700' },
  { value: 'other', label: 'Khác', color: 'bg-gray-100 text-gray-700' },
];

const defaultForm = {
  name: '',
  description: '',
  url: '',
  platform: 'telegram',
  icon: '📢',
  members: '',
  badge: '',
  isFeatured: false,
  isActive: true,
  sortOrder: 0,
};

export default function SocialChannelsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [channels, setChannels] = useState<SocialChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SocialChannelItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [form, setForm] = useState(defaultForm);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchChannels = useCallback(async () => {
    try {
      setLoading(true);
      const res = await socialChannelsService.getAll();
      setChannels(res.data || []);
    } catch {
      showToast('error', 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchChannels();
  }, [isAuthenticated, fetchChannels]);

  const openCreate = () => {
    setEditingItem(null);
    setForm({ ...defaultForm, sortOrder: channels.length + 1 });
    setShowModal(true);
  };

  const openEdit = (item: SocialChannelItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      url: item.url,
      platform: item.platform,
      icon: item.icon,
      members: item.members || '',
      badge: item.badge || '',
      isFeatured: item.isFeatured,
      isActive: item.isActive,
      sortOrder: item.sortOrder,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.url) {
      showToast('error', 'Tên và URL là bắt buộc');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        members: form.members || null,
        badge: form.badge || null,
        description: form.description || null,
      };
      if (editingItem) {
        await socialChannelsService.update(editingItem.id, payload);
        showToast('success', 'Đã cập nhật');
      } else {
        await socialChannelsService.create(payload);
        showToast('success', 'Đã tạo kênh mới');
      }
      setShowModal(false);
      fetchChannels();
    } catch {
      showToast('error', 'Lỗi khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await socialChannelsService.delete(id);
      showToast('success', 'Đã xoá');
      setDeleteConfirm(null);
      fetchChannels();
    } catch {
      showToast('error', 'Lỗi khi xoá');
    }
  };

  const toggleActive = async (item: SocialChannelItem) => {
    try {
      await socialChannelsService.update(item.id, { isActive: !item.isActive });
      fetchChannels();
    } catch {
      showToast('error', 'Lỗi cập nhật');
    }
  };

  const toggleFeatured = async (item: SocialChannelItem) => {
    try {
      await socialChannelsService.update(item.id, { isFeatured: !item.isFeatured });
      fetchChannels();
    } catch {
      showToast('error', 'Lỗi cập nhật');
    }
  };

  const getPlatformStyle = (platform: string) =>
    platformOptions.find((p) => p.value === platform) || platformOptions[3];

  return (
    <AdminLayout>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>
          {toast.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {toast.message}
        </div>
      )}

      <div className="p-6 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kênh thông tin</h1>
            <p className="text-sm text-gray-500 mt-1">Quản lý các kênh mạng xã hội, nhóm cộng đồng hiển thị tại /social</p>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            <Plus className="h-4 w-4" /> Thêm kênh
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Đang tải...</div>
        ) : channels.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg mb-2">Chưa có kênh nào</p>
            <button onClick={openCreate} className="text-orange-500 hover:underline text-sm">+ Thêm kênh đầu tiên</button>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-4 py-3 w-10">#</th>
                  <th className="px-4 py-3">Kênh</th>
                  <th className="px-4 py-3 w-28">Nền tảng</th>
                  <th className="px-4 py-3 w-24">Thành viên</th>
                  <th className="px-4 py-3 w-20 text-center">Nổi bật</th>
                  <th className="px-4 py-3 w-20 text-center">Hiển thị</th>
                  <th className="px-4 py-3 w-32 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {channels.map((ch) => {
                  const plat = getPlatformStyle(ch.platform);
                  return (
                    <tr key={ch.id} className={`hover:bg-gray-50 transition-colors ${!ch.isActive ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3 text-xs text-gray-400">{ch.sortOrder}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{ch.icon}</span>
                          <div>
                            <div className="font-medium text-gray-900 text-sm flex items-center gap-2">
                              {ch.name}
                              {ch.badge && (
                                <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-semibold">{ch.badge}</span>
                              )}
                            </div>
                            <a href={ch.url} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-400 hover:text-blue-500 flex items-center gap-1 mt-0.5">
                              {ch.url.replace('https://', '').substring(0, 40)}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${plat.color}`}>
                          {plat.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{ch.members || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleFeatured(ch)} title="Toggle nổi bật">
                          <Star className={`h-4 w-4 ${ch.isFeatured ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => toggleActive(ch)} title="Toggle hiển thị">
                          {ch.isActive ? <Eye className="h-4 w-4 text-emerald-500" /> : <EyeOff className="h-4 w-4 text-gray-300" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(ch)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition-colors" title="Sửa">
                            <Edit className="h-4 w-4" />
                          </button>
                          {deleteConfirm === ch.id ? (
                            <div className="flex items-center gap-1">
                              <button onClick={() => handleDelete(ch.id)} className="text-xs bg-red-500 text-white px-2 py-1 rounded">Xoá</button>
                              <button onClick={() => setDeleteConfirm(null)} className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">Huỷ</button>
                            </div>
                          ) : (
                            <button onClick={() => setDeleteConfirm(ch.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition-colors" title="Xoá">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-bold">{editingItem ? 'Sửa kênh' : 'Thêm kênh mới'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X className="h-5 w-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên kênh *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  placeholder="VD: Vun Vén — Kênh thông báo"
                />
              </div>

              {/* URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL *</label>
                <input
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  placeholder="https://t.me/vunven_vn"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none"
                  placeholder="Mô tả ngắn gọn về kênh..."
                />
              </div>

              {/* Platform + Icon */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nền tảng</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  >
                    {platformOptions.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji)</label>
                  <input
                    value={form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    placeholder="📢"
                  />
                </div>
              </div>

              {/* Members + Badge */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Số thành viên</label>
                  <input
                    value={form.members}
                    onChange={(e) => setForm({ ...form, members: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    placeholder="2K+"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Badge</label>
                  <input
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                    placeholder="Chính thức"
                  />
                </div>
              </div>

              {/* Sort + Toggles */}
              <div className="flex items-center gap-6">
                <div className="w-24">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thứ tự</label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer mt-5">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <span className="text-sm text-gray-700">Nổi bật</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer mt-5">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <span className="text-sm text-gray-700">Hiển thị</span>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 p-5 border-t bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                Huỷ
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : editingItem ? 'Cập nhật' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
