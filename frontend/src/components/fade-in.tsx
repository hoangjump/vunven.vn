'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';

interface FadeInProps extends Omit<HTMLMotionProps<'div'>, 'initial' | 'animate'> {
  delay?: number;
  children: React.ReactNode;
}

/**
 * FadeIn — Client wrapper cho framer-motion fade-in animation.
 * Dùng trong Server Components để thêm animation mà không cần 'use client'.
 */
export function FadeIn({ delay = 0, children, ...props }: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
