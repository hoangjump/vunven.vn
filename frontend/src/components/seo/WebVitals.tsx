'use client';

import { useEffect } from 'react';
import { useReportWebVitals } from 'next/web-vitals';

/**
 * Core Web Vitals monitoring component.
 * Tracks LCP, FID, CLS, TTFB, INP and sends to Google Analytics (if available).
 * @see https://web.dev/vitals/
 */
export default function WebVitals() {
  useReportWebVitals((metric) => {
    // Send to Google Analytics 4 via gtag
    if (typeof window !== 'undefined' && 'gtag' in window) {
      const gtag = (window as Record<string, unknown>).gtag as (
        command: string,
        eventName: string,
        params: Record<string, unknown>
      ) => void;

      gtag('event', metric.name, {
        value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
        event_label: metric.id,
        non_interaction: true,
      });
    }

    // Log in development
    if (process.env.NODE_ENV === 'development') {
      const color = metric.rating === 'good' ? '🟢' : metric.rating === 'needs-improvement' ? '🟡' : '🔴';
      console.log(`${color} ${metric.name}: ${metric.value.toFixed(2)} (${metric.rating})`);
    }
  });

  return null;
}
