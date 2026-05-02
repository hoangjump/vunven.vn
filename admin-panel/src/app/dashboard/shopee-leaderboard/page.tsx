'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';

interface Product {
  id: number;
  itemId: string;
  shopId: string;
  rankPosition: number;
  name: string;
  brand?: string;
  price?: number;
  discountPercent: number;
  soldPeriod: number;
  commissionSeller?: string;
  commissionSellerPct?: number;
  commissionDefault?: string;
  ratingStar?: number;
  shopName?: string;
  shopLocation?: string;
  shopIsOfficial: boolean;
  isFlashSale: boolean;
  hasFreeShipping: boolean;
  hasVideo: boolean;
  isFreeSample: boolean;
  estRevenue: number;
  affiliateLink?: string;
}

interface Snapshot {
  id: string;
  leaderboardType: string;
  timeWindow: string;
  channel: string;
  categoryId?: string;
  categoryName?: string;
  totalOffers: number;
  analytics?: Record<string, number>;
  crawledAt: string;
}

const CATEGORIES = [
  { id: '', name: 'Tất cả' },
  { id: '100017', name: 'Thời Trang Nữ' }, { id: '100011', name: 'Thời Trang Nam' },
  { id: '100630', name: 'Sắc Đẹp' }, { id: '100001', name: 'Sức Khỏe' },
  { id: '100629', name: 'Bách Hóa Online' }, { id: '100636', name: 'Giặt Giũ & Nhà Cửa' },
  { id: '100633', name: 'TT Trẻ Em' }, { id: '100631', name: 'Thú Cưng' },
  { id: '100013', name: 'ĐT & Phụ Kiện' }, { id: '100010', name: 'Điện Gia Dụng' },
  { id: '100535', name: 'Điện Tử' }, { id: '100637', name: 'Thể Thao' },
  { id: '100643', name: 'Nhà Sách' }, { id: '100644', name: 'Laptop' },
  { id: '100532', name: 'Giày Nữ' }, { id: '100012', name: 'Giày Nam' },
  { id: '100016', name: 'Túi Ví Nữ' }, { id: '100534', name: 'Đồng Hồ' },
  { id: '100632', name: 'Đồ Chơi' }, { id: '100640', name: 'Xe cộ' },
  { id: '100642', name: 'Voucher' },
];

const COLORS = ['#ee4d2d', '#4fc3f7', '#66bb6a', '#ff9800', '#7c4dff', '#e91e63', '#00bcd4', '#8bc34a', '#ff5722', '#9c27b0'];

const fmtPrice = (p: number | undefined | null) => p ? Math.round(p).toLocaleString('vi-VN') + '₫' : '-';
const fmtNum = (n: number | undefined | null) => n ? Math.round(n).toLocaleString('vi-VN') : '0';

export default function ShopeeLeaderboardPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  // Filters
  const [lbType, setLbType] = useState('BestSelling');
  const [channel, setChannel] = useState('All');
  const [category, setCategory] = useState('');
  const [timeWindow, setTimeWindow] = useState('30Day');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);

  // Search
  const [search, setSearch] = useState('');

  // Data
  const [loading, setLoading] = useState(true);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState('');

  // Sort
  const [sortBy, setSortBy] = useState('rankPosition');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    loadSnapshots();
  }, [isAuthenticated]);

  const loadSnapshots = async () => {
    setLoading(true);
    try {
      const res = await api.get('/shopee-leaderboard/history?limit=1200');
      const data: Snapshot[] = res.data.data || [];
      setSnapshots(data);
      if (data.length > 0) {
        setSelectedSnapshotId(data[0].id);
        loadProducts(data[0].id);
      }
    } catch { /* ignore */ } finally {
      setLoading(false);
    }
  };

  const loadProducts = async (snapshotId: string) => {
    try {
      const res = await api.get(`/shopee-leaderboard/products?snapshotId=${snapshotId}&limit=100&sortBy=${sortBy}&sortOrder=${sortOrder}`);
      setProducts(res.data.data?.data || []);
    } catch { /* ignore */ }
  };

  const matchesFilter = (s: Snapshot) => {
    // DB stores: leaderboardType="BestSelling", timeWindow="Daily", channel="Video", categoryId="100630"
    const sDate = s.crawledAt.split('T')[0];
    const sCat = s.categoryId || '0';
    const filterCat = category || '0';
    return s.leaderboardType === lbType
      && s.timeWindow === timeWindow
      && s.channel === channel
      && sDate >= dateFrom && sDate <= dateTo
      && filterCat === sCat;
  };

  const handleSearch = () => {
    const matches = snapshots.filter(matchesFilter);
    if (matches.length > 0) {
      setSelectedSnapshotId(matches[0].id);
      loadProducts(matches[0].id);
    } else {
      setSelectedSnapshotId('');
      setProducts([]);
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('DESC');
    }
  };

  useEffect(() => {
    if (selectedSnapshotId) loadProducts(selectedSnapshotId);
  }, [sortBy, sortOrder]);

  // Auto-filter when any filter changes
  useEffect(() => {
    if (snapshots.length > 0) handleSearch();
  }, [lbType, channel, category, timeWindow, dateFrom, dateTo]);

  // Filtered snapshots by ALL filters
  const filteredSnapshots = snapshots.filter(matchesFilter);

  const currentSnapshot = snapshots.find(s => s.id === selectedSnapshotId);
  const analytics = (currentSnapshot?.analytics || {}) as Record<string, number>;

  // Search filter
  const searchLower = search.toLowerCase();
  const filteredProducts = search
    ? products.filter(p =>
        (p.name || '').toLowerCase().includes(searchLower) ||
        (p.shopName || '').toLowerCase().includes(searchLower) ||
        (p.brand || '').toLowerCase().includes(searchLower) ||
        (p.shopLocation || '').toLowerCase().includes(searchLower) ||
        (p.itemId || '').includes(search) ||
        (p.shopId || '').includes(search)
      )
    : products;

  // Distributions
  const commDist: Record<string, number> = {};
  const priceDist: Record<string, number> = { '0-50k': 0, '50-100k': 0, '100-300k': 0, '300k-1tr': 0, '>1tr': 0 };
  const locDist: Record<string, number> = {};
  products.forEach(p => {
    commDist[p.commissionSeller || 'N/A'] = (commDist[p.commissionSeller || 'N/A'] || 0) + 1;
    const pr = p.price || 0;
    if (pr <= 50000) priceDist['0-50k']++; else if (pr <= 100000) priceDist['50-100k']++; else if (pr <= 300000) priceDist['100-300k']++; else if (pr <= 1000000) priceDist['300k-1tr']++; else priceDist['>1tr']++;
    locDist[p.shopLocation || 'Khác'] = (locDist[p.shopLocation || 'Khác'] || 0) + 1;
  });

  const SortIcon = ({ field }: { field: string }) => (
    <span className="ml-1 text-[10px]">{sortBy === field ? (sortOrder === 'ASC' ? '▲' : '▼') : '↕'}</span>
  );

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Shopee Leaderboard</h1>
        <p className="text-gray-400 text-xs mt-1">Nghiên cứu thị trường affiliate Shopee — {snapshots.length} snapshots</p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <p className="text-xs font-semibold text-blue-600">Bộ lọc</p>

        {/* Row 1: Type + Channel */}
        <div className="flex flex-wrap gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1.5 font-medium">Loại danh sách:</p>
            <div className="flex gap-2">
              {[{ v: 'BestSelling', l: 'Bán chạy' }, { v: 'Trending', l: 'Thịnh hành' }].map(t => (
                <label key={t.v} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="lbType" value={t.v} checked={lbType === t.v} onChange={() => setLbType(t.v)} className="accent-orange-500" />
                  <span className="text-sm">{t.l}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1.5 font-medium">Kênh:</p>
            <div className="flex gap-2">
              {[{ v: 'All', l: 'Tất cả' }, { v: 'Live', l: 'Shopee Live' }, { v: 'Video', l: 'Video' }, { v: 'Social', l: 'Mạng xã hội' }].map(c => (
                <label key={c.v} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="channel" value={c.v} checked={channel === c.v} onChange={() => setChannel(c.v)} className="accent-blue-500" />
                  <span className="text-sm">{c.l}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Category */}
        <div>
          <p className="text-xs text-gray-500 mb-1.5 font-medium">Danh mục:</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(c => (
              <label key={c.id} className={`px-2.5 py-1 rounded-full text-xs cursor-pointer border transition-all ${
                category === c.id ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'
              }`}>
                <input type="radio" name="cat" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} className="hidden" />
                {c.name}
              </label>
            ))}
          </div>
        </div>

        {/* Row 3: Time + Date range */}
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1.5 font-medium">Thời gian:</p>
            <div className="flex gap-2">
              {[{ v: 'Daily', l: 'Hôm nay' }, { v: '7Day', l: '7 ngày' }, { v: '30Day', l: '30 ngày' }].map(t => (
                <label key={t.v} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="tw" value={t.v} checked={timeWindow === t.v} onChange={() => setTimeWindow(t.v)} className="accent-orange-500" />
                  <span className="text-sm">{t.l}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1.5 font-medium">Từ ngày:</p>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1.5 font-medium">Đến ngày:</p>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm" />
            </div>
          </div>
          <button onClick={handleSearch} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            Tìm kiếm
          </button>
        </div>
      </div>

      {/* Snapshot Selector */}
      <div className="flex items-center gap-3 flex-wrap">
        <p className="text-xs text-gray-500 font-medium">Snapshots trong khoảng:</p>
        <div className="flex gap-1.5 flex-wrap">
          {filteredSnapshots.map(s => {
            const type = s.leaderboardType.includes('BestSelling') ? '🔥' : '📈';
            const tw = s.timeWindow.replace('LeaderBoardTimeWindow', '');
            const time = new Date(s.crawledAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
            return (
              <button
                key={s.id}
                onClick={() => { setSelectedSnapshotId(s.id); loadProducts(s.id); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                  selectedSnapshotId === s.id ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'
                }`}
              >
                {type} {tw} — {s.totalOffers}SP — {time}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {[
          { l: 'Tổng SP', v: fmtNum(analytics.totalProducts || currentSnapshot?.totalOffers) },
          { l: 'Bán trong kỳ', v: fmtNum(analytics.totalSold) },
          { l: 'Giá TB', v: fmtPrice(analytics.avgPrice) },
          { l: 'HH TB', v: `${analytics.avgCommission || 0}%` },
          { l: 'Mall', v: String(analytics.officialShops || 0) },
          { l: 'Est Revenue', v: fmtPrice(analytics.totalEstRevenue) },
        ].map((k, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-200 p-3">
            <p className="text-[10px] text-gray-400 uppercase">{k.l}</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">{k.v}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Phân bố HH Seller</h4>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={Object.entries(commDist).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, v]) => ({ name: n, value: v }))}>
              <XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 9 }} /><Tooltip />
              <Bar dataKey="value" fill="#ee4d2d" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Phân bố Giá</h4>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={Object.entries(priceDist).map(([n, v]) => ({ name: n, value: v }))}>
              <XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 9 }} /><Tooltip />
              <Bar dataKey="value" fill="#4fc3f7" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Khu vực</h4>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={Object.entries(locDist).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => ({ name: n, value: v }))} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {Object.keys(locDist).slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <h3 className="font-semibold text-gray-900 text-sm whitespace-nowrap">Sản phẩm ({filteredProducts.length}{search ? `/${products.length}` : ''})</h3>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm tên SP, shop, brand, khu vực..."
            className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600 text-sm">Xóa</button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 text-left text-[10px] text-gray-500 uppercase">
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('rankPosition')}>#<SortIcon field="rankPosition" /></th>
                <th className="p-2.5">Sản phẩm</th>
                <th className="p-2.5">Shop</th>
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('price')}>Giá<SortIcon field="price" /></th>
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('soldPeriod')}>Bán kỳ<SortIcon field="soldPeriod" /></th>
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('commissionSellerPct')}>HH Seller<SortIcon field="commissionSellerPct" /></th>
                <th className="p-2.5">HH MĐ</th>
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('ratingStar')}>Rating<SortIcon field="ratingStar" /></th>
                <th className="p-2.5">Vùng</th>
                <th className="p-2.5">Tags</th>
                <th className="p-2.5 cursor-pointer" onClick={() => handleSort('estRevenue')}>Revenue<SortIcon field="estRevenue" /></th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-orange-50/30">
                  <td className="p-2.5 text-gray-400 font-medium">{p.rankPosition}</td>
                  <td className="p-2.5 max-w-[220px]">
                    <div className="font-medium text-gray-900 truncate text-xs">{p.name}</div>
                    {p.brand && <div className="text-[10px] text-gray-400">{p.brand}</div>}
                  </td>
                  <td className="p-2.5 whitespace-nowrap text-xs">
                    {p.shopName || '-'}
                    {p.shopIsOfficial && <span className="ml-1 bg-orange-100 text-orange-700 text-[8px] px-1 rounded">Mall</span>}
                  </td>
                  <td className="p-2.5 text-orange-600 font-semibold whitespace-nowrap">{fmtPrice(p.price)}</td>
                  <td className="p-2.5 font-bold">{fmtNum(p.soldPeriod)}</td>
                  <td className="p-2.5"><span className="bg-orange-50 text-orange-700 px-1.5 py-0.5 rounded text-[10px] font-semibold">{p.commissionSeller || '-'}</span></td>
                  <td className="p-2.5"><span className="bg-green-50 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-semibold">{p.commissionDefault || '-'}</span></td>
                  <td className="p-2.5 text-yellow-600">⭐{p.ratingStar ? Number(p.ratingStar).toFixed(1) : '-'}</td>
                  <td className="p-2.5 text-[10px] text-gray-500">{p.shopLocation || '-'}</td>
                  <td className="p-2.5 space-x-0.5">
                    {p.isFlashSale && <span className="inline-block bg-red-50 text-red-500 text-[8px] px-1 rounded">⚡</span>}
                    {p.hasFreeShipping && <span className="inline-block bg-blue-50 text-blue-500 text-[8px] px-1 rounded">🚚</span>}
                    {p.hasVideo && <span className="inline-block bg-purple-50 text-purple-500 text-[8px] px-1 rounded">🎬</span>}
                    {p.isFreeSample && <span className="inline-block bg-teal-50 text-teal-500 text-[8px] px-1 rounded">🎁</span>}
                  </td>
                  <td className="p-2.5 text-purple-600 font-semibold whitespace-nowrap">{fmtPrice(p.estRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length === 0 && <div className="p-8 text-center text-gray-400 text-sm">Chọn snapshot để xem</div>}
      </div>
    </div>
    </AdminLayout>
  );
}
