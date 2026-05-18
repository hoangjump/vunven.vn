'use client';

import { ReactNode, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  className?: string;
  /**
   * Height can be: 'auto', 'half', 'full', or a specific number (in vh)
   */
  height?: 'auto' | 'half' | 'full' | number;
  /**
   * Whether to show the drag handle at the top
   */
  showHandle?: boolean;
}

export function MobileBottomSheet({
  isOpen,
  onClose,
  children,
  title,
  className,
  height = 'auto',
  showHandle = true,
}: MobileBottomSheetProps) {
  const [isDragging, setIsDragging] = useState(false);

  // Lock body scroll when sheet is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isOpen]);

  // Calculate max height based on prop
  const getMaxHeight = () => {
    switch (height) {
      case 'auto':
        return '90vh';
      case 'half':
        return '50vh';
      case 'full':
        return 'calc(100vh - env(safe-area-inset-top, 20px))';
      default:
        return `${height}vh`;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-scrim backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ 
              type: 'spring', 
              damping: 30, 
              stiffness: 400,
              mass: 0.8,
            }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={(_, info) => {
              setIsDragging(false);
              // Close if dragged down more than 100px or with velocity
              if (info.offset.y > 100 || info.velocity.y > 500) {
                onClose();
              }
            }}
            className={cn(
              "fixed bottom-0 left-0 right-0 z-[101] bg-canvas rounded-t-3xl shadow-card overflow-hidden",
              "flex flex-col",
              className
            )}
            style={{
              maxHeight: getMaxHeight(),
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
          >
            {/* Handle & Header */}
            <div 
              className="flex-shrink-0 pt-2 pb-2 px-4 border-b border-hairline"
              style={{ touchAction: 'none' }}
            >
              {showHandle && (
                <div className="flex justify-center mb-2">
                  <div className="w-10 h-1 bg-border-strong rounded-full" />
                </div>
              )}
              
              {title && (
                <div className="flex items-center justify-between py-2">
                  <h2 className="text-lg font-semibold text-ink">{title}</h2>
                  <button
                    onClick={onClose}
                    className="p-2 -mr-2 rounded-full hover:bg-surface-soft active:bg-surface-strong transition-colors"
                    style={{ minWidth: '44px', minHeight: '44px' }}
                  >
                    <X className="w-5 h-5 text-vv-textMuted" />
                  </button>
                </div>
              )}
            </div>

            {/* Content */}
            <div 
              className="flex-1 overflow-y-auto overscroll-contain"
              style={{ 
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default MobileBottomSheet;
