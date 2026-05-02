'use client';

import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';

export const Formatter = {
  number: (value: number) => Intl.NumberFormat('en-US').format(+value.toFixed(0)),
  currency: (value: number) =>
    Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(+value.toFixed(0)),
  coin: (value: number) => `${Intl.NumberFormat('vi-VN').format(+value.toFixed(0))} hạt gạo`,
  currencyShort: (value: number) => {
    if (value >= 1000000000) {
      return `${(value / 1000000000).toFixed(1)} tỷ`;
    }
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)} triệu`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}k`;
    }
    return value.toFixed(0);
  },
  percentage: (value: number) => `${value.toFixed(0)}%`,
};

type FormatType = 'number' | 'currency' | 'coin' | 'currencyShort' | 'percentage';

interface CounterProps {
  /**
   * A function to format the counter value OR a preset format name.
   */
  format?: ((value: number) => string) | FormatType;

  /**
   * The target value of the counter.
   */
  targetValue: number;

  /**
   * The direction of the counter. If "up", the counter will start from 0 and
   * go up to the target value. If "down", the counter will start from the target
   * value and go down to 0.
   */
  direction?: 'up' | 'down';

  /**
   * The delay in milliseconds before the counter starts counting.
   */
  delay?: number;

  /**
   * Additional classes for the counter.
   */
  className?: string;
}

export default function Counter({
  format = 'number',
  targetValue,
  direction = 'up',
  delay = 0,
  className,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isGoingUp = direction === 'up';
  const motionValue = useMotionValue(isGoingUp ? 0 : targetValue);

  // Resolve format function
  const formatFn = typeof format === 'function' ? format : Formatter[format] || Formatter.number;

  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 80,
  });
  const isInView = useInView(ref, { margin: '0px', once: true });

  // Set initial value immediately
  useEffect(() => {
    if (ref.current) {
      ref.current.textContent = formatFn(isGoingUp ? 0 : targetValue);
    }
  }, []);

  useEffect(() => {
    if (!isInView) {
      return;
    }

    const timer = setTimeout(() => {
      motionValue.set(isGoingUp ? targetValue : 0);
    }, delay);

    return () => clearTimeout(timer);
  }, [isInView, delay, isGoingUp, targetValue, motionValue]);

  useEffect(() => {
    springValue.on('change', (value) => {
      if (ref.current) {
        ref.current.textContent = formatFn(value);
      }
    });
  }, [springValue, formatFn]);

  return <span ref={ref} className={cn('font-bold text-foreground', className)}>{formatFn(isGoingUp ? 0 : targetValue)}</span>;
}
