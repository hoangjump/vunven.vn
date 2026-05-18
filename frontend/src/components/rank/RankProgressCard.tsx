'use client';

import { UserRankInfo } from '@/lib/api';
import { cn } from '@/lib/utils';
import { RankBadge } from './RankBadge';
import { ArrowRight, TrendingUp } from 'lucide-react';

interface RankProgressCardProps {
  rankInfo: UserRankInfo;
  className?: string;
}

export function RankProgressCard({ rankInfo, className }: RankProgressCardProps) {
  const { currentRank, nextRank, totalOrders, ordersToNextRank, progress } = rankInfo;

  return (
    <div className={cn(
      'rounded-md border border-hairline bg-canvas shadow-card p-6',
      className,
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="mb-1 text-caption text-vv-textMuted">Cấp bậc hiện tại</p>
          <RankBadge rank={currentRank} size="lg" />
        </div>
        <div className="text-right">
          <p className="text-caption text-vv-textMuted">Tổng đơn hàng</p>
          <p className="text-display-md text-ink">{totalOrders}</p>
        </div>
      </div>

      {/* Cashback Bonus Info */}
      <div className="rounded-md border border-hairline bg-surface-soft p-4 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="h-4 w-4 text-vv-orange" />
          <span className="text-caption text-ink">Ưu đãi hạt gạo</span>
        </div>
        <div className="flex items-baseline gap-2">
          {currentRank.cashbackBonus === 0 ? (
            <span className="text-display-sm text-vv-orange">
              Hạt gạo thưởng cơ bản
            </span>
          ) : (
            <>
              <span className="text-display-md text-vv-orange">
                +{currentRank.cashbackBonus}%
              </span>
              <span className="text-body-sm text-vv-textMuted">
                hạt gạo thưởng so với mức cơ bản
              </span>
            </>
          )}
        </div>
      </div>

      {/* Progress to next rank */}
      {nextRank ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <RankBadge rank={currentRank} size="sm" showName={false} />
              <ArrowRight className="h-4 w-4 text-vv-textMuted" />
              <RankBadge rank={nextRank} size="sm" showName={false} />
            </div>
            <span className="text-body-sm text-vv-textMuted">
              Còn <span className="font-semibold text-ink">{ordersToNextRank}</span> đơn để lên{' '}
              <span className="font-semibold" style={{ color: nextRank.badgeColor }}>{nextRank.nameVi}</span>
              <span className="ml-1 text-caption-sm" style={{ color: nextRank.badgeColor }}>(+{nextRank.cashbackBonus}%)</span>
            </span>
          </div>

          {/* Progress bar */}
          <div className="relative h-2 overflow-hidden rounded-full border border-hairline bg-surface-soft">
            <div
              className="absolute h-full rounded-full bg-vv-orange transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1 text-right text-caption-sm text-vv-textMuted">{progress}% hoàn thành</p>
        </div>
      ) : (
        <div className="rounded-md border border-hairline bg-surface-soft py-4 text-center">
          <p className="text-body-sm text-vv-orange font-medium">
            🎉 Chúc mừng! Bạn đã đạt cấp bậc cao nhất!
          </p>
        </div>
      )}
    </div>
  );
}

export default RankProgressCard;
