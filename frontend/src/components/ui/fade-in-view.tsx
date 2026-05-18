'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * FadeInView — scroll-triggered fade-in animation.
 *
 * Wraps children and fades them in when they enter the viewport.
 * Airbnb-style: subtle, fast, no bounce.
 */
interface FadeInViewProps {
  children: React.ReactNode;
  className?: string;
  /** Delay in seconds */
  delay?: number;
  /** Direction to animate from */
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  /** Distance in px */
  distance?: number;
  /** Only animate once */
  once?: boolean;
  /** Viewport margin for trigger */
  margin?: string;
}

const directionMap: Record<string, { x: number; y: number }> = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: 1, y: 0 },
  right: { x: -1, y: 0 },
  none: { x: 0, y: 0 },
};

export function FadeInView({
  children,
  className,
  delay = 0,
  direction = 'up',
  distance = 24,
  once = true,
  margin = '-64px',
}: FadeInViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, margin: margin as unknown as undefined });

  const dir = directionMap[direction];
  const initialX = dir.x * distance;
  const initialY = dir.y * distance;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: initialX, y: initialY }}
      animate={isInView ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: initialX, y: initialY }}
      transition={{
        duration: 0.5,
        delay,
        ease: [0.25, 0.1, 0.25, 1], // cubic-bezier — smooth, no bounce
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
