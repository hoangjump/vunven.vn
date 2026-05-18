'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * IconButton — Airbnb-style circular icon button.
 *
 * Variants:
 *  - circle   surface-strong fill, ink icon — listing toolbar, breadcrumb back
 *  - outline  canvas + hairline border — top-nav account utilities
 *
 * Active state: primary (cam) fill — used for heart-saved state.
 *
 * Sizes:
 *  - sm  32×32 — heart on property card (parent padding ensures 44+ tap area)
 *  - md  40×40 — listing toolbar
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.3
 */
const iconButtonVariants = cva(
  'inline-flex items-center justify-center rounded-full transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0 ' +
    'disabled:pointer-events-none disabled:opacity-60 touch-manipulation',
  {
    variants: {
      variant: {
        circle: 'bg-surface-strong text-ink hover:bg-hairline',
        outline: 'bg-canvas text-ink border border-hairline hover:bg-surface-soft',
      },
      size: {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
      },
      active: {
        true: 'bg-vv-orange text-on-primary hover:bg-vv-orange-hover border-transparent',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'circle',
      size: 'md',
      active: false,
    },
  },
);

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof iconButtonVariants> {
  asChild?: boolean;
  /** Required for accessibility */
  'aria-label': string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant, size, active, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(iconButtonVariants({ variant, size, active }), className)}
        {...props}
      />
    );
  },
);
IconButton.displayName = 'IconButton';

export { iconButtonVariants };
