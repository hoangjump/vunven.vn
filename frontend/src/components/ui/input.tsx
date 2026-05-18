import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // Airbnb text-input spec: h-14 (56px), rounded-sm (8px), border-hairline
          'flex h-14 w-full rounded-sm border border-hairline bg-canvas px-3',
          'text-body-md text-ink placeholder:text-vv-textMuted',
          // Focus: 2px ink border, no glow/ring
          'focus:outline-none focus:border-2 focus:border-ink',
          // Disabled
          'disabled:bg-surface-soft disabled:cursor-not-allowed disabled:text-vv-textMutedSoft',
          // iOS Safari: font-size >= 16px prevents zoom on focus
          'text-[16px]',
          'min-h-[44px]',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
