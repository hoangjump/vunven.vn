'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { getApiBaseUrl } from '@/lib/utils';
import { 
  Save, AlertCircle, CheckCircle, Trophy, 
  RefreshCw, Activity, Star, Award, Crown, Gem, Medal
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

// Visual Range Bar Component
const RangeBar = ({ rank }: { rank: RankConfig }) => {
  const maxScale = 100; // Scale 100% - % commission từ Shopee/AccessTrade chia cho user
  const minPos = (rank.cashbackMinPercent / maxScale) * 100;
  const maxPos = (rank.cashbackMaxPercent / maxScale) * 100;
  const weightLowPos = (rank.cashbackWeightLow / maxScale) * 100;
  const weightHighPos = (rank.cashbackWeightHigh / maxScale) * 100;
  
  return (
    <div className="mt-3">
      {/* Bar container */}
      <div className="relative h-6 bg-gray-200 rounded-full overflow-hidden">
        {/* Full range - nhạt hơn */}
        <div
          className="absolute h-full rounded-full"
          style={{
            left: `${minPos}%`,
            width: `${maxPos - minPos}%`,
            backgroundColor: rank.colorHex,
            opacity: 0.3,
          }}
        />
        {/* Weighted range - đậm */}
        <div
          className="absolute h-full rounded-full flex items-center justify-center"
          style={{
            left: `${weightLowPos}%`,
            width: `${weightHighPos - weightLowPos}%`,
            backgroundColor: rank.colorHex,
          }}
        >
          <span className="text-white text-[10px] font-bold drop-shadow-sm">
            {Math.round(rank.weightFactor * 100)}%
          </span>
        </div>
      </div>
      
      {/* Scale */}
      <div className="flex justify-between text-[9px] text-gray-400 mt-1 px-0.5">
        {[0, 20, 40, 60, 80, 100].map(v => (
          <span key={v}>{v}%</span>
        ))}
      </div>
      
      {/* Legend */}
      <div className="flex gap-4 mt-2 text-[10px]">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded" style={{ backgroundColor: rank.colorHex }} />
          <span><b>Weighted:</b> {rank.cashbackWeightLow}-{rank.cashbackWeightHigh}% <span className="text-green-600">({Math.round(rank.weightFactor * 100)}% xác suất)</span></span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded opacity-30" style={{ backgroundColor: rank.colorHex }} />
          <span><b>Full:</b> {rank.cashbackMinPercent}-{rank.cashbackMaxPercent}% <span className="text-orange-600">({100 - Math.round(rank.weightFactor * 100)}% xác suất)</span></span>
        </div>
      </div>
    </div>
  );
};

export default function RankSettings() {
  const { token } = useAuthStore();
  const [ranks, setRanks] = useState<RankConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Simulation state
  const [simOrders, setSimOrders] = useState<number>(10);
  const apiUrl = getApiBaseUrl();
  const [simResults, setSimResults] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetchRanks();
  }, []);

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

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Trophy className="h-6 w-6 text-yellow-500" />
            Cấu hình Rank & hạt gạo thưởng
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Điều chỉnh weighted random cashback theo rank người dùng
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchRanks}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            onClick={handleBulkUpdate}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {saving ? (
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Lưu tất cả
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}
      
      {saved && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          <CheckCircle className="h-4 w-4" />
          Đã lưu thành công!
        </div>
      )}

      {/* Info Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <h4 className="font-medium text-blue-900 mb-2 text-sm">📊 Cách hoạt động của Weighted Random:</h4>
        <ul className="text-xs text-blue-800 space-y-1 ml-4 list-disc">
          <li><strong>Weight Factor</strong>: Xác suất để user được random trong "Weighted Range" (70% = 70% cơ hội)</li>
          <li><strong>Weighted Range</strong>: Khoảng cashback được ưu tiên (thường là khoảng thấp hơn)</li>
          <li><strong>Full Range</strong>: Khoảng cashback đầy đủ (Min - Max %)</li>
        </ul>
      </div>

      {/* Rank Cards */}
      <div className="grid gap-4">
        {ranks.map((rank) => (
          <div
            key={rank.id}
            className="bg-white rounded-xl border overflow-hidden"
          >
            <div 
              className="flex items-center gap-4 p-4"
              style={{ borderLeft: `4px solid ${rank.colorHex}` }}
            >
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: rank.colorHex + '20', color: rank.colorHex }}
              >
                {RANK_ICONS[rank.code] || <Star className="h-5 w-5" />}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold" style={{ color: rank.colorHex }}>
                    {rank.nameVi}
                  </h3>
                  <span className="px-2 py-0.5 text-xs bg-gray-100 rounded-full text-gray-600">
                    {rank.code}
                  </span>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-xl font-bold text-gray-900">
                  {rank.cashbackMinPercent}% - {rank.cashbackMaxPercent}%
                </div>
                <div className="text-xs text-gray-500">
                  Từ {rank.minOrders} đơn hàng
                </div>
              </div>
            </div>
            
            {/* Visual Range Bar */}
            <div className="px-4 pb-3">
              <div className="text-xs text-gray-600 font-medium mb-1">🎯 Khoảng random cashback:</div>
              <RangeBar rank={rank} />
            </div>
            
            {/* Edit Form */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 p-4 bg-gray-50 border-t">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Số đơn tối thiểu
                </label>
                <input
                  type="number"
                  value={rank.minOrders}
                  onChange={(e) => handleRankChange(rank.id, 'minOrders', parseInt(e.target.value))}
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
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
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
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
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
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
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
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
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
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
                  className="w-full px-2 py-1.5 border rounded-lg text-sm"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Simulation Section */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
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
              className="w-32 px-3 py-2 border rounded-lg text-sm"
              min="0"
            />
          </div>
          <button
            onClick={handleSimulate}
            disabled={simulating}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm"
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
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-sm text-gray-500">Rank</div>
                <div className="font-semibold" style={{ color: simResults.rank?.colorHex }}>
                  {simResults.rank?.nameVi}
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-500">Trung bình</div>
                <div className="font-semibold text-green-600">
                  {simResults.average?.toFixed(2)}%
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-500">Min / Max</div>
                <div className="font-semibold text-gray-900">
                  {simResults.min?.toFixed(2)}% / {simResults.max?.toFixed(2)}%
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-500">Số mẫu</div>
                <div className="font-semibold text-gray-900">
                  {simResults.samples}
                </div>
              </div>
            </div>
            
            {/* Distribution histogram */}
            {simResults.distribution && (
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Phân bố:</h4>
                <div className="flex items-end gap-1 h-20">
                  {Object.entries(simResults.distribution)
                    .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
                    .map(([percent, count]: [string, any]) => {
                      const maxCount = Math.max(...Object.values(simResults.distribution) as number[]);
                      const height = (count / maxCount) * 100;
                      return (
                        <div
                          key={percent}
                          className="flex-1 bg-blue-500 rounded-t relative group"
                          style={{ height: `${height}%`, minHeight: '4px' }}
                        >
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                              {percent}%: {count}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
