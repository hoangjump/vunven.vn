'use client';

import { useEffect } from 'react';

/**
 * Handles bfcache (back/forward cache) restoration.
 * When restored from bfcache, refreshes stale data and re-sends GA4 pageview.
 * @see https://web.dev/articles/bfcache
 */
export default function BfcacheHandler() {
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;

      // Re-send GA4 pageview (gtag doesn't fire on bfcache restore)
      if (typeof window !== 'undefined' && 'gtag' in window) {
        (window as unknown as Record<string, (...args: unknown[]) => void>).gtag(
          'event', 'page_view', {
            page_title: document.title,
            page_location: window.location.href,
          },
        );
      }

      // Trigger React Query refetch for queries with refetchOnWindowFocus
      window.dispatchEvent(new Event('focus'));
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  return null;
}
