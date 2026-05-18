'use client';

import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/utils';

interface SocialChannel {
  id: number;
  name: string;
  description: string | null;
  url: string;
  platform: string;
  icon: string;
  members: string | null;
  badge: string | null;
  isFeatured: boolean;
  sortOrder: number;
}

const platformLabels: Record<string, string> = {
  telegram: 'Telegram',
  zalo: 'Zalo',
  facebook: 'Facebook',
  other: 'Khác',
};

const platformColors: Record<string, string> = {
  telegram: '#0088cc',
  zalo: '#0068FF',
  facebook: '#1877F2',
  other: '#f97316',
};

export default function SocialPage() {
  const [channels, setChannels] = useState<SocialChannel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${getApiBaseUrl()}/social-channels`)
      .then((r) => r.json())
      .then((res) => setChannels(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Group by platform, giữ thứ tự
  const platforms = ['telegram', 'zalo', 'facebook', 'other'];
  const grouped = platforms
    .map((p) => ({
      platform: p,
      label: platformLabels[p],
      color: platformColors[p],
      items: channels.filter((c) => c.platform === p),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header — use vv-orange brand color */}
      <div className="bg-vv-orange text-white">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <h1 className="text-2xl font-bold mb-2">
            Kênh thông tin Vun Vén
          </h1>
          <p className="text-white/70 text-sm">
            Tham gia cộng đồng, cập nhật deal hot &amp; nhận hỗ trợ nhanh
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="text-center py-20 text-vv-textMuted text-sm">Đang tải...</div>
        ) : grouped.length === 0 ? (
          <div className="text-center py-20 text-vv-textMuted text-sm">Chưa có kênh nào</div>
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => (
              <div key={group.platform}>
                {/* Platform label */}
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div
                    className="w-2.5 h-2.5 rounded-full shadow-card"
                    style={{ backgroundColor: group.color }}
                  />
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: group.color }}
                  >
                    {group.label}
                  </span>
                  <div className="flex-1 h-px bg-hairline" />
                </div>

                {/* Channel list */}
                <div className="space-y-2">
                  {group.items.map((ch) => (
                    <a
                      key={ch.id}
                      href={ch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 bg-canvas rounded-md px-4 py-3.5 border border-hairline hover:border-vv-orange hover:shadow-card transition-all group"
                    >
                      {/* Emoji icon */}
                      <span className="text-2xl flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-md group-hover:scale-105 transition-transform" style={{ backgroundColor: `${group.color}12` }}>
                        {ch.icon}
                      </span>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink text-sm truncate">
                            {ch.name}
                          </span>
                          {ch.badge && (
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: `${group.color}15`, color: group.color }}
                            >
                              {ch.badge}
                            </span>
                          )}
                        </div>
                        {ch.description && (
                          <p className="text-xs text-vv-textMuted mt-0.5 truncate">
                            {ch.description}
                          </p>
                        )}
                      </div>

                      {/* Right side */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {ch.members && (
                          <span className="text-xs text-vv-textMuted hidden sm:block">
                            {ch.members}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-vv-textMuted group-hover:text-vv-orange transition-colors" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-8 mb-8 bg-vv-orange rounded-md p-6 text-center text-white">
          <p className="font-bold text-lg mb-1">Chưa có tài khoản?</p>
          <p className="text-white/70 text-sm mb-4">Đăng ký miễn phí, nhận hạt gạo thưởng ngay hôm nay</p>
          <a
            href="/register"
            className="inline-flex items-center gap-1.5 bg-canvas text-vv-orange font-bold text-sm px-6 py-2.5 rounded-full hover:shadow-card transition-all"
          >
            Đăng ký ngay
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
