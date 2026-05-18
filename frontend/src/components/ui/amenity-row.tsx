import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * AmenityRow — Listing benefits row.
 *
 * 1-column list of amenity icons + ink labels in body-md.
 * 12px row padding, no border between rows; section closed by hairline divider.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 AmenityRow
 */
export interface AmenityRowProps {
  icon?: React.ReactNode;
  label: string;
  description?: string;
  className?: string;
}

export const AmenityRow = React.forwardRef<HTMLDivElement, AmenityRowProps>(
  ({ icon, label, description, className }, ref) => (
    <div
      ref={ref}
      className={cn('flex items-start gap-4 py-3', className)}
    >
      {icon && <div className="flex-shrink-0 text-ink mt-0.5" aria-hidden>{icon}</div>}
      <div className="flex-1 min-w-0">
        <p className="text-body-md text-ink">{label}</p>
        {description && <p className="text-body-sm text-vv-textMuted mt-1">{description}</p>}
      </div>
    </div>
  ),
);
AmenityRow.displayName = 'AmenityRow';

export interface AmenityListProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/** Wrapper that applies hairline dividers above/below the amenity section. */
export const AmenityList = React.forwardRef<HTMLDivElement, AmenityListProps>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('border-y border-hairline divide-y divide-hairline-soft', className)}
      {...props}
    >
      {children}
    </div>
  ),
);
AmenityList.displayName = 'AmenityList';
