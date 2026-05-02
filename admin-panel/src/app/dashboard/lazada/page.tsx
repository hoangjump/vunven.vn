'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  RefreshCw, Save, CheckCircle, XCircle, Copy, ShoppingBag,
  Package, List, Clock, Cookie, Search, ChevronLeft, ChevronRight,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────

interface LazadaStats {
  totalProducts: number;
  campaignCount: number;
  lastSyncedAt: string | null;
  cookieStatus: 'valid' | 'invalid' | 'unknown';
}

interface LazadaCampaign {
  activityId: string;
  name: string;
  description?: string;
}

interface LazadaConfig {
  cookie: string;
  campaigns: LazadaCampaign[];
}

interface LazadaProduct {
  id: number;
  itemId: string;
  title: string;
  imageUrl: string;
  price: string;          // "73,759" (sale price)
  discountPercent: string; // "44%"
  commission: string;      // "4%"
  soldCount: string;       // "57"
  campaignId: string;      // "Bonus_TMALL"
  affiliateLink: string;
  rawData?: Record<string, unknown>;
}



// ─── Helpers ──────────────────────────────────────────────



const fmtNum = (n: number | undefined | null) =>
  n != null ? Math.round(n).toLocaleString('vi-VN') : '0';

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleString('vi-VN') : 'Chưa sync';

// ─── Component ────────────────────────────────────────────

export default function LazadaAdminPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  // Stats
  const [stats, setStats] = useState<LazadaStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Config
  const [config, setConfig] = useState<LazadaConfig>({ cookie: '', campaigns: [] });
  const [configLoading, setConfigLoading] = useState(true);
  const [cookieInput, setCookieInput] = useState('');
  const [campaignsInput, setCampaignsInput] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [validating, setValidating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [configMsg, setConfigMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Products
  const [products, setProducts] = useState<LazadaProduct[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productsPage, setProductsPage] = useState(1);
  const [productsLimit] = useState(20);
  const [productsLoading, setProductsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    loadStats();
    loadConfig();
    loadProducts(1, '', '');
  }, [isAuthenticated]);

  // ── Data loaders ──────────────────────────────────────

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const res = await api.get('/admin/lazada/stats');
      setStats(res.data.data || res.data);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadConfig = async () => {
    setConfigLoading(true);
    try {
      const res = await api.get('/admin/lazada/config');
      const data: LazadaConfig = res.data.data || res.data;
      setConfig(data);
      setCookieInput(data.cookie || '');
      setCampaignsInput(
        data.campaigns?.map((c: { activityId: string; productGroupId?: string; name: string }) => `${c.activityId}:${c.productGroupId || ''}:${c.name}`).join('\n') || ''
      );
    } catch {
      // ignore
    } finally {
      setConfigLoading(false);
    }
  };

  const loadProducts = async (page: number, search: string, campaign: string) => {
    setProductsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(productsLimit),
        ...(search ? { search } : {}),
        ...(campaign ? { campaign } : {}),
      });
      const res = await api.get(`/lazada/products?${params.toString()}`);
      const data = res.data.data || res.data;
      setProducts(data.products || data.data || []);
      setProductsTotal(data.total || 0);
    } catch {
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  // ── Actions ───────────────────────────────────────────

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setConfigMsg(null);
    try {
      const campaigns = campaignsInput
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const parts = line.split(':');
          return { activityId: parts[0]?.trim() || '', productGroupId: parts[1]?.trim() || '', name: parts[2]?.trim() || parts[0]?.trim() || '' };
        })
        .filter(c => c.activityId);

      await api.post('/admin/lazada/config', { cookie: cookieInput.trim(), campaigns });
      setConfigMsg({ type: 'success', text: 'Lưu cấu hình thành công!' });
      loadConfig();
      loadStats();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi lưu cấu hình';
      setConfigMsg({ type: 'error', text: msg });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    setConfigMsg(null);
    try {
      const res = await api.post('/admin/lazada/validate');
      const valid = res.data?.success ?? res.data?.data?.valid ?? res.data?.valid;
      setConfigMsg({
        type: valid ? 'success' : 'error',
        text: valid ? 'Cookie hợp lệ!' : (res.data?.message || 'Cookie không hợp lệ hoặc đã hết hạn.'),
      });
      loadStats();
    } catch {
      setConfigMsg({ type: 'error', text: 'Không thể kiểm tra cookie.' });
    } finally {
      setValidating(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setConfigMsg(null);
    try {
      await api.post('/admin/lazada/sync');
      setConfigMsg({ type: 'success', text: 'Đã bắt đầu đồng bộ sản phẩm!' });
      setTimeout(() => { loadStats(); loadProducts(productsPage, searchQuery, campaignFilter); }, 2000);
    } catch {
      setConfigMsg({ type: 'error', text: 'Lỗi khi sync sản phẩm.' });
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyLink = (product: LazadaProduct) => {
    if (product.affiliateLink) {
      navigator.clipboard.writeText(product.affiliateLink);
      setCopiedId(product.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleSearch = () => {
    setSearchQuery(searchInput);
    setProductsPage(1);
    loadProducts(1, searchInput, campaignFilter);
  };

  const handleCampaignFilter = (campaign: string) => {
    setCampaignFilter(campaign);
    setProductsPage(1);
    loadProducts(1, searchQuery, campaign);
  };

  const handlePageChange = (page: number) => {
    setProductsPage(page);
    loadProducts(page, searchQuery, campaignFilter);
  };

  const totalPages = Math.ceil(productsTotal / productsLimit);

  // ── Render ────────────────────────────────────────────

  const cookieStatusBadge = () => {
    if (!stats) return null;
    if (stats.cookieStatus === 'valid') return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
        <CheckCircle className="w-3 h-3" /> Hợp lệ
      </span>
    );
    if (stats.cookieStatus === 'invalid') return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
        <XCircle className="w-3 h-3" /> Không hợp lệ
      </span>
    );
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
        <Cookie className="w-3 h-3" /> Chưa kiểm tra
      </span>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* ── Header ── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-blue-600" />
              Lazada Affiliate
            </h1>
            <p className="text-gray-400 text-xs mt-1">Quản lý sản phẩm affiliate Lazada qua AccessTrade</p>
          </div>
          <button
            onClick={() => { loadStats(); loadProducts(productsPage, searchQuery, campaignFilter); }}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
        </div>

        {/* ── Stats Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase font-medium">Tổng sản phẩm</p>
                <p className="text-xl font-bold text-gray-900">{statsLoading ? '—' : fmtNum(stats?.totalProducts)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <List className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase font-medium">Campaigns</p>
                <p className="text-xl font-bold text-gray-900">{statsLoading ? '—' : fmtNum(stats?.campaignCount)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase font-medium">Lần sync cuối</p>
                <p className="text-sm font-semibold text-gray-700 mt-0.5">{statsLoading ? '—' : fmtDate(stats?.lastSyncedAt ?? null)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Cookie className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 uppercase font-medium">Cookie status</p>
                <div className="mt-1">{statsLoading ? <span className="text-gray-400 text-xs">—</span> : cookieStatusBadge()}</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Config Section ── */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
            <h2 className="text-sm font-semibold text-gray-800">Cấu hình AccessTrade Cookie</h2>
            <p className="text-xs text-gray-400 mt-0.5">Paste cookie từ trình duyệt khi đăng nhập Lazada affiliate</p>
          </div>

          {configMsg && (
            <div className={`mx-5 mt-4 flex items-start gap-2 p-3 rounded-lg text-sm ${
              configMsg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {configMsg.type === 'success'
                ? <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                : <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              }
              {configMsg.text}
            </div>
          )}

          <div className="p-5 space-y-4">
            {/* Cookie textarea */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Cookie string</label>
              <textarea
                value={cookieInput}
                onChange={e => setCookieInput(e.target.value)}
                placeholder="Paste toàn bộ cookie từ browser (chuỗi key=value; key=value...)"
                rows={4}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs font-mono text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              />
            </div>

            {/* Campaigns textarea */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">
                Campaigns (mỗi dòng: <code className="bg-gray-100 px-1 rounded">activityId:productGroupId:Tên</code>)
              </label>
              <textarea
                value={campaignsInput}
                onChange={e => setCampaignsInput(e.target.value)}
                placeholder={`Ví dụ:\n123456|Bonus_TMALL\n789012|Tro_Gia\n345678|Ban_Chay`}
                rows={5}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs font-mono text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleSaveConfig}
                disabled={savingConfig}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {savingConfig
                  ? <RefreshCw className="w-4 h-4 animate-spin" />
                  : <Save className="w-4 h-4" />
                }
                Lưu cấu hình
              </button>

              <button
                onClick={handleValidate}
                disabled={validating}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                {validating
                  ? <RefreshCw className="w-4 h-4 animate-spin" />
                  : <CheckCircle className="w-4 h-4 text-green-600" />
                }
                Kiểm tra cookie
              </button>

              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors"
              >
                {syncing
                  ? <RefreshCw className="w-4 h-4 animate-spin" />
                  : <RefreshCw className="w-4 h-4" />
                }
                Sync sản phẩm
              </button>
            </div>
          </div>
        </div>

        {/* ── Campaigns Table ── */}
        {!configLoading && config.campaigns?.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-sm font-semibold text-gray-800">Danh sách Campaigns ({config.campaigns.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-[11px] text-gray-500 uppercase">
                    <th className="px-4 py-3">Activity ID</th>
                    <th className="px-4 py-3">Tên Campaign</th>
                    <th className="px-4 py-3">Mô tả</th>
                  </tr>
                </thead>
                <tbody>
                  {config.campaigns.map((c, i) => (
                    <tr key={i} className="border-t border-gray-50 hover:bg-blue-50/30">
                      <td className="px-4 py-3">
                        <code className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">{c.activityId}</code>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">{c.name}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs">{c.description || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Products Table ── */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-gray-800">
                Sản phẩm Lazada
                {productsTotal > 0 && (
                  <span className="ml-2 text-gray-400 font-normal text-xs">({fmtNum(productsTotal)} sản phẩm)</span>
                )}
              </h2>

              <div className="flex flex-wrap gap-2">
                {/* Campaign filter */}
                <select
                  value={campaignFilter}
                  onChange={e => handleCampaignFilter(e.target.value)}
                  className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">Tất cả campaign</option>
                  {config.campaigns.map(c => (
                    <option key={c.activityId} value={c.activityId}>{c.name}</option>
                  ))}
                </select>

                {/* Search */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={searchInput}
                    onChange={e => setSearchInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                    placeholder="Tìm tên sản phẩm..."
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none w-48"
                  />
                  <button
                    onClick={handleSearch}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {productsLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">Chưa có sản phẩm. Hãy sync để lấy dữ liệu.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 text-left text-[10px] text-gray-500 uppercase">
                    <th className="px-4 py-3">Ảnh</th>
                    <th className="px-4 py-3">Tên sản phẩm</th>
                    <th className="px-4 py-3">Giá gốc</th>
                    <th className="px-4 py-3">Giá KM</th>
                    <th className="px-4 py-3">Giảm</th>
                    <th className="px-4 py-3">Hoa hồng</th>
                    <th className="px-4 py-3">Đã bán</th>
                    <th className="px-4 py-3">Campaign</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} className="border-t border-gray-50 hover:bg-blue-50/20">
                      <td className="px-4 py-3">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            className="w-12 h-12 object-cover rounded-lg border border-gray-100"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                            <Package className="w-5 h-5 text-gray-300" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-[220px]">
                        <p className="font-medium text-gray-800 line-clamp-2 text-xs leading-relaxed">{p.title}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-400 line-through whitespace-nowrap">{(p.rawData?.formatOriginalPrice as string) || '—'}</td>
                      <td className="px-4 py-3 font-bold text-blue-600 whitespace-nowrap">{p.price || '—'}</td>
                      <td className="px-4 py-3">
                        {p.discountPercent && (
                          <span className="bg-red-100 text-red-600 px-1.5 py-0.5 rounded text-[10px] font-bold">
                            -{p.discountPercent}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {p.commission && (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            parseInt(p.commission) >= 10
                              ? 'bg-green-100 text-green-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}>
                            {p.commission}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{p.soldCount || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-[10px] font-medium">
                          {p.campaignId || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleCopyLink(p)}
                          disabled={!p.affiliateLink}
                          title="Copy affiliate link"
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            copiedId === p.id
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-700'
                          } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          {copiedId === p.id ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedId === p.id ? 'Copied!' : 'Copy link'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-400">
                Trang {productsPage} / {totalPages} — {fmtNum(productsTotal)} sản phẩm
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handlePageChange(productsPage - 1)}
                  disabled={productsPage === 1}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = Math.max(1, Math.min(productsPage - 2, totalPages - 4)) + i;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                        page === productsPage
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  onClick={() => handlePageChange(productsPage + 1)}
                  disabled={productsPage === totalPages}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </AdminLayout>
  );
}
