'use client';

import Link from 'next/link';
import React from 'react';

const MAIN_SITE = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'https://vunven.vn';

/**
 * Routes that exist on the events portal.
 * Everything else redirects to the main site.
 */
const LOCAL_PREFIXES = ['/events', '/leaderboard', '/history'];

function isLocalRoute(href: string): boolean {
  if (href === '/') return true;
  return LOCAL_PREFIXES.some(p => href === p || href.startsWith(p + '/'));
}

/**
 * SmartLink — behaves like next/link for local routes,
 * falls back to <a> with absolute main-site URL for everything else.
 */
export const SmartLink = React.forwardRef<
  HTMLAnchorElement,
  React.ComponentPropsWithoutRef<typeof Link>
>(({ href, children, ...props }, ref) => {
  const hrefStr = typeof href === 'string' ? href : href?.pathname || '/';

  if (isLocalRoute(hrefStr)) {
    return (
      <Link ref={ref} href={href} {...props}>
        {children}
      </Link>
    );
  }

  // External route — go to main site
  return (
    <a ref={ref} href={`${MAIN_SITE}${hrefStr}`} {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
      {children}
    </a>
  );
});
SmartLink.displayName = 'SmartLink';
