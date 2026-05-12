'use client';

import { RankConfig } from '@/lib/api';
import { cn } from '@/lib/utils';
import { RankBadge } from './RankBadge';
import { Check, ChevronRight, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

interface RankListProps {
  ranks: RankConfig[];
  currentRankCode?: string;
  className?: string;
}

export function RankList({ ranks, currentRankCode, className }: RankListProps) {
  const currentRankIndex = ranks.findIndex(r => r.code === currentRankCode);
  
  return (
    <div className={cn('space-y-3', className)}>
      {ranks.map((rank, index) => {
        const isCurrentRank = rank.code === currentRankCode;
        const isAchieved = index <= currentRankIndex;
        
        return (
          <motion.div
            key={rank.code}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
              'relative flex items-center gap-4 p-4 rounded-xl border-2 bg-white transition-all',
              isCurrentRank
                ? 'shadow-lg scale-[1.02]'
                : isAchieved
                  ? 'border-vv-border shadow-sm'
                  : 'border-vv-border shadow-sm'
            )}
            style={isCurrentRank ? { 
              borderColor: rank.badgeColor,
              backgroundColor: `${rank.badgeColor}08`
            } : {}}
          >
            {/* Achieved check */}
            {isAchieved && (
              <div 
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: rank.badgeColor }}
              >
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
            
            {/* Rank Badge */}
            <RankBadge rank={rank} size="md" showName={false} />
            
            {/* Rank Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span 
                  className="font-semibold"
                  style={{ color: isAchieved ? rank.badgeColor : '#574331' }}
                >
                  {rank.nameVi}
                </span>
                {isCurrentRank && (
                  <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: rank.badgeColor }}>
                    Hiện tại
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-vv-muted">
                {rank.minOrders === 0 ? 'Mặc định' : `Từ ${rank.minOrders} đơn hàng`}
              </p>
            </div>
            
            {/* Cashback Bonus */}
            <div className="text-right">
              {rank.cashbackBonus === 0 ? (
                <p 
                  className="font-bold text-sm"
                  style={{ color: isAchieved ? rank.badgeColor : '#574331' }}
                >
                  Cơ bản
                </p>
              ) : (
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" style={{ color: isAchieved ? rank.badgeColor : '#574331' }} />
                  <p 
                    className="font-bold"
                    style={{ color: isAchieved ? rank.badgeColor : '#574331' }}
                  >
                    +{rank.cashbackBonus}%
                  </p>
                </div>
              )}
              <p className="text-xs font-medium text-vv-muted">hạt gạo thưởng</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default RankList;
