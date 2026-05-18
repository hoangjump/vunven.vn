'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/profile');
  }, [router]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-canvas text-body-sm text-vv-textMuted">
      <div className="rounded-md border border-hairline bg-canvas px-4 py-3 shadow-card">
        Đang chuyển về trang hồ sơ...
      </div>
    </div>
  );
}
