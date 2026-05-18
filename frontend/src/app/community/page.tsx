'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Loader2, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const SocialChatWidget = dynamic(() => import('@/components/SocialChatWidget'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-surface-soft">
      <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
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

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-canvas text-ink">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="mx-auto flex max-w-md flex-col items-center text-center">
            <MessageCircle className="mb-4 h-12 w-12 text-vv-textMuted" />
            <h1 className="text-display-xl text-ink">Cộng đồng Vun Vén</h1>
            <p className="mt-4 text-body-md text-vv-textMuted">
              Đăng nhập để tham gia cộng đồng chia sẻ deal hot và mẹo mua sắm tiết kiệm.
            </p>
            <Button asChild variant="pill" size="pill" className="mt-6">
              <Link href="/login">Đăng nhập</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 top-0 bottom-[76px] bg-surface-soft lg:bottom-0">
      <SocialChatWidget className="h-full rounded-none border-0" fullscreen />
    </div>
  );
}
