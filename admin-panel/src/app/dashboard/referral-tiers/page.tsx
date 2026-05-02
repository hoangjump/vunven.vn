'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { referralTierAdminService } from '@/lib/api';
import { Trophy, Plus, Edit2, Trash2, X, Users, Percent } from 'lucide-react';

interface ReferralTier {
  id: number;
  name: string;
  minReferrals: number;
  commissionRate: number;
  bonusXu: number;
  color: string;
  icon: string;
  description: string;
  isActive: boolean;
  createdAt: string;
}

export default function ReferralTiersAdminPage() {
  const [tiers, setTiers] = useState<ReferralTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTier, setEditingTier] = useState<ReferralTier | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [formData, setFormData] = useState({
    name: '', min_referrals: '', commission_rate: '', bonus_xu: '0',
    color: '#f97316', icon: '🥉', description: '',
  });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ message: msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTiers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await referralTierAdminService.getAll();
      setTiers(res.data || []);
    } catch {
      showToast('Không thể tải danh sách', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTiers(); }, [fetchTiers]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const openCreate = () => {
    setEditingTier(null);
    setFormData({ name: '', min_referrals: '', commission_rate: '', bonus_xu: '0', color: '#f97316', icon: '🥉', description: '' });
    setShowModal(true);
  };

  const openEdit = (t: ReferralTier) => {
    setEditingTier(t);
    setFormData({
      name: t.name, min_referrals: String(t.minReferrals), commission_rate: String(t.commissionRate),
      bonus_xu: String(t.bonusXu || 0), color: t.color || '#f97316', icon: t.icon || '🥉',
      description: t.description || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        min_referrals: Number(formData.min_referrals) || 0,
        commission_rate: Number(formData.commission_rate) || 0,
        bonus_xu: Number(formData.bonus_xu) || 0,
      };
      if (editingTier) {
        await referralTierAdminService.update(editingTier.id, payload);
        showToast('Đã cập nhật hạng');
      } else {
        await referralTierAdminService.create(payload);
        showToast('Đã tạo hạng mới');
      }
      setShowModal(false);
      fetchTiers();
    } catch {
      showToast('Lỗi khi lưu', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await referralTierAdminService.delete(id);
      showToast('Đã xoá hạng');
      setDeletingId(null);
      fetchTiers();
    } catch {
      showToast('Không thể xoá', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900">Hạng giới thiệu</h1>
            <span className="bg-gray-100 text-gray-600 text-sm px-2 py-0.5 rounded-full">{tiers.length}</span>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors">
            <Plus className="w-4 h-4" /> Thêm hạng
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
        ) : tiers.length === 0 ? (
          <div className="bg-white rounded-xl border p-12 text-center text-gray-500">
            <Trophy className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="mb-4">Chưa có hạng giới thiệu nào</p>
            <button onClick={openCreate} className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">Tạo hạng đầu tiên</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tiers.sort((a, b) => a.minReferrals - b.minReferrals).map(tier => (
              <div key={tier.id} className="bg-white rounded-xl border p-6 hover:shadow-md transition-shadow" style={{ borderTopColor: tier.color, borderTopWidth: '3px' }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{tier.icon}</span>
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">{tier.name}</h3>
                      {tier.description && <p className="text-xs text-gray-500 mt-0.5">{tier.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(tier)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                    {deletingId === tier.id ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleDelete(tier.id)} className="px-2 py-1 bg-red-500 text-white text-xs rounded">Xoá</button>
                        <button onClick={() => setDeletingId(null)} className="px-2 py-1 bg-gray-200 text-xs rounded">Huỷ</button>
                      </div>
                    ) : (
                      <button onClick={() => setDeletingId(tier.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Users className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                    <p className="text-lg font-bold text-gray-900">{tier.minReferrals}+</p>
                    <p className="text-[10px] text-gray-500 uppercase">Người giới thiệu</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <Percent className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                    <p className="text-lg font-bold" style={{ color: tier.color }}>{tier.commissionRate}%</p>
                    <p className="text-[10px] text-gray-500 uppercase">Hoa hồng</p>
                  </div>
                </div>

                {tier.bonusXu > 0 && (
                  <div className="mt-3 text-center text-sm text-orange-600 bg-orange-50 rounded-lg py-1.5">
                    🎁 Thưởng {tier.bonusXu.toLocaleString()} hạt gạo khi lên hạng
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">{editingTier ? 'Sửa hạng' : 'Thêm hạng giới thiệu'}</h2>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tên hạng *</label>
                    <input name="name" value={formData.name} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" placeholder="VD: Bạc, Vàng, Kim cương" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số người tối thiểu *</label>
                    <input name="min_referrals" type="number" value={formData.min_referrals} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hoa hồng (%) *</label>
                    <input name="commission_rate" type="number" step="0.1" value={formData.commission_rate} onChange={handleChange} required className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Thưởng hạt gạo</label>
                    <input name="bonus_xu" type="number" value={formData.bonus_xu} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Màu sắc</label>
                    <div className="flex gap-2">
                      <input name="color" type="color" value={formData.color} onChange={handleChange} className="w-10 h-10 border rounded-lg cursor-pointer" />
                      <input value={formData.color} onChange={e => setFormData(prev => ({ ...prev, color: e.target.value }))} className="flex-1 px-3 py-2 border rounded-lg font-mono text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji)</label>
                    <input name="icon" value={formData.icon} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg text-2xl text-center" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                    <input name="description" value={formData.description} onChange={handleChange} className="w-full px-3 py-2 border rounded-lg" placeholder="Mô tả ngắn" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Huỷ</button>
                  <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">{editingTier ? 'Cập nhật' : 'Tạo mới'}</button>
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
