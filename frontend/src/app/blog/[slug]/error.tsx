'use client';

import Link from 'next/link';

export default function BlogPostError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold mb-3">Không thể tải bài viết</h1>
        <p className="text-gray-500 mb-6">
          Đã xảy ra lỗi khi tải bài viết này. Vui lòng thử lại sau.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
          >
            Thử lại
          </button>
          <Link
            href="/blog"
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            Về Blog
          </Link>
        </div>
      </div>
    </div>
  );
}
