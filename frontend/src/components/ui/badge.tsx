import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Badge — Airbnb-style with VunVen domain semantics.
 *
 * Variants:
 *  - hot       Cam fill, white text — "HOT" badge for featured deals/coupons
 *  - guestFav  White fill + ink text + shadow-card — floating "Bán chạy" badge
 *  - neutral   surface-strong fill + ink text — generic chip
 *  - success   sprout-soft + success text — approved cashback
 *  - pending   warm tint + warning text — pending state
 *  - error     pale red tint + error text — rejected state
 *  - default   alias of neutral (legacy compat)
 *  - outline   transparent + hairline border + ink (legacy compat)
 *  - secondary alias of neutral (legacy compat)
 *  - destructive alias of error (legacy compat)
 *  - warning   alias of pending (legacy compat)
 *
 * Sizes:
 *  - sm  px-2 py-0.5 text-badge — small floating tags
 *  - md  px-2.5 py-1 text-button-sm — chips & nav badges
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.4
 */
const badgeVariants = cva(
  'inline-flex items-center rounded-full font-semibold transition-colors ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0',
  {
    variants: {
      variant: {
        hot: 'bg-vv-orange text-on-primary border border-transparent',
        guestFav: 'bg-canvas text-ink border border-transparent shadow-card',
        neutral: 'bg-surface-strong text-ink border border-transparent',
        success: 'bg-[var(--vv-sprout-soft)] text-vv-success border border-transparent',
        pending: 'bg-[var(--vv-sprout-soft)] text-vv-warning border border-transparent',
        error:   'bg-[var(--vv-sprout-soft)] text-vv-error border border-transparent',
        // Legacy compat aliases
        default:     'bg-surface-strong text-ink border border-transparent',
        secondary:   'bg-surface-soft text-ink border border-transparent',
        outline:     'bg-transparent text-ink border border-hairline',
        destructive: 'bg-[var(--vv-sprout-soft)] text-vv-error border border-transparent',
        warning:     'bg-[var(--vv-sprout-soft)] text-vv-warning border border-transparent',
      },
      size: {
        sm: 'px-2 py-0.5 text-badge',
        md: 'px-2.5 py-1 text-button-sm',
      },
    },
    defaultVariants: {
      variant: 'neutral',
      size: 'sm',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
