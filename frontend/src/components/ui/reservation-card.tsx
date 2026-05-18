'use client';

import * as React from 'react';
import { Button } from './button';
import { cn } from '@/lib/utils';

/**
 * ReservationCard — Adapted from Airbnb reservation-card.
 *
 * Used on `/withdraw`, `/payment`, `/merchants/[id]` for sticky right-rail
 * (desktop) or fixed bottom bar (mobile) with price + form fields + primary CTA.
 *
 * Important: when used on a page, set `data-has-reservation-bar` on the page
 * wrapper to hide MobileBottomNav and avoid z-index overlap.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.9
 */

export interface ReservationCardProps {
  priceLine: {
    /** Main price value, e.g. "100.000 ₫" */
    value: string;
    /** Sub-line, e.g. "= 4.500 hạt gạo" */
    sub?: string;
  };
  /** Form fields slotted between price and CTA. */
  fields?: React.ReactNode;
  ctaLabel: string;
  ctaDisabled?: boolean;
  onCta?: () => void;
  ctaProps?: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled'>;
  /** Optional fee breakdown rows shown below CTA, separated by a hairline. */
  feeBreakdown?: { label: string; value: string }[];
  /** Optional helper text under price. */
  helper?: React.ReactNode;
  /** Mode override; otherwise auto-render desktop sticky + mobile fixed bottom. */
  mode?: 'desktop-only' | 'mobile-only' | 'responsive';
  className?: string;
}

export const ReservationCard = React.forwardRef<HTMLElement, ReservationCardProps>(
  (
    {
      priceLine,
      fields,
      ctaLabel,
      ctaDisabled,
      onCta,
      ctaProps,
      feeBreakdown,
      helper,
      mode = 'responsive',
      className,
    },
    ref,
  ) => {
    const desktopVisible = mode !== 'mobile-only';
    const mobileVisible = mode !== 'desktop-only';

    return (
      <>
        {desktopVisible && (
          <aside
            ref={ref}
            className={cn(
              'sticky top-24 hidden flex-col gap-4 rounded-md border border-hairline bg-canvas p-6 shadow-card',
              'tablet:flex',
              className,
            )}
          >
            <div>
              <p className="text-display-md text-ink">{priceLine.value}</p>
              {priceLine.sub && <p className="text-body-sm text-vv-textMuted">{priceLine.sub}</p>}
              {helper && <div className="mt-2 text-body-sm text-vv-textMuted">{helper}</div>}
            </div>

            {fields && <div className="flex flex-col gap-3">{fields}</div>}

            <Button
              variant="primary"
              size="md"
              className="w-full"
              disabled={ctaDisabled}
              onClick={onCta}
              {...ctaProps}
            >
              {ctaLabel}
            </Button>

            {feeBreakdown && feeBreakdown.length > 0 && (
              <ul className="mt-2 space-y-2 border-t border-hairline pt-4 text-body-sm">
                {feeBreakdown.map((row, i) => (
                  <li key={i} className="flex justify-between text-vv-textMuted">
                    <span>{row.label}</span>
                    <span className="text-ink">{row.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        {mobileVisible && (
          <div
            className={cn(
              'fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3',
              'border-t border-hairline bg-canvas px-4 py-3 shadow-card tablet:hidden',
              'safe-area-bottom',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-title-md text-ink truncate">{priceLine.value}</p>
              {priceLine.sub && (
                <p className="text-body-sm text-vv-textMuted truncate">{priceLine.sub}</p>
              )}
            </div>
            <Button
              variant="primary"
              size="md"
              disabled={ctaDisabled}
              onClick={onCta}
              {...ctaProps}
            >
              {ctaLabel}
            </Button>
          </div>
        )}
      </>
    );
  },
);
ReservationCard.displayName = 'ReservationCard';
