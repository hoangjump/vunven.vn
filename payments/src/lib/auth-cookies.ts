/**
 * Cross-subdomain auth cookie sync.
 * Sets cookies on `.vunven.vn` so all subdomains can share auth state.
 */

const ACCESS_TOKEN_KEY = 'tv_at';
const REFRESH_TOKEN_KEY = 'tv_rt';

function getCookieDomain(): string {
  if (typeof window === 'undefined') return '';
  const hostname = window.location.hostname;
  // localhost or IP → no domain (per-host cookies)
  if (hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return '';
  }
  // Extract root domain: payments.vunven.vn → .vunven.vn
  const parts = hostname.split('.');
  if (parts.length >= 2) {
    return '.' + parts.slice(-2).join('.');
  }
  return '';
}

export function setAuthCookies(accessToken: string, refreshToken: string): void {
  if (typeof document === 'undefined') return;
  const domain = getCookieDomain();
  const domainPart = domain ? `; domain=${domain}` : '';
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';

  document.cookie = `${ACCESS_TOKEN_KEY}=${encodeURIComponent(accessToken)}; path=/${domainPart}${secure}; SameSite=Lax; max-age=86400`;
  document.cookie = `${REFRESH_TOKEN_KEY}=${encodeURIComponent(refreshToken)}; path=/${domainPart}${secure}; SameSite=Lax; max-age=604800`;
}

export function getAuthCookies(): { accessToken: string | null; refreshToken: string | null } {
  if (typeof document === 'undefined') return { accessToken: null, refreshToken: null };

  const cookies = document.cookie.split(';').reduce<Record<string, string>>((acc, cookie) => {
    const [key, ...rest] = cookie.trim().split('=');
    if (key) acc[key] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});

  return {
    accessToken: cookies[ACCESS_TOKEN_KEY] || null,
    refreshToken: cookies[REFRESH_TOKEN_KEY] || null,
  };
}

export function getToken(): string | null {
  // First try cookies (shared across subdomains)
  const cookies = getAuthCookies();
  if (cookies.accessToken) return cookies.accessToken;

  // Fallback to localStorage
  if (typeof window !== 'undefined') {
    return localStorage.getItem('accessToken') || localStorage.getItem('access_token');
  }

  return null;
}

export function clearAuthCookies(): void {
  if (typeof document === 'undefined') return;
  const domain = getCookieDomain();
  const domainPart = domain ? `; domain=${domain}` : '';
  document.cookie = `${ACCESS_TOKEN_KEY}=; path=/${domainPart}; max-age=0`;
  document.cookie = `${REFRESH_TOKEN_KEY}=; path=/${domainPart}; max-age=0`;
}
