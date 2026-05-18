'use client';

import { RankConfig } from '@/lib/api';
import { cn } from '@/lib/utils';
import { RankBadge } from './RankBadge';
import { Check, TrendingUp } from 'lucide-react';

interface RankListProps {
  ranks: RankConfig[];
  currentRankCode?: string;
  className?: string;
}

export function RankList({ ranks, currentRankCode, className }: RankListProps) {
  const currentRankIndex = ranks.findIndex(r => r.code === currentRankCode);

  return (
    <div className={cn('grid gap-4 grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3', className)}>
      {ranks.map((rank, index) => {
        const isCurrentRank = rank.code === currentRankCode;
        const isAchieved = index <= currentRankIndex;

        return (
          <div
            key={rank.code}
            className={cn(
              'relative flex flex-col items-center gap-3 rounded-md border bg-canvas p-6 text-center shadow-card transition-all',
              isCurrentRank ? 'border-2' : 'border-hairline',
            )}
            style={isCurrentRank ? { borderColor: rank.badgeColor } : undefined}
          >
            {/* Achieved check */}
            {isAchieved && (
              <div
                className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full"
                style={{ backgroundColor: rank.badgeColor }}
              >
                <Check className="h-3.5 w-3.5 text-on-primary" />
              </div>
            )}

            {/* Rank Badge (avatar area) */}
            <RankBadge rank={rank} size="lg" showName={false} />

            {/* Name + badge */}
            <div className="space-y-1">
              <p className="text-title-md text-ink">{rank.nameVi}</p>
              {isCurrentRank && (
                <span
                  className="inline-block text-badge px-2.5 py-0.5 rounded-full text-on-primary"
                  style={{ backgroundColor: rank.badgeColor }}
                >
                  Hiện tại
                </span>
              )}
            </div>

            {/* Stat */}
            <p className="text-body-sm text-vv-textMuted">
              {rank.minOrders === 0 ? 'Mặc định' : `Từ ${rank.minOrders} đơn hàng`}
            </p>

            {/* Cashback bonus */}
            <div className="mt-auto pt-3 border-t border-hairline w-full">
              {rank.cashbackBonus === 0 ? (
                <p className="text-body-sm font-medium text-ink">Hạt gạo cơ bản</p>
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-vv-orange" />
                  <p className="text-title-md text-vv-orange">+{rank.cashbackBonus}%</p>
                  <span className="text-caption-sm text-vv-textMuted">hạt gạo</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default RankList;
