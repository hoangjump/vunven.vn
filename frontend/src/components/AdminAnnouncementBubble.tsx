'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Clock, ChevronRight, Megaphone, Pin, Info, Sparkles, Tag, AlertTriangle, Wrench } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getApiBaseUrl } from '@/lib/utils';

interface AnnouncementItem {
  id: number;
  title: string;
  content: string;
  type: 'info' | 'update' | 'promo' | 'warning' | 'maintenance';
  icon: string;
  isPinned: boolean;
  publishedAt: string;
}

const API_URL = getApiBaseUrl();

const typeBadge: Record<string, { color: string; bg: string; label: string }> = {
  info: { color: 'text-blue-600', bg: 'bg-blue-50', label: 'Thông báo' },
  update: { color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Cập nhật' },
  promo: { color: 'text-orange-600', bg: 'bg-orange-50', label: 'Khuyến mãi' },
  warning: { color: 'text-amber-600', bg: 'bg-amber-50', label: 'Cảnh báo' },
  maintenance: { color: 'text-gray-600', bg: 'bg-gray-50', label: 'Bảo trì' },
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHour < 24) return `${diffHour} giờ trước`;
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function AdminAnnouncementBubble() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const fetchAnnouncements = async () => {
    try {
      const response = await fetch(`${API_URL}/announcements?limit=5`);
      if (!response.ok) return;

      const result = await response.json();
      const data: AnnouncementItem[] = result.data || [];

      if (data.length === 0) return;

      setItems(data);

      // Check if there's a new item since last seen
      const lastSeen = localStorage.getItem('announcement_last_seen');
      const latestDate = data[0]?.publishedAt;
      if (!lastSeen || (latestDate && new Date(latestDate) > new Date(lastSeen))) {
        setHasNew(true);
      }
    } catch {
      // Silently fail
    }
  };

  const handleOpen = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setHasNew(false);
      localStorage.setItem('announcement_last_seen', new Date().toISOString());
    }
  };

  const pathname = usePathname();

  if (items.length === 0 || pathname === '/community') return null;

  return (
    <div ref={panelRef} className="fixed bottom-20 md:bottom-6 right-4 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="absolute bottom-14 right-0 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <Megaphone className="h-4 w-4" />
                <span className="font-semibold text-sm">Thông báo</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Announcements list */}
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
              {items.map((item) => {
                const badge = typeBadge[item.type] || typeBadge.info;
                return (
                  <Link
                    key={item.id}
                    href="/announcements"
                    onClick={() => setIsOpen(false)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-orange-50/50 transition-colors group"
                  >
                    {/* Icon */}
                    <div className={`w-9 h-9 rounded-lg ${badge.bg} flex items-center justify-center flex-shrink-0 text-base`}>
                      {item.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {item.isPinned && <Pin className="h-3 w-3 text-orange-500" />}
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${badge.bg} ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-orange-600 transition-colors">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3 text-gray-400 flex-shrink-0" />
                        <span className="text-xs text-gray-400">{timeAgo(item.publishedAt)}</span>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-orange-400 flex-shrink-0 mt-2 transition-colors" />
                  </Link>
                );
              })}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-100 px-4 py-2.5">
              <Link
                href="/announcements"
                onClick={() => setIsOpen(false)}
                className="text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors flex items-center justify-center gap-1"
              >
                Xem tất cả thông báo
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating bell button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleOpen}
        className={`${isOpen ? 'bg-gray-700' : 'bg-orange-500 hover:bg-orange-600'} text-white rounded-full p-3.5 shadow-lg shadow-black/20 transition-colors relative`}
      >
        <Bell className="h-5 w-5" />
        {/* New indicator */}
        {hasNew && !isOpen && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500 border-2 border-white" />
          </span>
        )}
      </motion.button>
    </div>
  );
}
