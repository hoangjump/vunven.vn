'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { flashDealsAdminService } from '@/lib/api';
import { Zap, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';

interface FlashDeal {
  id: number;
  title: string;
  description: string;
  productUrl: string;
  imageUrl: string;
  originalPrice: number;
  dealPrice: number;
  discountPercent: number;
  merchantName: string;
  platform: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  isFeatured: boolean;
  priority: number;
  dealType: string;
  cashbackRate: number;
  stock: number;
  sold: number;
  createdAt: string;
}

export default function FlashDealsAdminPage() {
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<FlashDeal | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [formData, setFormData] = useState({
    title: '', description: '', productUrl: '', imageUrl: '',
    originalPrice: '', dealPrice: '', discountPercent: '',
    merchantName: '', platform: 'shopee',
    startTime: '', endTime: '', priority: '0',
    cashbackRate: '0', dealType: 'flash_sale',
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchDeals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await flashDealsAdminService.getAll();
      const list = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.items || [];
      setDeals(list);
    } catch {
      showToast('Không thể tải danh sách', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDeals(); }, [fetchDeals]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const openCreate = () => {
    setEditingDeal(null);
    setFormData({ title: '', description: '', productUrl: '', imageUrl: '', originalPrice: '', dealPrice: '', discountPercent: '', merchantName: '', platform: 'shopee', startTime: '', endTime: '', priority: '0', cashbackRate: '0', dealType: 'flash_sale' });
    setShowModal(true);
  };

  const openEdit = (deal: FlashDeal) => {
    setEditingDeal(deal);
    setFormData({
      title: deal.title, description: deal.description || '', productUrl: deal.productUrl || '',
      imageUrl: deal.imageUrl || '', originalPrice: String(deal.originalPrice || ''),
      dealPrice: String(deal.dealPrice || ''), discountPercent: String(deal.discountPercent || ''),
      merchantName: deal.merchantName || '', platform: deal.platform || 'shopee',
      startTime: deal.startTime ? new Date(deal.startTime).toISOString().slice(0, 16) : '',
      endTime: deal.endTime ? new Date(deal.endTime).toISOString().slice(0, 16) : '',
      priority: String(deal.priority || 0),
      cashbackRate: String(deal.cashbackRate || 0),
      dealType: deal.dealType || 'flash_sale',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        product_url: formData.productUrl,
        image_url: formData.imageUrl,
        original_price: Number(formData.originalPrice) || 0,
        deal_price: Number(formData.dealPrice) || 0,
        discount_percent: Number(formData.discountPercent) || 0,
        merchant_name: formData.merchantName,
        platform: formData.platform,
        start_time: formData.startTime,
        end_time: formData.endTime,
        priority: Number(formData.priority) || 0,
        cashback_rate: Number(formData.cashbackRate) || 0,
        deal_type: formData.dealType,
      };
      if (editingDeal) {
        await flashDealsAdminService.update(editingDeal.id, payload);
        showToast('Đã cập nhật flash deal');
      } else {
        await flashDealsAdminService.create(payload);
        showToast('Đã tạo flash deal mới');
      }
      setShowModal(false);
      fetchDeals();
    } catch {
      showToast('Lỗi khi lưu', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await flashDealsAdminService.delete(id);
      showToast('Đã xoá flash deal');
      setDeletingId(null);
      fetchDeals();
    } catch {
      showToast('Không thể xoá', 'error');
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await flashDealsAdminService.toggleActive(id);
      setDeals(prev => prev.map(d => d.id === id ? { ...d, isActive: !d.isActive } : d));
    } catch {
      showToast('Không thể cập nhật', 'error');
    }
  };

  const formatPrice = (p: number) => p ? p.toLocaleString('vi-VN') + 'đ' : '—';
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap className="w-6 h-6 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900">Flash Deals</h1>
            <span className="bg-gray-100 text-gray-600 text-sm px-2 py-0.5 rounded-full">{deals.length}</span>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors">
            <Plus className="w-4 h-4" /> Thêm deal
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Deal</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Giá</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Thời gian</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Trạng thái</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {deals.map(deal => (
                  <tr key={deal.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {deal.imageUrl && <img src={deal.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />}
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate max-w-[200px]">{deal.title}</p>
                          <p className="text-xs text-gray-500">{deal.merchantName} • {deal.platform}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm line-through text-gray-400">{formatPrice(deal.originalPrice)}</p>
                      <p className="text-sm font-bold text-red-500">{formatPrice(deal.dealPrice)} <span className="text-xs bg-red-50 px-1 rounded">-{deal.discountPercent}%</span></p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      <p>{formatDate(deal.startTime)}</p>
                      <p>{formatDate(deal.endTime)}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleToggle(deal.id)} title={deal.isActive ? 'Tắt' : 'Bật'}>
                        {deal.isActive ? <ToggleRight className="w-6 h-6 text-green-500 mx-auto" /> : <ToggleLeft className="w-6 h-6 text-gray-400 mx-auto" />}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(deal)} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                        {deletingId === deal.id ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => handleDelete(deal.id)} className="px-2 py-1 bg-red-500 text-white text-xs rounded">Xoá</button>
                            <button onClick={() => setDeletingId(null)} className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded">Huỷ</button>
                          </div>
                        ) : (
                          <button onClick={() => setDeletingId(deal.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {deals.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-12 text-gray-500">Chưa có flash deal nào</td></tr>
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
                <h2 className="text-xl font-bold">{editingDeal ? 'Sửa Flash Deal' : 'Thêm Flash Deal'}</h2>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề *</label>
                    <input name="title" value={formData.title} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} rows={2} className="w-full px-3 py-2 border rounded-lg resize-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc</label>
                    <input name="originalPrice" type="number" value={formData.originalPrice} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá deal</label>
                    <input name="dealPrice" type="number" value={formData.dealPrice} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giảm %</label>
                    <input name="discountPercent" type="number" value={formData.discountPercent} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nền tảng</label>
                    <select name="platform" value={formData.platform} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg">
                      <option value="shopee">Shopee</option>
                      <option value="tiktok">TikTok Shop</option>
                      <option value="lazada">Lazada</option>
                      <option value="other">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tên merchant</label>
                    <input name="merchantName" value={formData.merchantName} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Độ ưu tiên</label>
                    <input name="priority" type="number" value={formData.priority} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cashback %</label>
                    <input name="cashbackRate" type="number" step="0.01" value={formData.cashbackRate} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loại deal</label>
                    <select name="dealType" value={formData.dealType} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg">
                      <option value="flash_sale">Flash Sale</option>
                      <option value="hot_deal">Hot Deal</option>
                      <option value="daily_deal">Deal ngày</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">URL sản phẩm</label>
                    <input name="productUrl" value={formData.productUrl} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">URL hình ảnh</label>
                    <input name="imageUrl" value={formData.imageUrl} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu</label>
                    <input name="startTime" type="datetime-local" value={formData.startTime} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kết thúc</label>
                    <input name="endTime" type="datetime-local" value={formData.endTime} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Huỷ</button>
                  <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">{editingDeal ? 'Cập nhật' : 'Tạo mới'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </AdminLayout>
  );
}
