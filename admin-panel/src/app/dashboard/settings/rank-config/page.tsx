'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import AdminLayout from '@/components/layout/AdminLayout';
import { getApiBaseUrl } from '@/lib/utils';
import { 
  Save, AlertCircle, CheckCircle, Trophy, 
  Percent, Users, RefreshCw, Activity, 
  Star, Award, Crown, Gem, Medal, TrendingUp, BarChart3
} from 'lucide-react';

interface RankConfig {
  id: number;
  code: string;
  nameVi: string;
  nameEn: string;
  minOrders: number;
  cashbackMinPercent: number;
  cashbackMaxPercent: number;
  cashbackWeightLow: number;
  cashbackWeightHigh: number;
  weightFactor: number;
  colorHex: string;
  description: string;
  isActive: boolean;
}

const RANK_ICONS: Record<string, React.ReactNode> = {
  trainee: <Star className="h-5 w-5" />,
  expert: <Medal className="h-5 w-5" />,
  elite: <Award className="h-5 w-5" />,
  champion: <Crown className="h-5 w-5" />,
  master: <Gem className="h-5 w-5" />,
};

// Visual Range Bar Component - Hiển thị rõ khoảng random
const RangeBar = ({ rank, showLabels = false }: { rank: RankConfig; showLabels?: boolean }) => {
  const maxPercent = 50;
  const minPos = (rank.cashbackMinPercent / maxPercent) * 100;
  const maxPos = (rank.cashbackMaxPercent / maxPercent) * 100;
  const weightLowPos = (rank.cashbackWeightLow / maxPercent) * 100;
  const weightHighPos = (rank.cashbackWeightHigh / maxPercent) * 100;
  
  return (
    <div className="relative">
      {/* Main bar */}
      <div className="relative h-10 bg-gray-200 rounded-lg overflow-visible">
        {/* Scale markers background */}
        <div className="absolute inset-0 flex">
          {[0, 10, 20, 30, 40].map((v) => (
            <div key={v} className="flex-1 border-r border-gray-300 border-dashed" />
          ))}
        </div>
        
        {/* Full range bar (lighter - 30% chance) */}
        <div
          className="absolute top-1 bottom-1 rounded opacity-40 flex items-center justify-center"
          style={{
            left: `${minPos}%`,
            width: `${maxPos - minPos}%`,
            backgroundColor: rank.colorHex,
          }}
        >
          {!showLabels && (
            <span className="text-[10px] text-gray-700 font-medium whitespace-nowrap">
              30% cơ hội
            </span>
          )}
        </div>
        
        {/* Weighted range bar (darker - 70% chance) */}
        <div
          className="absolute top-1 bottom-1 rounded flex items-center justify-center shadow-sm"
          style={{
            left: `${weightLowPos}%`,
            width: `${weightHighPos - weightLowPos}%`,
            backgroundColor: rank.colorHex,
          }}
        >
          <span className="text-[11px] text-white font-bold drop-shadow whitespace-nowrap">
            {Math.round(rank.weightFactor * 100)}% cơ hội
          </span>
        </div>
        
        {/* Min/Max markers with labels */}
        <div
          className="absolute top-0 h-full w-0.5 bg-gray-800"
          style={{ left: `${minPos}%` }}
        >
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-gray-700 whitespace-nowrap">
            {rank.cashbackMinPercent}%
          </div>
        </div>
        <div
          className="absolute top-0 h-full w-0.5 bg-gray-800"
          style={{ left: `${maxPos}%` }}
        >
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-gray-700 whitespace-nowrap">
            {rank.cashbackMaxPercent}%
          </div>
        </div>
        
        {/* Weighted markers */}
        <div
          className="absolute top-0 h-full w-0.5 bg-white/50"
          style={{ left: `${weightLowPos}%` }}
        >
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] text-gray-500 whitespace-nowrap">
            {rank.cashbackWeightLow}%
          </div>
        </div>
        <div
          className="absolute top-0 h-full w-0.5 bg-white/50"
          style={{ left: `${weightHighPos}%` }}
        >
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] text-gray-500 whitespace-nowrap">
            {rank.cashbackWeightHigh}%
          </div>
        </div>
      </div>
      
      {/* Scale labels */}
      <div className="flex justify-between mt-6 text-[9px] text-gray-400 px-1">
        <span>0%</span>
        <span>10%</span>
        <span>20%</span>
        <span>30%</span>
        <span>40%</span>
        <span>50%</span>
      </div>
    </div>
  );
};

// Overview Chart Component
const OverviewChart = ({ ranks }: { ranks: RankConfig[] }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold text-lg text-gray-900 mb-2 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-blue-500" />
        Tổng quan phân bố Cashback theo Rank
      </h3>
      <p className="text-sm text-gray-500 mb-6">
        Thanh đậm = Khoảng ưu tiên (70% xác suất) | Thanh nhạt = Khoảng đầy đủ (30% xác suất)
      </p>
      
      <div className="space-y-8">
        {ranks.map((rank) => (
          <div key={rank.id}>
            <div className="flex items-center gap-3 mb-2">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: rank.colorHex }}
              />
              <span className="font-medium text-gray-800">{rank.nameVi}</span>
              <span className="text-xs text-gray-400">({rank.code})</span>
              <span className="ml-auto text-sm font-semibold" style={{ color: rank.colorHex }}>
                {rank.cashbackMinPercent}% → {rank.cashbackMaxPercent}%
              </span>
            </div>
            <RangeBar rank={rank} showLabels />
          </div>
        ))}
      </div>
      
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-700 mb-2">📌 Giải thích:</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <div className="w-6 h-4 rounded" style={{ backgroundColor: '#3B82F6' }} />
            <span>Weighted Range: Xác suất cao ({ranks[0]?.weightFactor ? Math.round(ranks[0].weightFactor * 100) : 70}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-4 rounded opacity-40" style={{ backgroundColor: '#3B82F6' }} />
            <span>Full Range: Xác suất thấp ({ranks[0]?.weightFactor ? 100 - Math.round(ranks[0].weightFactor * 100) : 30}%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Stats Cards Component
const StatsCards = ({ ranks }: { ranks: RankConfig[] }) => {
  const avgMin = ranks.length ? (ranks.reduce((s, r) => s + r.cashbackMinPercent, 0) / ranks.length).toFixed(1) : 0;
  const avgMax = ranks.length ? (ranks.reduce((s, r) => s + r.cashbackMaxPercent, 0) / ranks.length).toFixed(1) : 0;
  const avgWeight = ranks.length ? (ranks.reduce((s, r) => s + r.weightFactor, 0) / ranks.length * 100).toFixed(0) : 0;
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
        <div className="flex items-center gap-2 text-green-600 mb-2">
          <TrendingUp className="h-5 w-5" />
          <span className="text-sm font-medium">TB Cashback Min</span>
        </div>
        <div className="text-2xl font-bold text-green-700">{avgMin}%</div>
      </div>
      
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
        <div className="flex items-center gap-2 text-blue-600 mb-2">
          <TrendingUp className="h-5 w-5" />
          <span className="text-sm font-medium">TB Cashback Max</span>
        </div>
        <div className="text-2xl font-bold text-blue-700">{avgMax}%</div>
      </div>
      
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
        <div className="flex items-center gap-2 text-purple-600 mb-2">
          <Percent className="h-5 w-5" />
          <span className="text-sm font-medium">TB Weight Factor</span>
        </div>
        <div className="text-2xl font-bold text-purple-700">{avgWeight}%</div>
      </div>
      
      <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
        <div className="flex items-center gap-2 text-orange-600 mb-2">
          <Users className="h-5 w-5" />
          <span className="text-sm font-medium">Số Rank</span>
        </div>
        <div className="text-2xl font-bold text-orange-700">{ranks.filter(r => r.isActive).length} / {ranks.length}</div>
      </div>
    </div>
  );
};

export default function RankConfigPage() {
  const apiUrl = getApiBaseUrl();
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [ranks, setRanks] = useState<RankConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Simulation state
  const [simOrders, setSimOrders] = useState<number>(10);
  const [simResults, setSimResults] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else {
      fetchRanks();
    }
  }, [isAuthenticated, router]);

  const fetchRanks = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/admin/rank-config`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch ranks');
      const data = await res.json();
      setRanks(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (rank: RankConfig) => {
    try {
      setSaving(true);
      setError(null);
      
      const res = await fetch(`${apiUrl}/admin/rank-config/${rank.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rank),
      });
      
      if (!res.ok) throw new Error('Failed to update rank');
      
      const updated = await res.json();
      setRanks(ranks.map(r => r.id === updated.id ? updated : r));
      setEditingId(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkUpdate = async () => {
    try {
      setSaving(true);
      setError(null);
      
      const res = await fetch(`${apiUrl}/admin/rank-config/bulk`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(ranks),
      });
      
      if (!res.ok) throw new Error('Failed to update ranks');
      
      await fetchRanks();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSimulate = async () => {
    try {
      setSimulating(true);
      const res = await fetch(
        `${apiUrl}/admin/rank-config/simulate?orders=${simOrders}&samples=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (!res.ok) throw new Error('Failed to simulate');
      const data = await res.json();
      setSimResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSimulating(false);
    }
  };

  const handleRankChange = (id: number, field: keyof RankConfig, value: any) => {
    setRanks(ranks.map(r => {
      if (r.id === id) {
        return { ...r, [field]: value };
      }
      return r;
    }));
  };

  if (!isAuthenticated) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Trophy className="h-8 w-8 text-yellow-500" />
              Cấu hình Rank & hạt gạo thưởng
            </h1>
            <p className="text-gray-500 mt-2">
              Điều chỉnh weighted random cashback theo rank người dùng
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchRanks}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              onClick={handleBulkUpdate}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              Lưu tất cả
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <AlertCircle className="h-5 w-5" />
            {error}
          </div>
        )}
        
        {saved && (
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
            <CheckCircle className="h-5 w-5" />
            Đã lưu thành công!
          </div>
        )}

        {/* Info Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-medium text-blue-900 mb-2">📊 Cách hoạt động của Weighted Random:</h3>
          <ul className="text-sm text-blue-800 space-y-1 ml-4 list-disc">
            <li><strong>Weight Factor</strong>: Xác suất để user được random trong "Weighted Range" (70% = 70% cơ hội)</li>
            <li><strong>Weighted Range</strong>: Khoảng cashback được ưu tiên (thường là khoảng thấp hơn)</li>
            <li><strong>Full Range</strong>: Khoảng cashback đầy đủ (Min - Max %)</li>
            <li>Nếu không trúng weighted range (30% còn lại), user sẽ random trong full range</li>
          </ul>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Stats & Visualization */}
        {!loading && ranks.length > 0 && (
          <>
            <StatsCards ranks={ranks} />
            <OverviewChart ranks={ranks} />
          </>
        )}

        {/* Rank Cards */}
        {!loading && (
          <div className="grid gap-4">
            {ranks.map((rank) => (
              <div
                key={rank.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
              >
                <div 
                  className="flex items-center gap-4 p-4"
                  style={{ borderLeft: `4px solid ${rank.colorHex}` }}
                >
                  <div 
                    className="p-3 rounded-lg"
                    style={{ backgroundColor: rank.colorHex + '20', color: rank.colorHex }}
                  >
                    {RANK_ICONS[rank.code] || <Star className="h-5 w-5" />}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-lg" style={{ color: rank.colorHex }}>
                        {rank.nameVi}
                      </h3>
                      <span className="px-2 py-0.5 text-xs bg-gray-100 rounded-full text-gray-600">
                        {rank.code}
                      </span>
                      {!rank.isActive && (
                        <span className="px-2 py-0.5 text-xs bg-red-100 rounded-full text-red-600">
                          Vô hiệu
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{rank.description}</p>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-900">
                      {rank.cashbackMinPercent}% - {rank.cashbackMaxPercent}%
                    </div>
                    <div className="text-sm text-gray-500">
                      Từ {rank.minOrders} đơn hàng
                    </div>
                  </div>
                </div>
                
                {/* Visual Range Bar - SIMPLE VERSION */}
                <div className="px-4 py-4 border-t border-gray-100">
                  <div className="text-xs text-gray-600 mb-3 font-medium">
                    🎯 Khoảng random cashback:
                  </div>
                  
                  {/* Simple visual bar */}
                  <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden mb-2">
                    {/* Full range - nhạt */}
                    <div
                      className="absolute h-full rounded-full"
                      style={{
                        left: `${(rank.cashbackMinPercent / 50) * 100}%`,
                        width: `${((rank.cashbackMaxPercent - rank.cashbackMinPercent) / 50) * 100}%`,
                        backgroundColor: rank.colorHex,
                        opacity: 0.3,
                      }}
                    />
                    {/* Weighted range - đậm */}
                    <div
                      className="absolute h-full rounded-full flex items-center justify-center"
                      style={{
                        left: `${(rank.cashbackWeightLow / 50) * 100}%`,
                        width: `${((rank.cashbackWeightHigh - rank.cashbackWeightLow) / 50) * 100}%`,
                        backgroundColor: rank.colorHex,
                      }}
                    >
                      <span className="text-white text-[10px] font-bold">
                        {Math.round(rank.weightFactor * 100)}%
                      </span>
                    </div>
                  </div>
                  
                  {/* Labels */}
                  <div className="flex justify-between text-[10px] text-gray-400 mb-3">
                    <span>0%</span>
                    <span>10%</span>
                    <span>20%</span>
                    <span>30%</span>
                    <span>40%</span>
                    <span>50%</span>
                  </div>
                  
                  {/* Legend */}
                  <div className="flex flex-wrap gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: rank.colorHex }}
                      />
                      <span className="text-gray-700">
                        <strong>Weighted:</strong> {rank.cashbackWeightLow}% - {rank.cashbackWeightHigh}% 
                        <span className="text-green-600 ml-1">({Math.round(rank.weightFactor * 100)}% xác suất)</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded opacity-30"
                        style={{ backgroundColor: rank.colorHex }}
                      />
                      <span className="text-gray-700">
                        <strong>Full:</strong> {rank.cashbackMinPercent}% - {rank.cashbackMaxPercent}%
                        <span className="text-orange-600 ml-1">({100 - Math.round(rank.weightFactor * 100)}% xác suất)</span>
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Edit Form */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4 bg-gray-50 border-t">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Số đơn tối thiểu
                    </label>
                    <input
                      type="number"
                      value={rank.minOrders}
                      onChange={(e) => handleRankChange(rank.id, 'minOrders', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Cashback Min (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={rank.cashbackMinPercent}
                      onChange={(e) => handleRankChange(rank.id, 'cashbackMinPercent', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Cashback Max (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={rank.cashbackMaxPercent}
                      onChange={(e) => handleRankChange(rank.id, 'cashbackMaxPercent', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Weighted Low (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={rank.cashbackWeightLow}
                      onChange={(e) => handleRankChange(rank.id, 'cashbackWeightLow', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Weighted High (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={rank.cashbackWeightHigh}
                      onChange={(e) => handleRankChange(rank.id, 'cashbackWeightHigh', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Weight Factor
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      value={rank.weightFactor}
                      onChange={(e) => handleRankChange(rank.id, 'weightFactor', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Simulation Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-semibold text-lg text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-500" />
            Mô phỏng phân bố hạt gạo thưởng
          </h3>
          
          <div className="flex items-end gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Số đơn đã hoàn thành
              </label>
              <input
                type="number"
                value={simOrders}
                onChange={(e) => setSimOrders(parseInt(e.target.value) || 0)}
                className="w-32 px-3 py-2 border rounded-lg"
                min="0"
              />
            </div>
            <button
              onClick={handleSimulate}
              disabled={simulating}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              {simulating ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Activity className="h-4 w-4" />
              )}
              Chạy mô phỏng (1000 mẫu)
            </button>
          </div>
          
          {simResults && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                  <div className="text-sm text-gray-500">Rank</div>
                  <div className="text-lg font-semibold" style={{ color: simResults.rank?.colorHex }}>
                    {simResults.rank?.nameVi}
                  </div>
                </div>
                <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                  <div className="text-sm text-gray-500">Trung bình</div>
                  <div className="text-2xl font-bold text-green-600">
                    {simResults.average?.toFixed(2)}%
                  </div>
                </div>
                <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                  <div className="text-sm text-gray-500">Min / Max thực tế</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {simResults.min?.toFixed(2)}% / {simResults.max?.toFixed(2)}%
                  </div>
                </div>
                <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                  <div className="text-sm text-gray-500">Số mẫu</div>
                  <div className="text-lg font-semibold text-purple-600">
                    {simResults.samples?.toLocaleString()}
                  </div>
                </div>
              </div>
              
              {/* Distribution histogram */}
              {simResults.distribution && (
                <div className="mt-6 bg-white rounded-lg p-4 shadow-sm">
                  <h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Biểu đồ phân bố Cashback (%)
                  </h4>
                  <div className="flex items-end gap-1 h-40">
                    {Object.entries(simResults.distribution)
                      .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
                      .map(([percent, count]: [string, any]) => {
                        const maxCount = Math.max(...Object.values(simResults.distribution) as number[]);
                        const height = (count / maxCount) * 100;
                        const isHighFreq = count > maxCount * 0.5;
                        return (
                          <div
                            key={percent}
                            className="flex-1 flex flex-col items-center group"
                          >
                            <div
                              className="w-full rounded-t transition-all duration-200 group-hover:opacity-80 relative"
                              style={{ 
                                height: `${height}%`, 
                                minHeight: '4px',
                                backgroundColor: simResults.rank?.colorHex || '#3B82F6',
                              }}
                            >
                              {/* Tooltip */}
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap shadow-lg">
                                  <div className="font-bold">{percent}%</div>
                                  <div>{count} lần ({((count/simResults.samples)*100).toFixed(1)}%)</div>
                                </div>
                              </div>
                            </div>
                            <div className="text-[9px] text-gray-400 mt-1 -rotate-45 origin-left">
                              {percent}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                  <div className="text-center text-xs text-gray-500 mt-4">
                    Phần trăm cashback (%)
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
