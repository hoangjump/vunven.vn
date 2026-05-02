'use client';

import { RankConfig } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Crown, Star, Award, Trophy, Medal } from 'lucide-react';

interface RankBadgeProps {
  rank: RankConfig;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  className?: string;
}

const rankIcons: Record<string, React.ReactNode> = {
  trainee: <Medal className="w-full h-full" />,
  expert: <Star className="w-full h-full" />,
  elite: <Award className="w-full h-full" />,
  champion: <Trophy className="w-full h-full" />,
  master: <Crown className="w-full h-full" />,
};

const sizeClasses = {
  sm: 'w-6 h-6 text-xs',
  md: 'w-8 h-8 text-sm',
  lg: 'w-12 h-12 text-base',
};

const nameSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-lg font-semibold',
};

export function RankBadge({ rank, size = 'md', showName = true, className }: RankBadgeProps) {
  const icon = rankIcons[rank.code] || rankIcons.trainee;
  
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div 
        className={cn(
          'flex items-center justify-center rounded-full p-1.5 shadow-lg',
          sizeClasses[size]
        )}
        style={{ 
          backgroundColor: rank.badgeColor,
          boxShadow: `0 4px 14px ${rank.badgeColor}40`
        }}
      >
        <span className="text-white">
          {icon}
        </span>
      </div>
      {showName && (
        <span 
          className={cn('font-medium', nameSizeClasses[size])}
          style={{ color: rank.badgeColor }}
        >
          {rank.nameVi}
        </span>
      )}
    </div>
  );
}

export default RankBadge;
