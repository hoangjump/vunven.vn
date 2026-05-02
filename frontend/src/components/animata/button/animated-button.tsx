'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

type MotionButtonProps = Omit<HTMLMotionProps<'button'>, 'children'>;

interface AnimatedButtonProps extends MotionButtonProps {
  children: React.ReactNode;
  variant?: 'default' | 'shine' | 'pulse' | 'bounce';
}

export default function AnimatedButton({
  children,
  className,
  variant = 'default',
  ...props
}: AnimatedButtonProps) {
  if (variant === 'shine') {
    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          'relative overflow-hidden rounded-xl px-6 py-3 font-semibold text-white',
          'bg-gradient-to-r from-orange-500 to-amber-500',
          'before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite]',
          'before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent',
          className
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  }

  if (variant === 'pulse') {
    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={{
          boxShadow: [
            '0 0 0 0 rgba(249, 115, 22, 0.4)',
            '0 0 0 10px rgba(249, 115, 22, 0)',
            '0 0 0 0 rgba(249, 115, 22, 0)',
          ],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          repeatDelay: 1,
        }}
        className={cn(
          'rounded-xl px-6 py-3 font-semibold text-white',
          'bg-gradient-to-r from-orange-500 to-amber-500',
          className
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  }

  if (variant === 'bounce') {
    return (
      <motion.button
        whileHover={{
          y: -3,
          transition: { duration: 0.2 },
        }}
        whileTap={{ y: 0, scale: 0.95 }}
        className={cn(
          'rounded-xl px-6 py-3 font-semibold text-white shadow-lg',
          'bg-gradient-to-r from-orange-500 to-amber-500',
          'hover:shadow-xl hover:shadow-orange-500/30',
          'transition-shadow',
          className
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'rounded-xl px-6 py-3 font-semibold text-white',
        'bg-gradient-to-r from-orange-500 to-amber-500',
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
