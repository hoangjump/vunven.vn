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
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
};

const iconPadding = {
  sm: 'p-1',
  md: 'p-1.5',
  lg: 'p-2.5',
};

const nameSizeClasses = {
  sm: 'text-caption-sm',
  md: 'text-body-sm',
  lg: 'text-display-sm',
};

export function RankBadge({ rank, size = 'md', showName = true, className }: RankBadgeProps) {
  const icon = rankIcons[rank.code] || rankIcons.trainee;

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-full',
          sizeClasses[size],
          iconPadding[size],
        )}
        style={{ backgroundColor: rank.badgeColor }}
      >
        <span className="text-on-primary">
          {icon}
        </span>
      </div>
      {showName && (
        <span
          className={cn('font-medium text-ink', nameSizeClasses[size])}
          style={{ color: rank.badgeColor }}
        >
          {rank.nameVi}
        </span>
      )}
    </div>
  );
}

export default RankBadge;
