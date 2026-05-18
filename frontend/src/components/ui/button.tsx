import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/**
 * Button — Airbnb-style.
 *
 * Variants:
 *  - primary    Cam fill, white text, 8px radius — most common CTA
 *  - secondary  White fill, ink text, ink border
 *  - tertiary   Plain ink text, no surface — "Show more" links
 *  - pill       Rounded-full primary fill — featured CTA
 *  - ghost      Transparent, hover surface-soft (legacy compat)
 *  - outline    Canvas + hairline border (legacy compat)
 *  - destructive Error red fill (legacy compat)
 *  - link       Inline link styling (legacy compat)
 *  - default    Alias of `primary` for backward compat
 *
 * Sizes:
 *  - md      48×N, primary CTA — meets 48px touch target
 *  - sm      40×N, secondary CTA
 *  - xs      32×N, dense rows
 *  - pill    40×N, full radius (use with variant="pill")
 *  - icon    48×48 circle
 *  - 'icon-sm' 32×32 circle
 *  - default Alias of `md` for backward compat
 *  - lg      48×N (alias of md)
 *
 * Focus ring: 2px solid ink (no glow, no offset) per Airbnb spec.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.1
 */
const buttonVariants = cva(
  // Base — no transform, no scale-down. Touch action manipulation kept.
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0 ' +
    'disabled:pointer-events-none touch-manipulation select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-vv-orange text-on-primary hover:bg-vv-orange-hover active:bg-vv-orange-hover ' +
          'disabled:bg-[var(--vv-primary-disabled)] disabled:text-on-primary disabled:cursor-not-allowed',
        secondary:
          'bg-canvas text-ink border border-ink hover:bg-surface-soft active:bg-surface-strong ' +
          'disabled:border-border-strong disabled:text-vv-textMutedSoft disabled:cursor-not-allowed',
        tertiary:
          'bg-transparent text-ink underline-offset-4 hover:underline ' +
          'disabled:text-vv-textMutedSoft disabled:no-underline',
        pill:
          'bg-vv-orange text-on-primary hover:bg-vv-orange-hover ' +
          'disabled:bg-[var(--vv-primary-disabled)] disabled:cursor-not-allowed',
        // Legacy compat — keep names but map to Airbnb tokens
        default:
          'bg-vv-orange text-on-primary hover:bg-vv-orange-hover active:bg-vv-orange-hover',
        destructive:
          'bg-vv-error text-on-primary hover:bg-vv-errorHover active:bg-vv-errorHover',
        outline:
          'border border-hairline bg-canvas text-ink hover:bg-surface-soft active:bg-surface-strong',
        ghost: 'bg-transparent text-ink hover:bg-surface-soft active:bg-surface-strong',
        link: 'text-ink underline-offset-4 hover:underline',
      },
      size: {
        // Airbnb sizes
        md: 'h-12 px-6 text-button-md rounded-sm',
        sm: 'h-10 px-5 text-button-sm rounded-sm',
        xs: 'h-8 px-3 text-button-sm rounded-sm',
        pill: 'h-10 px-5 text-button-sm rounded-full',
        icon: 'h-12 w-12 rounded-full',
        'icon-sm': 'h-8 w-8 rounded-full',
        // Legacy compat aliases
        default: 'h-12 px-6 text-button-md rounded-sm',
        lg: 'h-12 px-6 text-button-md rounded-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
