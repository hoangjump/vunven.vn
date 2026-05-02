'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/profile');
  }, [router]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-gray-50 text-sm text-gray-500">
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
        Đang chuyển về trang hồ sơ...
      </div>
    </div>
  );
}
