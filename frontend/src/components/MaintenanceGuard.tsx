'use client';

import { useEffect, useState } from 'react';

/**
 * MaintenanceGuard
 * Client component — check /api/maintenance mỗi 10s
 * Nếu maintenance = true → hiện overlay full-screen
 * Khi maintenance = false → ẩn overlay, user dùng bình thường
 */
export function MaintenanceGuard() {
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const check = async () => {
      try {
        const res = await fetch('/api/maintenance', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setMaintenance(data.maintenance);
        }
      } catch {
        // API unreachable — don't show maintenance (could be a temporary network issue)
      }
    };

    // Check immediately on mount
    check();

    // Then check every 10 seconds
    timer = setInterval(check, 10000);

    return () => clearInterval(timer);
  }, []);

  if (!maintenance) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        {/* Animated dots */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-orange-100 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-12 h-12 text-orange-500 animate-spin"
              style={{ animationDuration: '3s' }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div className="flex justify-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">
          Hệ thống đang được cập nhật
        </h1>

        <div className="bg-white/80 backdrop-blur rounded-2xl border border-orange-100 p-6 mb-6 shadow-sm">
          <p className="text-gray-600 leading-relaxed">
            Hệ thống đang được nhân viên cập nhật và vá lỗi bảo mật.
            <br />
            Mong quý khách thông cảm và thử lại trong ít phút nữa.
          </p>
          <p className="text-gray-500 text-sm mt-3">
            Thời gian bảo trì thường chỉ khoảng <strong className="text-orange-600">2–5 phút</strong>.
          </p>
        </div>

        <p className="text-xs text-gray-400 mb-4">
          Trang sẽ tự động khôi phục khi hệ thống sẵn sàng ✨
        </p>

        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-sm font-medium transition-colors shadow-md hover:shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Thử lại
        </button>

        <div className="mt-10 text-gray-300 text-sm">
          <span className="font-semibold text-orange-300">Vun Vén</span> — vunven.vn
        </div>
      </div>
    </div>
  );
}
