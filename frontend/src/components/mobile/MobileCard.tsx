'use client';

import { ReactNode, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface MobileCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /**
   * Add press effect on tap
   */
  pressable?: boolean;
  /**
   * Full width card with no border radius (edge-to-edge on mobile)
   */
  fullWidth?: boolean;
  /**
   * Remove padding
   */
  noPadding?: boolean;
}

export const MobileCard = forwardRef<HTMLDivElement, MobileCardProps>(
  ({ children, className, pressable = false, fullWidth = false, noPadding = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "bg-canvas border border-hairline shadow-card",
          // Default styling
          !fullWidth && "rounded-xl",
          !noPadding && "p-4",
          // Full width styling for mobile
          fullWidth && "md:rounded-xl md:mx-0 -mx-4 rounded-none border-x-0",
          // Pressable effect
          pressable && "active:scale-[0.98] active:bg-surface-soft transition-transform cursor-pointer touch-feedback",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

MobileCard.displayName = 'MobileCard';

/**
 * Mobile-optimized list item
 */
interface MobileListItemProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /**
   * Icon/avatar on the left
   */
  leading?: ReactNode;
  /**
   * Action button/icon on the right
   */
  trailing?: ReactNode;
  /**
   * Secondary text below main content
   */
  subtitle?: ReactNode;
}

export const MobileListItem = forwardRef<HTMLDivElement, MobileListItemProps>(
  ({ children, className, leading, trailing, subtitle, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center gap-3 px-4 py-3 min-h-[56px]",
          "active:bg-surface-soft transition-colors cursor-pointer touch-feedback",
          "-webkit-tap-highlight-color-transparent",
          className
        )}
        style={{ WebkitTapHighlightColor: 'transparent' }}
        {...props}
      >
        {leading && (
          <div className="flex-shrink-0 flex items-center justify-center w-10 h-10">
            {leading}
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-ink truncate">
            {children}
          </div>
          {subtitle && (
            <div className="text-xs text-vv-textMuted mt-0.5 truncate">
              {subtitle}
            </div>
          )}
        </div>
        
        {trailing && (
          <div className="flex-shrink-0 flex items-center">
            {trailing}
          </div>
        )}
      </div>
    );
  }
);

MobileListItem.displayName = 'MobileListItem';

/**
 * Section header for mobile lists
 */
interface MobileSectionHeaderProps {
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function MobileSectionHeader({ children, className, action }: MobileSectionHeaderProps) {
  return (
    <div className={cn(
      "flex items-center justify-between px-4 py-2 bg-surface-soft backdrop-blur-sm sticky top-0 z-10",
      className
    )}>
      <h3 className="text-xs font-semibold text-vv-textMuted uppercase tracking-wide">
        {children}
      </h3>
      {action}
    </div>
  );
}

/**
 * Mobile-optimized empty state
 */
interface MobileEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function MobileEmptyState({ icon, title, description, action }: MobileEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      {icon && (
        <div className="w-16 h-16 rounded-full bg-surface-strong flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-ink mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-vv-textMuted mb-4 max-w-xs">{description}</p>
      )}
      {action}
    </div>
  );
}

/**
 * Mobile loading skeleton
 */
export function MobileSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("skeleton rounded-lg", className)} />
  );
}

export function MobileCardSkeleton() {
  return (
    <MobileCard className="animate-pulse">
      <div className="flex items-center gap-3">
        <MobileSkeleton className="w-12 h-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <MobileSkeleton className="h-4 w-3/4" />
          <MobileSkeleton className="h-3 w-1/2" />
        </div>
      </div>
    </MobileCard>
  );
}

export function MobileListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3 animate-pulse">
          <MobileSkeleton className="w-10 h-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <MobileSkeleton className="h-4 w-2/3" />
            <MobileSkeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default {
  MobileCard,
  MobileListItem,
  MobileSectionHeader,
  MobileEmptyState,
  MobileSkeleton,
  MobileCardSkeleton,
  MobileListSkeleton,
};
