'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * BalanceDisplay — Adapted from Airbnb rating-display-card pattern (64px / 700).
 *
 * Pure typographic display. Replaces the gradient `.vv-rewards-balance-card`.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.8
 */
export interface BalanceDisplayProps {
  amount: number;
  pendingAmount?: number;
  totalEarned?: number;
  unit?: string;
  className?: string;
  /** Show small laurel ornaments on either side of the number. */
  withLaurels?: boolean;
  /** Optional sub-line, replaces "đang chờ duyệt" if provided. */
  subLine?: React.ReactNode;
}

const formatVi = (n: number) => n.toLocaleString('vi-VN');

const Laurel = ({ flip = false }: { flip?: boolean }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 64"
    width={20}
    height={56}
    className={cn('text-ink', flip && 'scale-x-[-1]')}
  >
    <path
      d="M3 4 C 8 18, 12 30, 14 60 M14 60 C 18 50, 22 38, 22 24 M14 60 C 12 50, 10 38, 8 24"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const BalanceDisplay = React.forwardRef<HTMLDivElement, BalanceDisplayProps>(
  (
    {
      amount,
      pendingAmount,
      totalEarned,
      unit = 'hạt gạo',
      withLaurels = false,
      subLine,
      className,
    },
    ref,
  ) => (
    <div
      ref={ref}
      className={cn('flex flex-col items-center gap-1 py-section text-center', className)}
    >
      <div className="flex items-end gap-2">
        {withLaurels && <Laurel />}
        <span className="text-rating-display text-ink tabular-nums" aria-label={`${formatVi(amount)} ${unit}`}>
          {formatVi(amount)}
        </span>
        {withLaurels && <Laurel flip />}
      </div>

      <p className="mt-1 text-display-sm text-ink">{unit}</p>

      {subLine ? (
        <div className="mt-1 text-body-sm text-vv-textMuted">{subLine}</div>
      ) : (
        <>
          {pendingAmount != null && pendingAmount > 0 && (
            <p className="mt-1 text-body-sm text-vv-textMuted">
              +{formatVi(pendingAmount)} đang chờ duyệt
            </p>
          )}
          {totalEarned != null && totalEarned > 0 && (
            <p className="text-body-sm text-vv-textMuted">
              Đã tích {formatVi(totalEarned)} {unit} từ trước đến nay
            </p>
          )}
        </>
      )}
    </div>
  ),
);
BalanceDisplay.displayName = 'BalanceDisplay';
