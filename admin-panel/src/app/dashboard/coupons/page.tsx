'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { couponAdminService } from '@/lib/api';
import { Ticket, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, X, Copy } from 'lucide-react';

interface Coupon {
  id: number;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSpend: number;
  maxDiscount: number;
  totalQuantity: number;
  usedCount: number;
  perUserLimit: number;
  isActive: boolean;
  isFeatured: boolean;
  startsAt: string;
  expiresAt: string;
  merchantId: number | null;
  platform: string;
  createdAt: string;
}

export default function CouponsAdminPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [formData, setFormData] = useState({
    code: '', title: '', description: '', discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: '', min_spend: '0', max_discount: '0',
    total_quantity: '0', per_user_limit: '1', is_featured: false,
    starts_at: '', expires_at: '', platform: '',
    assign_to_user_id: '',
  });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ message: msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      const res = await couponAdminService.getAll();
      const list = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.items || [];
      setCoupons(list);
    } catch {
      showToast('Không thể tải danh sách', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const openCreate = () => {
    setEditingCoupon(null);
    setFormData({
      code: '', title: '', description: '', discount_type: 'percentage',
      discount_value: '', min_spend: '0', max_discount: '0',
      total_quantity: '0', per_user_limit: '1', is_featured: false,
      starts_at: '', expires_at: '', platform: '',
      assign_to_user_id: '',
    });
    setShowModal(true);
  };

  const openEdit = (c: Coupon) => {
    setEditingCoupon(c);
    setFormData({
      code: c.code, title: c.title, description: c.description || '',
      discount_type: c.discountType, discount_value: String(c.discountValue),
      min_spend: String(c.minSpend || 0), max_discount: String(c.maxDiscount || 0),
      total_quantity: String(c.totalQuantity || 0), per_user_limit: String(c.perUserLimit || 1),
      is_featured: c.isFeatured,
      starts_at: c.startsAt ? new Date(c.startsAt).toISOString().slice(0, 16) : '',
      expires_at: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 16) : '',
      platform: c.platform || '',
      assign_to_user_id: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        code: formData.code,
        title: formData.title,
        description: formData.description || undefined,
        discountType: formData.discount_type,
        discountValue: Number(formData.discount_value) || 0,
        minSpend: Number(formData.min_spend) || 0,
        maxDiscount: Number(formData.max_discount) || 0,
        totalQuantity: Number(formData.total_quantity) || 0,
        perUserLimit: Number(formData.per_user_limit) || 1,
        isFeatured: formData.is_featured,
        startsAt: formData.starts_at || undefined,
        expiresAt: formData.expires_at || undefined,
        platform: formData.platform || undefined,
      };
      if (formData.assign_to_user_id) {
        const ids = formData.assign_to_user_id
          .split(/[,\n\s]+/)
          .map(s => Number(s.trim()))
          .filter(n => n > 0);
        if (ids.length > 0) payload.assignToUserIds = ids;
      }
      if (editingCoupon) {
        await couponAdminService.update(editingCoupon.id, payload);
        showToast('Đã cập nhật mã giảm giá');
      } else {
        await couponAdminService.create(payload);
        showToast('Đã tạo mã giảm giá mới');
      }
      setShowModal(false);
      fetchCoupons();
    } catch {
      showToast('Lỗi khi lưu', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await couponAdminService.delete(id);
      showToast('Đã xoá mã giảm giá');
      setDeletingId(null);
      fetchCoupons();
    } catch {
      showToast('Không thể xoá', 'error');
    }
  };

  const handleToggle = async (id: number) => {
    try {
      const coupon = coupons.find(c => c.id === id);
      await couponAdminService.toggleActive(id, !coupon?.isActive);
      setCoupons(prev => prev.map(c => c.id === id ? { ...c, isActive: !c.isActive } : c));
    } catch {
      showToast('Không thể cập nhật', 'error');
    }
  };

  const formatDiscount = (c: Coupon) => c.discountType === 'percentage' ? `-${c.discountValue}%` : `-${Number(c.discountValue || 0).toLocaleString('vi-VN')}đ`;
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Ticket className="w-6 h-6 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900">Mã giảm giá</h1>
            <span className="bg-gray-100 text-gray-600 text-sm px-2 py-0.5 rounded-full">{coupons.length}</span>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors">
            <Plus className="w-4 h-4" /> Thêm mã
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Mã</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Tiêu đề</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Giảm</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Sử dụng</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">HSD</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">TT</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {coupons.map(coupon => (
                  <tr key={coupon.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <code className="text-sm font-mono font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">{coupon.code}</code>
                        {coupon.isFeatured && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">⭐</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900 truncate max-w-[180px]">{coupon.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-bold text-red-500">{formatDiscount(coupon)}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {coupon.usedCount}/{coupon.totalQuantity || '∞'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(coupon.expiresAt)}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleToggle(coupon.id)}>
                        {coupon.isActive ? <ToggleRight className="w-6 h-6 text-green-500 mx-auto" /> : <ToggleLeft className="w-6 h-6 text-gray-400 mx-auto" />}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(coupon)} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                        {deletingId === coupon.id ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => handleDelete(coupon.id)} className="px-2 py-1 bg-red-500 text-white text-xs rounded">Xoá</button>
                            <button onClick={() => setDeletingId(null)} className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded">Huỷ</button>
                          </div>
                        ) : (
                          <button onClick={() => setDeletingId(coupon.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-500">Chưa có mã giảm giá nào</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">{editingCoupon ? 'Sửa mã giảm giá' : 'Thêm mã giảm giá'}</h2>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mã code *</label>
                    <input name="code" value={formData.code} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg font-mono uppercase" placeholder="VD: GIAM20" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nền tảng</label>
                    <select name="platform" value={formData.platform} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg">
                      <option value="">Tất cả</option>
                      <option value="shopee">Shopee</option>
                      <option value="tiktok">TikTok</option>
                      <option value="lazada">Lazada</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề *</label>
                    <input name="title" value={formData.title} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} rows={2} className="w-full px-3 py-2 border rounded-lg resize-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loại giảm giá</label>
                    <select name="discount_type" value={formData.discount_type} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg">
                      <option value="percentage">Phần trăm (%)</option>
                      <option value="fixed">Số tiền cố định (đ)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá trị giảm *</label>
                    <input name="discount_value" type="number" value={formData.discount_value} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Đơn tối thiểu (đ)</label>
                    <input name="min_spend" type="number" value={formData.min_spend} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giảm tối đa (đ)</label>
                    <input name="max_discount" type="number" value={formData.max_discount} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giới hạn sử dụng</label>
                    <input name="total_quantity" type="number" value={formData.total_quantity} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" placeholder="0 = không giới hạn" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giới hạn/người</label>
                    <input name="per_user_limit" type="number" value={formData.per_user_limit} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu</label>
                    <input name="starts_at" type="datetime-local" value={formData.starts_at} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hết hạn</label>
                    <input name="expires_at" type="datetime-local" value={formData.expires_at} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" name="is_featured" checked={formData.is_featured} onChange={handleChange} className="rounded" />
                      <span className="text-sm font-medium text-gray-700">Đánh dấu nổi bật ⭐</span>
                    </label>
                  </div>
                  {!editingCoupon && (
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tặng riêng cho user (User ID)
                        <span className="ml-1 text-xs text-gray-400 font-normal">— nhập nhiều ID cách nhau bằng dấu phẩy hoặc xuống dòng</span>
                      </label>
                      <textarea
                        name="assign_to_user_id"
                        value={formData.assign_to_user_id}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-3 py-2 border rounded-lg resize-none font-mono text-sm"
                        placeholder="VD: 42, 57, 103"
                      />
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Huỷ</button>
                  <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">{editingCoupon ? 'Cập nhật' : 'Tạo mới'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </AdminLayout>
  );
}
