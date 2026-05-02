import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ECOSYSTEM_SESSION_COOKIE,
  ECOSYSTEM_SESSION_HEADER,
} from '@/lib/ecosystem-shared';

/**
 * Middleware - Block spam query params, SEO protection & security headers
 * Prevents negative SEO attack via ?game/, ?ios/, ?play/ query params
 */
const ALLOWED_PARAMS = ['ref', 'code', 'token', 'state', 'session_id', 'redirect', 'callback', 'url', 'secret', 'action', 'tab', 'page', 'limit', 'status', 'category', 'sort'];

// Known spam patterns from negative SEO attacks (GSC data)
const SPAM_PARAM_PREFIXES = ['game/', 'ios/', 'play/', 'slot/', 'casino/', 'bet/', 'poker/'];

const ECOSYSTEM_PATHS = ['/deals/1k', '/shopee-hat-gao', '/laz'];

function shouldAttachEcosystemSession(pathname: string): boolean {
  return ECOSYSTEM_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';

  // Route tool.vunven.vn to partner-tool pages
  if (hostname.startsWith('tool.vunven.vn') || hostname.startsWith('tool.localhost')) {
    const { pathname } = request.nextUrl;
    if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.startsWith('/favicon')) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/partner-tool${pathname}`;
    return NextResponse.rewrite(url);
  }

  const url = request.nextUrl;
  const { pathname, search } = url;

  // 1. /index.html → / (Next.js doesn't serve index.html)
  if (pathname === '/index.html') {
    return NextResponse.redirect(new URL('/', url), 301);
  }

  // 2. Block known spam patterns with 410 Gone (faster removal from Google index)
  if (pathname === '/' && search) {
    const rawQuery = search.slice(1); // remove leading ?
    const isSpam = SPAM_PARAM_PREFIXES.some(prefix => rawQuery.startsWith(prefix));

    if (isSpam) {
      return new NextResponse('Gone', {
        status: 410,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'public, max-age=86400', // cache 410 for 24h
        },
      });
    }

    // Other disallowed params → 301 to clean homepage
    const paramNames = Array.from(url.searchParams.keys());
    const hasSpamParam = paramNames.some(
      (param) => !ALLOWED_PARAMS.includes(param)
    );

    if (hasSpamParam) {
      return NextResponse.redirect(new URL('/', url), 301);
    }
  }

  const requestHeaders = new Headers(request.headers);
  let ecosystemSessionId =
    request.cookies.get(ECOSYSTEM_SESSION_COOKIE)?.value || null;

  if (!ecosystemSessionId && shouldAttachEcosystemSession(pathname)) {
    ecosystemSessionId = crypto.randomUUID();
  }

  if (ecosystemSessionId) {
    requestHeaders.set(ECOSYSTEM_SESSION_HEADER, ecosystemSessionId);
  }

  // 3. Security headers
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (ecosystemSessionId && shouldAttachEcosystemSession(pathname)) {
    response.cookies.set({
      name: ECOSYSTEM_SESSION_COOKIE,
      value: ecosystemSessionId,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Number(process.env.ANON_SESSION_TTL_SECONDS || '1800'),
    });
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // 4. Add noindex for suspicious injection patterns
  if (/\?.*=(?:https?|javascript|data)/i.test(search)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
