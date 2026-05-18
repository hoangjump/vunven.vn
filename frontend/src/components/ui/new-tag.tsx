import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * NewTag — uppercase 8px tag for "MỚI" / "NEW" badges.
 *
 * Spec: rounded-full, bg-canvas, text-ink, text-uppercase-tag
 * (8px / 700 / letterSpacing 0.32px / uppercase).
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.4
 */
export interface NewTagProps extends React.HTMLAttributes<HTMLSpanElement> {
  label?: string;
}

export const NewTag = React.forwardRef<HTMLSpanElement, NewTagProps>(
  ({ className, label = 'MỚI', ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center rounded-full bg-canvas text-ink text-uppercase-tag',
        'px-1.5 py-0.5 uppercase tracking-[0.32px] shadow-card',
        className,
      )}
      {...props}
    >
      {label}
    </span>
  ),
);
NewTag.displayName = 'NewTag';
