'use client';

/**
 * Maintenance Page
 * Hiển thị khi hệ thống đang được cập nhật (CI/CD deploy)
 */
export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        {/* Icon */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-orange-100 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-12 h-12 text-orange-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.42 15.17l-1.42.83a1 1 0 01-1.49-.87V6.87a1 1 0 011.49-.87l1.42.83M19.75 12a7.75 7.75 0 11-15.5 0 7.75 7.75 0 0115.5 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.75 8.75L14.25 12l-3.5 3.25"
              />
            </svg>
          </div>
          {/* Animated dots */}
          <div className="flex justify-center gap-1.5 mb-6">
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">
          Hệ thống đang được cập nhật
        </h1>

        {/* Message */}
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

        {/* Auto refresh */}
        <p className="text-xs text-gray-400 mb-4">
          Trang sẽ tự động tải lại khi hệ thống sẵn sàng
        </p>

        {/* Retry button */}
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-sm font-medium transition-colors shadow-md hover:shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Thử lại
        </button>

        {/* Brand */}
        <div className="mt-10 text-gray-300 text-sm">
          <span className="font-semibold text-orange-300">Vun Vén</span> — vunven.vn
        </div>
      </div>

      {/* Auto-reload script: check every 10s */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            setInterval(function() {
              fetch('/api/maintenance')
                .then(function(r) { return r.json(); })
                .then(function(d) { if (!d.maintenance) window.location.reload(); })
                .catch(function() {});
            }, 10000);
          `,
        }}
      />
    </div>
  );
}
