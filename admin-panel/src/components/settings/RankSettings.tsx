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

interface SimulationResult {
  rank?: {
    nameVi: string;
    colorHex: string;
  };
  average?: number;
  min?: number;
  max?: number;
  samples: number;
  distribution?: Record<string, number>;
}

const RANK_ICONS: Record<string, React.ReactNode> = {
  trainee: <Star className="h-5 w-5" />,
  expert: <Medal className="h-5 w-5" />,
  elite: <Award className="h-5 w-5" />,
  champion: <Crown className="h-5 w-5" />,
  master: <Gem className="h-5 w-5" />,
};

type RankRangeField =
  | 'cashbackMinPercent'
  | 'cashbackMaxPercent'
  | 'cashbackWeightLow'
  | 'cashbackWeightHigh';

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const roundToStep = (value: number, step = 0.5) =>
  Math.round(value / step) * step;

const formatPercent = (value: number) => value.toFixed(2);

const parseNumberInput = (value: string, fallback: number) => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getClampedRankValue = (
  rank: RankConfig,
  field: RankRangeField,
  rawValue: number,
) => {
  const value = roundToStep(rawValue);

  switch (field) {
    case 'cashbackMinPercent':
      return clamp(value, 0, rank.cashbackWeightLow);
    case 'cashbackWeightLow':
      return clamp(value, rank.cashbackMinPercent, rank.cashbackWeightHigh);
    case 'cashbackWeightHigh':
      return clamp(value, rank.cashbackWeightLow, rank.cashbackMaxPercent);
    case 'cashbackMaxPercent':
      return clamp(value, rank.cashbackWeightHigh, 100);
  }
};

const RangeSlider = ({
  label,
  value,
  color,
  onChange,
}: {
  label: string;
  value: number;
  color: string;
  onChange: (value: number) => void;
}) => (
  <label className="group absolute inset-x-0 top-0 h-10 cursor-pointer">
    <span className="sr-only">{label}</span>
    <input
      type="range"
      min="0"
      max="100"
      step="0.5"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="pointer-events-none absolute inset-x-0 top-0 h-10 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-runnable-track]:h-10 [&::-webkit-slider-runnable-track]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-2.5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md"
      style={{
        accentColor: color,
        WebkitAppearance: 'none',
      }}
    />
    <span
      className="pointer-events-none absolute top-8 -translate-x-1/2 rounded-full bg-gray-900 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
      style={{ left: `${value}%` }}
    >
      {label}: {formatPercent(value)}%
    </span>
  </label>
);

const RankRangeEditor = ({
  rank,
  onRangeChange,
  onFactorChange,
}: {
  rank: RankConfig;
  onRangeChange: (field: RankRangeField, value: number) => void;
  onFactorChange: (value: number) => void;
}) => {
  const minPos = rank.cashbackMinPercent;
  const maxPos = rank.cashbackMaxPercent;
  const weightLowPos = rank.cashbackWeightLow;
  const weightHighPos = rank.cashbackWeightHigh;
  const factorPercent = Math.round(rank.weightFactor * 100);

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-gray-700">Kéo các mốc để chỉnh khoảng cashback</span>
          <span className="rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-700">
            {formatPercent(rank.cashbackMinPercent)}% - {formatPercent(rank.cashbackMaxPercent)}%
          </span>
        </div>
        <div className="relative h-14 rounded-2xl bg-gray-100 px-3 pt-4">
          <div className="relative h-4 rounded-full bg-gray-200">
            <div
              className="absolute top-0 h-4 rounded-full opacity-25"
              style={{
                left: `${minPos}%`,
                width: `${maxPos - minPos}%`,
                backgroundColor: rank.colorHex,
              }}
            />
            <div
              className="absolute top-0 flex h-4 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm"
              style={{
                left: `${weightLowPos}%`,
                width: `${weightHighPos - weightLowPos}%`,
                backgroundColor: rank.colorHex,
              }}
            >
              {factorPercent}%
            </div>
          </div>
          <div className="absolute inset-x-3 top-1">
            <RangeSlider
              label="Min"
              value={rank.cashbackMinPercent}
              color={rank.colorHex}
              onChange={(value) => onRangeChange('cashbackMinPercent', value)}
            />
            <RangeSlider
              label="Weighted Low"
              value={rank.cashbackWeightLow}
              color={rank.colorHex}
              onChange={(value) => onRangeChange('cashbackWeightLow', value)}
            />
            <RangeSlider
              label="Weighted High"
              value={rank.cashbackWeightHigh}
              color={rank.colorHex}
              onChange={(value) => onRangeChange('cashbackWeightHigh', value)}
            />
            <RangeSlider
              label="Max"
              value={rank.cashbackMaxPercent}
              color={rank.colorHex}
              onChange={(value) => onRangeChange('cashbackMaxPercent', value)}
            />
          </div>
        </div>
        <div className="mt-1 flex justify-between px-1 text-[10px] text-gray-400">
          {[0, 20, 40, 60, 80, 100].map((value) => (
            <span key={value}>{value}%</span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-600">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: rank.colorHex }} />
            <span>
              <b>Weighted:</b> {formatPercent(rank.cashbackWeightLow)}-{formatPercent(rank.cashbackWeightHigh)}% ({factorPercent}% xác suất)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded opacity-30" style={{ backgroundColor: rank.colorHex }} />
            <span>
              <b>Full:</b> {formatPercent(rank.cashbackMinPercent)}-{formatPercent(rank.cashbackMaxPercent)}% ({100 - factorPercent}% xác suất)
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-3">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-gray-700">Weight Factor</span>
          <span className="font-semibold" style={{ color: rank.colorHex }}>{factorPercent}% rơi vào Weighted Range</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={factorPercent}
          onChange={(event) => onFactorChange(Number(event.target.value) / 100)}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-blue-600"
          style={{ accentColor: rank.colorHex }}
        />
        <div className="mt-1 flex justify-between text-[10px] text-gray-400">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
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
  const [simOrders, setSimOrders] = useState<number>(10);
  const apiUrl = getApiBaseUrl();
  const [simResults, setSimResults] = useState<SimulationResult | null>(null);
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
      const data = await res.json() as RankConfig[];
      setRanks(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch ranks');
    } finally {
      setLoading(false);
    }
  };

  const validateRanks = () => {
    for (const rank of ranks) {
      const values = [
        rank.minOrders,
        rank.cashbackMinPercent,
        rank.cashbackMaxPercent,
        rank.cashbackWeightLow,
        rank.cashbackWeightHigh,
        rank.weightFactor,
      ];

      if (values.some((value) => Number.isNaN(Number(value)))) {
        return `${rank.nameVi}: có giá trị không hợp lệ`;
      }

      if (rank.minOrders < 0) {
        return `${rank.nameVi}: số đơn tối thiểu không được âm`;
      }

      if (rank.weightFactor < 0 || rank.weightFactor > 1) {
        return `${rank.nameVi}: Weight Factor phải nằm trong khoảng 0 đến 1`;
      }

      if (
        rank.cashbackMinPercent < 0 ||
        rank.cashbackWeightLow < rank.cashbackMinPercent ||
        rank.cashbackWeightHigh < rank.cashbackWeightLow ||
        rank.cashbackMaxPercent < rank.cashbackWeightHigh
      ) {
        return `${rank.nameVi}: range phải theo thứ tự Min ≤ Weighted Low ≤ Weighted High ≤ Max`;
      }
    }

    return null;
  };

  const handleBulkUpdate = async () => {
    const validationError = validateRanks();
    if (validationError) {
      setError(validationError);
      return;
    }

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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update ranks');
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
      const data = await res.json() as SimulationResult;
      setSimResults(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to simulate');
    } finally {
      setSimulating(false);
    }
  };

  const updateRank = (id: number, updater: (rank: RankConfig) => RankConfig) => {
    setRanks((currentRanks) => currentRanks.map((rank) => {
      if (rank.id !== id) {
        return rank;
      }
      return updater(rank);
    }));
  };

  const handleRankChange = (id: number, field: keyof RankConfig, value: number) => {
    updateRank(id, (rank) => ({ ...rank, [field]: value }));
  };

  const handleRangeChange = (id: number, field: RankRangeField, rawValue: number) => {
    updateRank(id, (rank) => ({
      ...rank,
      [field]: getClampedRankValue(rank, field, rawValue),
    }));
  };

  const handleFactorChange = (id: number, rawValue: number) => {
    handleRankChange(id, 'weightFactor', clamp(roundToStep(rawValue, 0.05), 0, 1));
  };

  const handleMinOrdersChange = (id: number, rawValue: number) => {
    handleRankChange(id, 'minOrders', Math.max(0, Math.floor(rawValue)));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <Trophy className="h-6 w-6 text-yellow-500" />
            Cấu hình Rank cashback
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Kéo trực tiếp các mốc weighted random cashback theo rank người dùng
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchRanks}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            onClick={handleBulkUpdate}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Lưu tất cả
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle className="h-4 w-4" />
          Đã lưu thành công!
        </div>
      )}

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
        <h4 className="mb-2 text-sm font-medium text-blue-900">Cách hoạt động của Weighted Random:</h4>
        <ul className="ml-4 list-disc space-y-1 text-xs text-blue-800">
          <li><strong>Weight Factor</strong>: Xác suất random trong Weighted Range (0.7 = 70% cơ hội)</li>
          <li><strong>Weighted Range</strong>: Khoảng cashback ưu tiên, thường thấp hơn để giữ biên lợi nhuận</li>
          <li><strong>Full Range</strong>: Random trong toàn bộ Min - Max, không chỉ phần cao hơn Weighted Range</li>
        </ul>
      </div>

      <div className="grid gap-4">
        {ranks.map((rank) => (
          <div
            key={rank.id}
            className="overflow-hidden rounded-xl border bg-white"
          >
            <div
              className="flex items-center gap-4 p-4"
              style={{ borderLeft: `4px solid ${rank.colorHex}` }}
            >
              <div
                className="rounded-lg p-2"
                style={{ backgroundColor: rank.colorHex + '20', color: rank.colorHex }}
              >
                {RANK_ICONS[rank.code] || <Star className="h-5 w-5" />}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold" style={{ color: rank.colorHex }}>
                    {rank.nameVi}
                  </h3>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {rank.code}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xl font-bold text-gray-900">
                  {formatPercent(rank.cashbackMinPercent)}% - {formatPercent(rank.cashbackMaxPercent)}%
                </div>
                <div className="text-xs text-gray-500">
                  Từ {rank.minOrders} đơn hàng
                </div>
              </div>
            </div>

            <div className="px-4 pb-4">
              <RankRangeEditor
                rank={rank}
                onRangeChange={(field, value) => handleRangeChange(rank.id, field, value)}
                onFactorChange={(value) => handleFactorChange(rank.id, value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 border-t bg-gray-50 p-4 md:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Số đơn tối thiểu
                </label>
                <input
                  type="number"
                  min="0"
                  value={rank.minOrders}
                  onChange={(event) => handleMinOrdersChange(rank.id, parseNumberInput(event.target.value, rank.minOrders))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Cashback Min (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={rank.cashbackWeightLow}
                  value={rank.cashbackMinPercent}
                  onChange={(event) => handleRangeChange(rank.id, 'cashbackMinPercent', parseNumberInput(event.target.value, rank.cashbackMinPercent))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Cashback Max (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={rank.cashbackWeightHigh}
                  max="100"
                  value={rank.cashbackMaxPercent}
                  onChange={(event) => handleRangeChange(rank.id, 'cashbackMaxPercent', parseNumberInput(event.target.value, rank.cashbackMaxPercent))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Weighted Low (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={rank.cashbackMinPercent}
                  max={rank.cashbackWeightHigh}
                  value={rank.cashbackWeightLow}
                  onChange={(event) => handleRangeChange(rank.id, 'cashbackWeightLow', parseNumberInput(event.target.value, rank.cashbackWeightLow))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Weighted High (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={rank.cashbackWeightLow}
                  max={rank.cashbackMaxPercent}
                  value={rank.cashbackWeightHigh}
                  onChange={(event) => handleRangeChange(rank.id, 'cashbackWeightHigh', parseNumberInput(event.target.value, rank.cashbackWeightHigh))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">
                  Weight Factor
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={rank.weightFactor}
                  onChange={(event) => handleFactorChange(rank.id, parseNumberInput(event.target.value, rank.weightFactor))}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-white p-5">
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
          <Activity className="h-5 w-5 text-purple-500" />
          Mô phỏng phân bố % cashback
        </h3>

        <div className="flex items-end gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Số đơn đã hoàn thành
            </label>
            <input
              type="number"
              value={simOrders}
              onChange={(event) => setSimOrders(parseInt(event.target.value) || 0)}
              className="w-32 rounded-lg border px-3 py-2 text-sm"
              min="0"
            />
          </div>
          <button
            onClick={handleSimulate}
            disabled={simulating}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {simulating ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Activity className="h-4 w-4" />
            )}
            Chạy mô phỏng (1000 mẫu)
          </button>
        </div>

        {simResults && (
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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

            {simResults.distribution && (
              <div className="mt-4">
                <h4 className="mb-2 text-sm font-medium text-gray-700">Phân bố:</h4>
                <div className="flex h-20 items-end gap-1">
                  {Object.entries(simResults.distribution)
                    .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
                    .map(([percent, count]) => {
                      const maxCount = Math.max(...Object.values(simResults.distribution || {}));
                      const height = (count / maxCount) * 100;
                      return (
                        <div
                          key={percent}
                          className="group relative flex-1 rounded-t bg-blue-500"
                          style={{ height: `${height}%`, minHeight: '4px' }}
                        >
                          <div className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 opacity-0 transition-opacity group-hover:opacity-100">
                            <div className="whitespace-nowrap rounded bg-gray-800 px-2 py-1 text-xs text-white">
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
