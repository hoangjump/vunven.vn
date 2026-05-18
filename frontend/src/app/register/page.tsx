'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Loader2 } from 'lucide-react';

/**
 * /register page — redirects to homepage and opens AuthModal in register mode.
 */
function RegisterRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, openAuthModal } = useAuthStore();

  const refCode = searchParams.get('ref') || '';

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/dashboard');
      return;
    }

    openAuthModal('register');
    const target = refCode ? `/?ref=${encodeURIComponent(refCode)}` : '/';
    router.replace(target);
  }, [isAuthenticated, router, openAuthModal, refCode]);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-vv-orange" /></div>}>
      <RegisterRedirect />
    </Suspense>
  );
}
