'use client';

import { UserRankInfo, RankConfig } from '@/lib/api';
import { cn } from '@/lib/utils';
import { RankBadge } from './RankBadge';
import { ArrowRight, ChevronRight, Zap, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

interface RankProgressCardProps {
  rankInfo: UserRankInfo;
  className?: string;
}

export function RankProgressCard({ rankInfo, className }: RankProgressCardProps) {
  const { currentRank, nextRank, totalOrders, ordersToNextRank, progress } = rankInfo;
  
  return (
    <div className={cn(
      'relative overflow-hidden rounded-2xl p-6',
      'bg-gradient-to-br from-white via-gray-50 to-gray-100',
      'border border-gray-200 shadow-xl',
      className
    )}>
      {/* Background decoration */}
      <div 
        className="absolute top-0 right-0 w-40 h-40 rounded-full opacity-10 blur-2xl"
        style={{ backgroundColor: currentRank.badgeColor }}
      />
      <div 
        className="absolute bottom-0 left-0 w-32 h-32 rounded-full opacity-10 blur-2xl"
        style={{ backgroundColor: nextRank?.badgeColor || currentRank.badgeColor }}
      />
      
      {/* Header */}
      <div className="relative flex items-center justify-between mb-6">
        <div>
          <p className="text-sm text-gray-500 mb-1">Cấp bậc hiện tại</p>
          <RankBadge rank={currentRank} size="lg" />
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">Tổng đơn hàng</p>
          <p className="text-3xl font-bold text-gray-800">{totalOrders}</p>
        </div>
      </div>
      
      {/* Cashback Bonus Info */}
      <div 
        className="relative rounded-xl p-4 mb-6"
        style={{ backgroundColor: `${currentRank.badgeColor}15` }}
      >
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4" style={{ color: currentRank.badgeColor }} />
          <span className="text-sm font-medium text-gray-700">Ưu đãi hạt gạo</span>
        </div>
        <div className="flex items-baseline gap-2">
          {currentRank.cashbackBonus === 0 ? (
            <span 
              className="text-xl font-bold"
              style={{ color: currentRank.badgeColor }}
            >
              Hạt gạo thưởng cơ bản
            </span>
          ) : (
            <>
              <span 
                className="text-2xl font-bold"
                style={{ color: currentRank.badgeColor }}
              >
                +{currentRank.cashbackBonus}%
              </span>
              <span className="text-sm text-gray-500">
                hạt gạo thưởng so với mức cơ bản
              </span>
            </>
          )}
        </div>
      </div>
      
      {/* Progress to next rank */}
      {nextRank ? (
        <div className="relative">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <RankBadge rank={currentRank} size="sm" showName={false} />
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <RankBadge rank={nextRank} size="sm" showName={false} />
            </div>
            <span className="text-sm text-gray-500">
              Còn <span className="font-semibold text-gray-700">{ordersToNextRank}</span> đơn để lên <span className="font-semibold" style={{ color: nextRank.badgeColor }}>{nextRank.nameVi}</span>
              <span className="ml-1 text-xs" style={{ color: nextRank.badgeColor }}>(+{nextRank.cashbackBonus}%)</span>
            </span>
          </div>
          
          {/* Progress bar */}
          <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="absolute h-full rounded-full"
              style={{ 
                background: `linear-gradient(90deg, ${currentRank.badgeColor}, ${nextRank.badgeColor})`
              }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1 text-right">{progress}% hoàn thành</p>
        </div>
      ) : (
        <div 
          className="text-center py-4 rounded-xl"
          style={{ backgroundColor: `${currentRank.badgeColor}15` }}
        >
          <p className="text-sm font-medium" style={{ color: currentRank.badgeColor }}>
            🎉 Chúc mừng! Bạn đã đạt cấp bậc cao nhất!
          </p>
        </div>
      )}
    </div>
  );
}

export default RankProgressCard;
