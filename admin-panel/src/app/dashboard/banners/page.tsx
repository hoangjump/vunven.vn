'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { api } from '@/lib/api';
import { Image as ImageIcon, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, X, Eye, MousePointer } from 'lucide-react';

interface Banner {
  bannerId: number;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  linkType: string;
  targetId: number | null;
  platform: string;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  clickCount: number;
  createdAt: string;
}

export default function BannersAdminPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [form, setForm] = useState({
    title: '', imageUrl: '', linkUrl: '', linkType: 'web',
    platform: 'all', sortOrder: '0', isActive: true,
    startsAt: '', expiresAt: '',
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/banners');
      setBanners(res.data?.data || []);
    } catch {
      showToast('Không thể tải danh sách', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', imageUrl: '', linkUrl: '', linkType: 'web', platform: 'all', sortOrder: '0', isActive: true, startsAt: '', expiresAt: '' });
    setShowModal(true);
  };

  const openEdit = (b: Banner) => {
    setEditing(b);
    setForm({
      title: b.title, imageUrl: b.imageUrl, linkUrl: b.linkUrl || '',
      linkType: b.linkType, platform: b.platform,
      sortOrder: String(b.sortOrder), isActive: b.isActive,
      startsAt: b.startsAt ? b.startsAt.slice(0, 16) : '',
      expiresAt: b.expiresAt ? b.expiresAt.slice(0, 16) : '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.imageUrl) { showToast('Cần điền tiêu đề và URL hình', 'error'); return; }
    try {
      const body = {
        ...form,
        sortOrder: Number(form.sortOrder),
        startsAt: form.startsAt || undefined,
        expiresAt: form.expiresAt || undefined,
        linkUrl: form.linkUrl || undefined,
      };
      if (editing) {
        await api.put(`/admin/banners/${editing.bannerId}`, body);
        showToast('Đã cập nhật banner');
      } else {
        await api.post('/admin/banners', body);
        showToast('Đã tạo banner');
      }
      setShowModal(false);
      fetchBanners();
    } catch {
      showToast('Lỗi lưu banner', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa banner này?')) return;
    try {
      await api.delete(`/admin/banners/${id}`);
      showToast('Đã xóa');
      fetchBanners();
    } catch {
      showToast('Không thể xóa', 'error');
    }
  };

  const toggleActive = async (b: Banner) => {
    try {
      await api.put(`/admin/banners/${b.bannerId}`, { isActive: !b.isActive });
      fetchBanners();
    } catch {
      showToast('Lỗi', 'error');
    }
  };

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ImageIcon className="h-6 w-6 text-orange-500" />
            <div>
              <h1 className="text-2xl font-bold">Banners</h1>
              <p className="text-sm text-gray-500">Quản lý banner carousel cho iOS & Web — {banners.length} banners</p>
            </div>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition">
            <Plus className="h-4 w-4" /> Thêm banner
          </button>
        </div>

        {/* Banner List */}
        <div className="grid gap-4">
          {banners.map(b => (
            <div key={b.bannerId} className={`bg-white rounded-xl shadow-sm border p-4 flex gap-4 items-center ${!b.isActive ? 'opacity-50' : ''}`}>
              <img src={b.imageUrl} alt={b.title} className="w-32 h-20 object-cover rounded-lg border" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold truncate">{b.title}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${b.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {b.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{b.platform}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{b.linkType}</span>
                </div>
                <p className="text-xs text-gray-500 truncate">{b.linkUrl || 'Không có link'}</p>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                  <span>Thứ tự: {b.sortOrder}</span>
                  <span className="flex items-center gap-1"><MousePointer className="h-3 w-3" />{b.clickCount} clicks</span>
                  <span>{formatDate(b.startsAt)} → {formatDate(b.expiresAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleActive(b)} className="p-2 hover:bg-gray-100 rounded-lg" title={b.isActive ? 'Tắt' : 'Bật'}>
                  {b.isActive ? <ToggleRight className="h-5 w-5 text-green-500" /> : <ToggleLeft className="h-5 w-5 text-gray-400" />}
                </button>
                <button onClick={() => openEdit(b)} className="p-2 hover:bg-gray-100 rounded-lg"><Edit2 className="h-4 w-4 text-gray-500" /></button>
                <button onClick={() => handleDelete(b.bannerId)} className="p-2 hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4 text-red-500" /></button>
              </div>
            </div>
          ))}
          {!loading && banners.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <ImageIcon className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>Chưa có banner nào</p>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">{editing ? 'Sửa banner' : 'Thêm banner'}</h2>
                <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                  <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="Sale 4/4 - Hạt gạo thưởng x2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">URL hình ảnh</label>
                  <input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="https://cdn.vunven.vn/banners/..." />
                  {form.imageUrl && <img src={form.imageUrl} alt="Preview" className="mt-2 w-full h-32 object-cover rounded-lg border" />}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Link URL</label>
                    <input value={form.linkUrl} onChange={e => setForm(f => ({ ...f, linkUrl: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="https://..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loại link</label>
                    <select value={form.linkType} onChange={e => setForm(f => ({ ...f, linkType: e.target.value }))} className="w-full px-3 py-2 border rounded-lg">
                      <option value="web">Web</option>
                      <option value="deeplink">Deep Link</option>
                      <option value="event">Event</option>
                      <option value="merchant">Merchant</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
                    <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} className="w-full px-3 py-2 border rounded-lg">
                      <option value="all">Tất cả</option>
                      <option value="ios">iOS</option>
                      <option value="web">Web</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Thứ tự</label>
                    <input type="number" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu</label>
                    <input type="datetime-local" value={form.startsAt} onChange={e => setForm(f => ({ ...f, startsAt: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kết thúc</label>
                    <input type="datetime-local" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg">Hủy</button>
                  <button onClick={handleSave} className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">{editing ? 'Cập nhật' : 'Tạo'}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg z-50 ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'} text-white`}>
            {toast.message}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
