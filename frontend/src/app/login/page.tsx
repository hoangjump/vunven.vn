'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Loader2 } from 'lucide-react';

/**
 * /login page — redirects to homepage and opens AuthModal.
 * For direct URL access, partner extension redirects, etc.
 * The actual login UI is in AuthModal (popup overlay).
 */
function LoginRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, openAuthModal, accessToken, refreshToken, user } = useAuthStore();

  const callbackUrl = searchParams.get('callback') || searchParams.get('redirect');
  const isPartnerExt = searchParams.get('ext') === 'partner';

  useEffect(() => {
    // Partner extension flow — keep on page for postMessage
    if (isPartnerExt && isAuthenticated && accessToken) {
      window.postMessage({
        type: 'TVP_SET_TOKEN',
        data: { accessToken, refreshToken, user: user ? { userId: user.userId, email: user.email, fullName: user.fullName } : null },
      }, '*');
      return;
    }

    if (isAuthenticated) {
      const url = callbackUrl ? decodeURIComponent(callbackUrl) : '/dashboard';
      if (url.startsWith('http')) { window.location.href = url; } else { router.replace(url); }
      return;
    }

    // Not authenticated — redirect to homepage and open modal
    openAuthModal('login');
    const target = callbackUrl ? `/?redirect=${encodeURIComponent(callbackUrl)}` : '/';
    router.replace(target);
  }, [isAuthenticated, router, callbackUrl, isPartnerExt, accessToken, refreshToken, user, openAuthModal]);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-vv-orange" /></div>}>
      <LoginRedirect />
    </Suspense>
  );
}
