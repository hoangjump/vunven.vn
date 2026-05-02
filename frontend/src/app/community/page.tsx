'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';

const SocialChatWidget = dynamic(() => import('@/components/SocialChatWidget'), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-gray-50">
      <Loader2 className="h-8 w-8 text-orange-500 animate-spin" />
    </div>
  ),
});

export default function CommunityPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 top-0 bottom-[76px] lg:bottom-0 bg-gray-50">
      <SocialChatWidget className="h-full rounded-none border-0" fullscreen />
    </div>
  );
}
