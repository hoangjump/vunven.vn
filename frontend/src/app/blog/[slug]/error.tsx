'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function BlogPostError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 bg-canvas">
      <div className="text-center max-w-md">
        <h1 className="text-display-md text-ink mb-3">Không thể tải bài viết</h1>
        <p className="text-body-md text-vv-textMuted mb-6">
          Đã xảy ra lỗi khi tải bài viết này. Vui lòng thử lại sau.
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="primary" size="sm" onClick={reset}>
            Thử lại
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/blog">Về Blog</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
