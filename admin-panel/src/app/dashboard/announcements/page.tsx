'use client';

import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { announcementsAdminService, Announcement } from '@/lib/api';

// Lazy load RichTextEditor
const RichTextEditor = lazy(() => import('@/components/editor/RichTextEditor'));
import {
  Plus,
  Edit,
  Trash2,
  Image as ImageIcon,
  Pin,
  Eye,
  EyeOff,
  Heart,
  MessageSquare,
  Bell,
  Info,
  Zap,
  Gift,
  AlertTriangle,
  Wrench,
  X,
  Search,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const typeConfig: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  info: { label: 'Thông tin', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200', icon: Info },
  update: { label: 'Cập nhật', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', icon: Zap },
  promo: { label: 'Khuyến mãi', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200', icon: Gift },
  warning: { label: 'Cảnh báo', color: 'text-red-600', bg: 'bg-red-50 border-red-200', icon: AlertTriangle },
  maintenance: { label: 'Bảo trì', color: 'text-gray-600', bg: 'bg-gray-50 border-gray-200', icon: Wrench },
};

const defaultFormData = {
  title: '',
  content: '',
  type: 'info' as 'info' | 'update' | 'promo' | 'warning' | 'maintenance',
  icon: '',
  imageUrl: '',
  isPinned: false,
  isActive: true,
};

export default function AnnouncementsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [formData, setFormData] = useState(defaultFormData);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      const response = await announcementsAdminService.getAll({ limit: 100 });
      const data = response.data || response;
      if (Array.isArray(data)) {
        setAnnouncements(data);
      } else if (response.success && response.data) {
        setAnnouncements(response.data);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAnnouncements();
    }
  }, [isAuthenticated, fetchAnnouncements]);

  const openCreate = () => {
    setEditingItem(null);
    setFormData(defaultFormData);
    setShowModal(true);
  };

  const openEdit = (item: Announcement) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      content: item.content,
      type: item.type,
      icon: item.icon || '',
      imageUrl: item.imageUrl || '',
      isPinned: item.isPinned,
      isActive: item.isActive,
    });
    setShowModal(true);
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Vui lòng chọn file ảnh');
      return;
    }

    try {
      setUploadingImage(true);
      const response = await announcementsAdminService.uploadImage(file);
      setFormData((prev) => ({ ...prev, imageUrl: response.url }));
      showToast('success', 'Đã nén ảnh và upload lên Catbox');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      showToast('error', error.response?.data?.message || 'Không upload được ảnh');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      showToast('error', 'Tiêu đề và nội dung không được để trống');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        type: formData.type,
        icon: formData.icon.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || null,
        isPinned: formData.isPinned,
        ...(editingItem ? { isActive: formData.isActive } : {}),
      };

      if (editingItem) {
        await announcementsAdminService.update(editingItem.id, payload);
        showToast('success', 'Đã cập nhật thông báo');
      } else {
        await announcementsAdminService.create(payload);
        showToast('success', 'Đã tạo thông báo mới');
      }

      setShowModal(false);
      fetchAnnouncements();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      showToast('error', error.response?.data?.message || 'Lỗi khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await announcementsAdminService.delete(id);
      showToast('success', 'Đã xoá thông báo');
      setDeleteConfirm(null);
      fetchAnnouncements();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      showToast('error', error.response?.data?.message || 'Lỗi khi xoá');
    }
  };

  const handleToggleActive = async (item: Announcement) => {
    try {
      await announcementsAdminService.update(item.id, { isActive: !item.isActive });
      showToast('success', item.isActive ? 'Đã ẩn thông báo' : 'Đã hiện thông báo');
      fetchAnnouncements();
    } catch {
      showToast('error', 'Lỗi khi cập nhật');
    }
  };

  const handleTogglePin = async (item: Announcement) => {
    try {
      await announcementsAdminService.update(item.id, { isPinned: !item.isPinned });
      showToast('success', item.isPinned ? 'Đã bỏ ghim' : 'Đã ghim thông báo');
      fetchAnnouncements();
    } catch {
      showToast('error', 'Lỗi khi cập nhật');
    }
  };

  const filteredAnnouncements = announcements.filter(a =>
    a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Bell className="w-6 h-6 text-orange-500" />
              Quản lý Thông báo
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Tạo và quản lý thông báo hiển thị cho người dùng
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tạo thông báo
          </button>
        </div>

        {/* Search & Stats */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm thông báo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 outline-none"
            />
          </div>
          <div className="flex gap-2 text-xs text-gray-500">
            <span className="px-3 py-2 bg-white rounded-lg border">
              Tổng: <strong className="text-gray-900">{announcements.length}</strong>
            </span>
            <span className="px-3 py-2 bg-white rounded-lg border">
              Đang hiện: <strong className="text-green-600">{announcements.filter(a => a.isActive).length}</strong>
            </span>
            <span className="px-3 py-2 bg-white rounded-lg border">
              Ghim: <strong className="text-orange-600">{announcements.filter(a => a.isPinned).length}</strong>
            </span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-500">Đang tải...</p>
            </div>
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Chưa có thông báo nào</p>
            <p className="text-sm text-gray-400 mt-1">Bấm &quot;Tạo thông báo&quot; để bắt đầu</p>
          </div>
        ) : (
          /* Table */
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Thông báo</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Loại</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Trạng thái</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Ghim</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-28">Tương tác</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">Ngày tạo</th>
                    <th className="text-center py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredAnnouncements.map((item) => {
                    const typeInfo = typeConfig[item.type] || typeConfig.info;
                    const TypeIcon = typeInfo.icon;
                    return (
                      <tr key={item.id} className={`hover:bg-gray-50/50 transition-colors ${!item.isActive ? 'opacity-50' : ''}`}>
                        {/* Title & Content */}
                        <td className="py-3 px-4">
                          <div className="flex items-start gap-3">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt=""
                                className="h-10 w-10 flex-shrink-0 rounded-lg object-cover"
                              />
                            ) : (
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${typeInfo.bg}`}>
                                <TypeIcon className={`w-4 h-4 ${typeInfo.color}`} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 text-sm truncate max-w-[300px]">
                                {item.icon && <span className="mr-1">{item.icon}</span>}
                                {item.title}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[400px]">
                                {item.content}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Type badge */}
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border ${typeInfo.bg} ${typeInfo.color}`}>
                            {typeInfo.label}
                          </span>
                        </td>

                        {/* Active status */}
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleToggleActive(item)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium transition-colors ${
                              item.isActive
                                ? 'bg-green-50 text-green-600 border border-green-200 hover:bg-green-100'
                                : 'bg-gray-50 text-gray-400 border border-gray-200 hover:bg-gray-100'
                            }`}
                          >
                            {item.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {item.isActive ? 'Hiện' : 'Ẩn'}
                          </button>
                        </td>

                        {/* Pinned */}
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleTogglePin(item)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              item.isPinned
                                ? 'text-orange-500 bg-orange-50 hover:bg-orange-100'
                                : 'text-gray-300 hover:text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                        </td>

                        {/* Engagement */}
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 text-red-400" />
                              {item.likeCount}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                              {item.commentCount}
                            </span>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3 px-3 text-center">
                          <span className="text-xs text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString('vi-VN', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => openEdit(item)}
                              className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            {deleteConfirm === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleDelete(item.id)}
                                  className="px-2 py-1 text-[11px] bg-red-500 text-white rounded hover:bg-red-600"
                                >
                                  Xác nhận
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(null)}
                                  className="px-2 py-1 text-[11px] bg-gray-200 text-gray-600 rounded hover:bg-gray-300"
                                >
                                  Huỷ
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteConfirm(item.id)}
                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Xoá"
                              >
                                <Trash2 className="w-4 h-4" />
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
          </div>
        )}
      </div>

      {/* Modal Create/Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Sửa thông báo' : 'Tạo thông báo mới'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="px-6 py-5 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Tiêu đề <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Nhập tiêu đề thông báo..."
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 outline-none"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Nội dung <span className="text-red-500">*</span>
                </label>
                <Suspense fallback={
                  <div className="border border-gray-200 rounded-lg p-4 min-h-[250px] bg-gray-50 animate-pulse">
                    <div className="h-10 bg-gray-200 rounded mb-4"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                }>
                  <RichTextEditor
                    content={formData.content}
                    onChange={(content: string) => setFormData((prev) => ({ ...prev, content }))}
                    placeholder="Bắt đầu viết nội dung thông báo..."
                  />
                </Suspense>
              </div>

              {/* Image */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Hình ảnh
                </label>
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4">
                  {formData.imageUrl ? (
                    <div className="space-y-3">
                      <img
                        src={formData.imageUrl}
                        alt="Announcement preview"
                        className="max-h-52 w-full rounded-lg object-cover"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={formData.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {formData.imageUrl}
                        </a>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, imageUrl: '' })}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          Xóa ảnh
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-sm text-gray-500">
                      <ImageIcon className="h-8 w-8 text-gray-400" />
                      <p>Ảnh sẽ được backend nén WebP rồi upload lên Catbox.moe</p>
                    </div>
                  )}
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50">
                    {uploadingImage ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                    {uploadingImage ? 'Đang nén & upload...' : 'Chọn ảnh upload'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={(event) => handleImageUpload(event.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Type & Icon */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Loại</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as typeof formData.type })}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 outline-none bg-white"
                  >
                    <option value="info">📋 Thông tin</option>
                    <option value="update">⚡ Cập nhật</option>
                    <option value="promo">🎁 Khuyến mãi</option>
                    <option value="warning">⚠️ Cảnh báo</option>
                    <option value="maintenance">🔧 Bảo trì</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Icon (emoji)</label>
                  <input
                    type="text"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    placeholder="🔔"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 outline-none"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPinned}
                    onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500/20"
                  />
                  <span className="text-sm text-gray-700 flex items-center gap-1">
                    <Pin className="w-3.5 h-3.5" /> Ghim lên đầu
                  </span>
                </label>
                {editingItem && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300 text-green-500 focus:ring-green-500/20"
                    />
                    <span className="text-sm text-gray-700 flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> Hiển thị
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 rounded-b-2xl flex items-center justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Huỷ
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  editingItem ? 'Cập nhật' : 'Tạo mới'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[60] flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all ${
          toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.message}
        </div>
      )}
    </AdminLayout>
  );
}
