'use client';

import { useEffect, useState } from 'react';
import { Trophy, Medal, Crown } from 'lucide-react';
import { eventsApi, type LeaderboardEntry } from '@/lib/events-api';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [period, setPeriod] = useState<string>('week');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    eventsApi.getLeaderboard({ period, limit: 50 }).then((data) => {
      setEntries(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [period]);

  const getRankIcon = (index: number) => {
    if (index === 0) return <Crown className="w-6 h-6 text-yellow-500" />;
    if (index === 1) return <Medal className="w-6 h-6 text-gray-400" />;
    if (index === 2) return <Medal className="w-6 h-6 text-amber-600" />;
    return <span className="w-6 h-6 text-center text-gray-400 font-bold">{index + 1}</span>;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <Trophy className="w-8 h-8 text-accent" />
        Bảng xếp hạng
      </h1>

      {/* Period filter */}
      <div className="flex gap-2">
        {[
          { key: 'today', label: 'Hôm nay' },
          { key: 'week', label: 'Tuần này' },
          { key: 'month', label: 'Tháng này' },
          { key: 'all', label: 'Tất cả' },
        ].map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              period === p.key
                ? 'bg-primary-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Leaderboard list */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Đang tải...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Chưa có dữ liệu</div>
        ) : (
          entries.map((entry, index) => (
            <div
              key={entry.userId}
              className={`flex items-center gap-4 px-6 py-4 border-b border-gray-50 last:border-0 ${
                index < 3 ? 'bg-gradient-to-r from-yellow-50 to-transparent' : ''
              }`}
            >
              <div className="w-8 flex justify-center">{getRankIcon(index)}</div>
              <div className="flex-1">
                <p className="font-medium">User #{entry.userId}</p>
                <p className="text-xs text-gray-400">{entry.totalPlays} lượt chơi</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-accent">{Number(entry.totalXu).toLocaleString()} hạt gạo</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
