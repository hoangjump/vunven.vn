'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * TextInput — Airbnb-style text input with stacked label.
 *
 * Spec:
 *  - h-14 (56px), rounded-sm (8px), border-hairline default
 *  - Focus: border-2 border-ink (no glow, no ring)
 *  - Error: border-vv-error
 *  - Stacked label above (text-caption text-vv-textMuted)
 *  - Helper/error text below (text-caption-sm)
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.2
 */
export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
  containerClassName?: string;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ className, containerClassName, label, error, helper, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const message = error ?? helper;

    return (
      <div className={cn('flex flex-col gap-1.5', containerClassName)}>
        {label && (
          <label htmlFor={inputId} className="text-caption text-vv-textMuted">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'h-14 w-full rounded-sm border bg-canvas px-3 text-body-md text-ink',
            'placeholder:text-vv-textMuted',
            // 2px ink border on focus, no glow/ring
            'focus:outline-none focus:border-2 focus:border-ink',
            error
              ? 'border-vv-error focus:border-vv-error'
              : 'border-hairline',
            'disabled:bg-surface-soft disabled:cursor-not-allowed disabled:text-vv-textMutedSoft',
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${inputId}-msg` : undefined}
          {...props}
        />
        {message && (
          <p
            id={`${inputId}-msg`}
            className={cn('text-caption-sm', error ? 'text-vv-error' : 'text-vv-textMuted')}
          >
            {message}
          </p>
        )}
      </div>
    );
  },
);
TextInput.displayName = 'TextInput';
