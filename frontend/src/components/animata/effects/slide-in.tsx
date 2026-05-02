'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SlideInProps {
  children: React.ReactNode;
  className?: string;
  direction?: 'left' | 'right' | 'up' | 'down';
  delay?: number;
  duration?: number;
}

const slideVariants = {
  left: { x: '-100%', opacity: 0 },
  right: { x: '100%', opacity: 0 },
  up: { y: '-100%', opacity: 0 },
  down: { y: '100%', opacity: 0 },
};

export default function SlideIn({
  children,
  className,
  direction = 'left',
  delay = 0,
  duration = 0.5,
}: SlideInProps) {
  return (
    <motion.div
      initial={slideVariants[direction]}
      whileInView={{
        x: 0,
        y: 0,
        opacity: 1,
      }}
      viewport={{ once: true }}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.4, 0.25, 1],
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
