'use client';

import { useAuthHydration } from '@/lib/store';

/**
 * Client component that hydrates the auth store from localStorage.
 * Prevents React hydration mismatches by deferring localStorage reads.
 */
export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useAuthHydration();

  // Show nothing until hydrated to prevent flicker and hydration mismatches
  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return <>{children}</>;
}
