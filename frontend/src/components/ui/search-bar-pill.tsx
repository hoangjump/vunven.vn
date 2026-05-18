'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * SearchBarPill — Airbnb-style global search bar.
 *
 * Spec:
 *  - Desktop expanded: rounded-full, bg-canvas, h-16, shadow-card, border-hairline-soft
 *    Segments separated by 1px hairline divider
 *    Search-orb 48×48 cam at right edge
 *  - Mobile collapsed: single tappable rounded-full button h-14
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.5
 */

export interface SearchBarSegment {
  key: string;
  /** Uppercase short caption — "CỬA HÀNG", "DANH MỤC", "HẠT GẠO" */
  label: string;
  placeholder: string;
  value?: string;
  onChange?: (value: string) => void;
}

export interface SearchBarPillProps {
  segments: SearchBarSegment[];
  onSearch: () => void;
  /** When true, render single tappable pill (mobile mode). */
  collapsed?: boolean;
  /** Mobile placeholder when collapsed. */
  collapsedPlaceholder?: string;
  ariaLabel?: string;
  className?: string;
}

export const SearchBarPill = React.forwardRef<HTMLDivElement, SearchBarPillProps>(
  (
    {
      segments,
      onSearch,
      collapsed = false,
      collapsedPlaceholder = 'Tìm kiếm cửa hàng...',
      ariaLabel = 'Tìm kiếm trên Vun Vén',
      className,
    },
    ref,
  ) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onSearch();
      }
    };

    if (collapsed) {
      return (
        <button
          type="button"
          onClick={onSearch}
          aria-label={ariaLabel}
          className={cn(
            'flex h-14 w-full items-center gap-3 rounded-full bg-canvas px-4 shadow-card',
            'border border-hairline-soft text-body-md text-vv-textMuted hover:bg-surface-soft',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0',
            className,
          )}
        >
          <Search className="h-5 w-5 text-ink" aria-hidden />
          <span className="flex-1 text-left">{collapsedPlaceholder}</span>
        </button>
      );
    }

    return (
      <div
        ref={ref}
        role="search"
        aria-label={ariaLabel}
        className={cn(
          'flex h-16 items-center rounded-full bg-canvas shadow-card',
          'border border-hairline-soft pr-2',
          className,
        )}
      >
        {segments.map((seg, i) => (
          <React.Fragment key={seg.key}>
            <label
              className={cn(
                'flex flex-1 flex-col items-start justify-center rounded-full px-6 py-2 transition-colors',
                'hover:bg-surface-soft cursor-text',
              )}
            >
              <span className="text-uppercase-tag uppercase tracking-[0.32px] text-ink">{seg.label}</span>
              <input
                type="text"
                value={seg.value ?? ''}
                placeholder={seg.placeholder}
                onChange={(e) => seg.onChange?.(e.target.value)}
                onKeyDown={handleKeyDown}
                className={cn(
                  'mt-1 w-full bg-transparent text-body-sm text-ink',
                  'placeholder:text-vv-textMuted outline-none',
                )}
              />
            </label>
            {i < segments.length - 1 && (
              <span className="h-8 w-px bg-hairline" aria-hidden />
            )}
          </React.Fragment>
        ))}
        <button
          type="button"
          onClick={onSearch}
          aria-label={ariaLabel}
          className={cn(
            'ml-2 grid h-12 w-12 place-items-center rounded-full bg-vv-orange text-on-primary',
            'transition-colors hover:bg-vv-orange-hover',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-0',
          )}
        >
          <Search className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  },
);
SearchBarPill.displayName = 'SearchBarPill';
