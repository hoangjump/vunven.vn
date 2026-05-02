'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  Save,
  Loader2,
  Link2,
} from 'lucide-react';

interface PartnerProfile {
  nickname?: string;
  displayName?: string;
  tier?: string;
  shopeeAffiliateId?: string;
  lazadaAffiliateId?: string;
  tiktokAffiliateId?: string;
  accesstradeId?: string;
}

export default function PartnerSettingsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Form state
  const [shopeeAffiliateId, setShopeeAffiliateId] = useState('');
  const [lazadaAffiliateId, setLazadaAffiliateId] = useState('');
  const [tiktokAffiliateId, setTiktokAffiliateId] = useState('');
  const [accesstradeId, setAccesstradeId] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=/partner/dashboard/settings');
      return;
    }
    loadProfile();
  }, [isAuthenticated, authLoading]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/partner/profile');
      const data = res.data.data || res.data;
      setShopeeAffiliateId(data.shopeeAffiliateId || '');
      setLazadaAffiliateId(data.lazadaAffiliateId || '');
      setTiktokAffiliateId(data.tiktokAffiliateId || '');
      setAccesstradeId(data.accesstradeId || '');
    } catch {
      setError('Không thể tải cài đặt.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.put('/partner/profile', {
        shopeeAffiliateId: shopeeAffiliateId || undefined,
        lazadaAffiliateId: lazadaAffiliateId || undefined,
        tiktokAffiliateId: tiktokAffiliateId || undefined,
        accesstradeId: accesstradeId || undefined,
      });
      setSuccess('Đã lưu cài đặt thành công!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lưu thất bại. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
        <p className="text-gray-500 mt-1">Quản lý Affiliate IDs của bạn</p>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Affiliate IDs */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Link2 className="w-5 h-5 text-orange-600" />
            <h2 className="text-lg font-semibold text-gray-900">Affiliate IDs</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shopee Affiliate ID</label>
              <input
                type="text"
                value={shopeeAffiliateId}
                onChange={(e) => setShopeeAffiliateId(e.target.value)}
                placeholder="vd: 123456789"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lazada Affiliate ID</label>
              <input
                type="text"
                value={lazadaAffiliateId}
                onChange={(e) => setLazadaAffiliateId(e.target.value)}
                placeholder="vd: lazada_id"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">TikTok Affiliate ID</label>
              <input
                type="text"
                value={tiktokAffiliateId}
                onChange={(e) => setTiktokAffiliateId(e.target.value)}
                placeholder="vd: tiktok_id"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">AccessTrade ID</label>
              <input
                type="text"
                value={accesstradeId}
                onChange={(e) => setAccesstradeId(e.target.value)}
                placeholder="vd: at_id"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-orange-200 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
          </button>
        </div>
      </form>
    </div>
  );
}
