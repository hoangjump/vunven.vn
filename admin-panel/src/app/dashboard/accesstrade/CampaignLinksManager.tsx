'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

type AccessTradePlatformCode = 'lazada' | 'tiktokshop' | 'tiki';

interface AccessTradeConfigOption {
  id: number;
  displayName: string;
  region: string;
}

interface AccessTradeCampaignLink {
  id: number;
  slug: string;
  name: string;
  campaignId: string;
  configId?: number | null;
  platformCode: AccessTradePlatformCode;
  targetUrl: string;
  fallbackUrl?: string | null;
  coverImageUrl: string;
  categorySlug: string;
  categoryName: string;
  categoryEmoji?: string | null;
  categorySortOrder: number;
  cashbackLabel: string;
  utmCampaign?: string | null;
  utmContent?: string | null;
  sortOrder: number;
  isActive: boolean;
  showOnWebHomepage: boolean;
  showOnIosDashboard: boolean;
  showOnIosPage: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CampaignLinkFormState {
  slug: string;
  name: string;
  campaignId: string;
  configId: string;
  platformCode: AccessTradePlatformCode;
  targetUrl: string;
  fallbackUrl: string;
  coverImageUrl: string;
  categorySlug: string;
  categoryName: string;
  categoryEmoji: string;
  categorySortOrder: string;
  cashbackLabel: string;
  utmCampaign: string;
  utmContent: string;
  sortOrder: string;
  isActive: boolean;
  showOnWebHomepage: boolean;
  showOnIosDashboard: boolean;
  showOnIosPage: boolean;
}

const platformOptions: Array<{
  code: AccessTradePlatformCode;
  label: string;
  needsCampaignId: boolean;
}> = [
  { code: 'lazada', label: 'Lazada', needsCampaignId: true },
  { code: 'tiktokshop', label: 'TikTok Shop', needsCampaignId: false },
  { code: 'tiki', label: 'Tiki', needsCampaignId: true },
];

const defaultFormState: CampaignLinkFormState = {
  slug: '',
  name: '',
  campaignId: '',
  configId: '',
  platformCode: 'lazada',
  targetUrl: '',
  fallbackUrl: '',
  coverImageUrl: '',
  categorySlug: 'uncategorized',
  categoryName: 'Khac',
  categoryEmoji: '',
  categorySortOrder: '999',
  cashbackLabel: '',
  utmCampaign: '',
  utmContent: '',
  sortOrder: '0',
  isActive: true,
  showOnWebHomepage: false,
  showOnIosDashboard: false,
  showOnIosPage: false,
};

export function CampaignLinksManager() {
  const [campaignLinks, setCampaignLinks] = useState<AccessTradeCampaignLink[]>([]);
  const [configs, setConfigs] = useState<AccessTradeConfigOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CampaignLinkFormState>(defaultFormState);

  const fetchCampaignLinks = useCallback(async () => {
    try {
      setLoading(true);
      const [linksResponse, configsResponse] = await Promise.all([
        api.get('/admin/accesstrade/campaign-links'),
        api.get('/admin/accesstrade/configs'),
      ]);
      setCampaignLinks(linksResponse.data?.data || []);
      setConfigs(Array.isArray(configsResponse.data) ? configsResponse.data : []);
    } catch (error) {
      console.error('Failed to fetch AccessTrade campaign links:', error);
      setCampaignLinks([]);
      setConfigs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaignLinks();
  }, [fetchCampaignLinks]);

  const resetForm = () => {
    setForm(defaultFormState);
    setEditingId(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (campaignLink: AccessTradeCampaignLink) => {
    setEditingId(campaignLink.id);
    setForm({
      slug: campaignLink.slug,
      name: campaignLink.name,
      campaignId: campaignLink.campaignId,
      configId: campaignLink.configId ? String(campaignLink.configId) : '',
      platformCode: campaignLink.platformCode || 'lazada',
      targetUrl: campaignLink.targetUrl,
      fallbackUrl: campaignLink.fallbackUrl || '',
      coverImageUrl: campaignLink.coverImageUrl,
      categorySlug: campaignLink.categorySlug,
      categoryName: campaignLink.categoryName,
      categoryEmoji: campaignLink.categoryEmoji || '',
      categorySortOrder: String(campaignLink.categorySortOrder),
      cashbackLabel: campaignLink.cashbackLabel,
      utmCampaign: campaignLink.utmCampaign || '',
      utmContent: campaignLink.utmContent || '',
      sortOrder: String(campaignLink.sortOrder),
      isActive: campaignLink.isActive,
      showOnWebHomepage: campaignLink.showOnWebHomepage,
      showOnIosDashboard: campaignLink.showOnIosDashboard,
      showOnIosPage: campaignLink.showOnIosPage,
    });
    setShowModal(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const needsCampaignId = platformOptions.find(
      (platform) => platform.code === form.platformCode,
    )?.needsCampaignId;

    const payload = {
      ...form,
      campaignId: needsCampaignId ? form.campaignId : `tiktokshop-${form.slug || 'api'}`,
      fallbackUrl: form.fallbackUrl || undefined,
      configId: form.configId ? Number(form.configId) : undefined,
      categoryEmoji: form.categoryEmoji || undefined,
      categorySortOrder: Number(form.categorySortOrder || 999),
      utmCampaign: form.utmCampaign || undefined,
      utmContent: form.utmContent || undefined,
      sortOrder: Number(form.sortOrder || 0),
    };

    try {
      if (editingId) {
        await api.put(`/admin/accesstrade/campaign-links/${editingId}`, payload);
      } else {
        await api.post('/admin/accesstrade/campaign-links', payload);
      }

      setShowModal(false);
      resetForm();
      fetchCampaignLinks();
    } catch (error) {
      console.error('Failed to save AccessTrade campaign link:', error);
      alert('Không thể lưu campaign link. Vui lòng kiểm tra lại dữ liệu.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa campaign link này?')) return;

    try {
      await api.delete(`/admin/accesstrade/campaign-links/${id}`);
      fetchCampaignLinks();
    } catch (error) {
      console.error('Failed to delete AccessTrade campaign link:', error);
      alert('Không thể xóa campaign link.');
    }
  };

  const formatVisibility = (campaignLink: AccessTradeCampaignLink) => {
    const flags = [];
    if (campaignLink.showOnWebHomepage) flags.push('Web Home');
    if (campaignLink.showOnIosDashboard) flags.push('iOS Dashboard');
    if (campaignLink.showOnIosPage) flags.push('iOS Page');
    return flags.length > 0 ? flags.join(' • ') : 'Ẩn trên mọi surface';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">Campaign Links</h3>
          <p className="text-sm text-gray-500">Quản lý catalog campaign/store cho web và iOS</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
        >
          <span className="text-xl">+</span>
          Thêm Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {campaignLinks.map((campaignLink) => (
          <div key={campaignLink.id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start gap-4">
              <img
                src={campaignLink.coverImageUrl}
                alt={campaignLink.name}
                className="w-24 h-24 rounded-xl object-cover border"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <h4 className="font-semibold text-gray-900">{campaignLink.name}</h4>
                  <span className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-600">
                    {campaignLink.slug}
                  </span>
                  <span className="px-2 py-1 rounded text-xs bg-orange-50 text-orange-700">
                    {(campaignLink.categoryEmoji || '🗂️')} {campaignLink.categoryName}
                  </span>
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      campaignLink.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {campaignLink.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Campaign ID:</span> {campaignLink.campaignId}</p>
                  <p><span className="font-medium">Channel:</span> {campaignLink.platformCode || 'lazada'} • Account #{campaignLink.configId || 'auto'}</p>
                  <p className="truncate"><span className="font-medium">Target:</span> {campaignLink.targetUrl}</p>
                  <p className="truncate"><span className="font-medium">Fallback:</span> {campaignLink.fallbackUrl || '—'}</p>
                  <p><span className="font-medium">Hạt gạo thưởng:</span> {campaignLink.cashbackLabel}</p>
                  <p><span className="font-medium">Danh mục:</span> {campaignLink.categoryName} ({campaignLink.categorySlug})</p>
                  <p><span className="font-medium">Hiển thị:</span> {formatVisibility(campaignLink)}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t text-sm text-gray-500">
              <div>
                <p>Section Sort: {campaignLink.categorySortOrder}</p>
                <p>Sort: {campaignLink.sortOrder}</p>
                <p>UTM: {campaignLink.utmCampaign || campaignLink.slug} / {campaignLink.utmContent || 'campaign_link'}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openEdit(campaignLink)}
                  className="px-3 py-2 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(campaignLink.id)}
                  className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {!loading && campaignLinks.length === 0 && (
        <div className="bg-white rounded-xl border text-center py-12 text-gray-500">
          Chưa có campaign link nào
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? 'Chỉnh sửa campaign link' : 'Thêm campaign link'}
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="highlands"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tên hiển thị</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="Highlands Coffee"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Channel</label>
                  <select
                    value={form.platformCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, platformCode: e.target.value as AccessTradePlatformCode }))}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    {platformOptions.map((platform) => (
                      <option key={platform.code} value={platform.code}>{platform.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">AccessTrade Account</label>
                  <select
                    value={form.configId}
                    onChange={(e) => setForm((prev) => ({ ...prev, configId: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="">Auto theo channel</option>
                    {configs.map((config) => (
                      <option key={config.id} value={config.id}>
                        {config.displayName} ({config.region.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {platformOptions.find((platform) => platform.code === form.platformCode)?.needsCampaignId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Campaign ID</label>
                  <input
                    type="text"
                    value={form.campaignId}
                    onChange={(e) => setForm((prev) => ({ ...prev, campaignId: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category Slug</label>
                  <input
                    type="text"
                    value={form.categorySlug}
                    onChange={(e) => setForm((prev) => ({ ...prev, categorySlug: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="food-drink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
                  <input
                    type="text"
                    value={form.categoryName}
                    onChange={(e) => setForm((prev) => ({ ...prev, categoryName: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="An uong"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category Emoji</label>
                  <input
                    type="text"
                    value={form.categoryEmoji}
                    onChange={(e) => setForm((prev) => ({ ...prev, categoryEmoji: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="🍰"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nhãn hạt gạo thưởng</label>
                  <input
                    type="text"
                    value={form.cashbackLabel}
                    onChange={(e) => setForm((prev) => ({ ...prev, cashbackLabel: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="Hoan 5%"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target URL</label>
                <input
                  type="url"
                  value={form.targetUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, targetUrl: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fallback URL</label>
                <input
                  type="url"
                  value={form.fallbackUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, fallbackUrl: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              {form.coverImageUrl && (
                <img
                  src={form.coverImageUrl}
                  alt="Preview"
                  className="w-full h-44 object-cover rounded-xl border"
                />
              )}

              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Section Sort</label>
                  <input
                    type="number"
                    value={form.categorySortOrder}
                    onChange={(e) => setForm((prev) => ({ ...prev, categorySortOrder: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">UTM Campaign</label>
                  <input
                    type="text"
                    value={form.utmCampaign}
                    onChange={(e) => setForm((prev) => ({ ...prev, utmCampaign: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="highlands"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">UTM Content</label>
                  <input
                    type="text"
                    value={form.utmContent}
                    onChange={(e) => setForm((prev) => ({ ...prev, utmContent: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="banner"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2"
                    min="0"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">Hiển thị theo surface</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.showOnWebHomepage}
                      onChange={(e) => setForm((prev) => ({ ...prev, showOnWebHomepage: e.target.checked }))}
                    />
                    <span className="text-sm">Web Homepage</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.showOnIosDashboard}
                      onChange={(e) => setForm((prev) => ({ ...prev, showOnIosDashboard: e.target.checked }))}
                    />
                    <span className="text-sm">iOS Dashboard</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.showOnIosPage}
                      onChange={(e) => setForm((prev) => ({ ...prev, showOnIosPage: e.target.checked }))}
                    />
                    <span className="text-sm">iOS Page</span>
                  </label>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  />
                  <span className="text-sm">Kích hoạt campaign link</span>
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  {editingId ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
