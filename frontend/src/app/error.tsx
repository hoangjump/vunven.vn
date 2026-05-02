'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ServerCrash, Home, RefreshCw, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to error reporting service
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gradient-to-br from-gray-50 to-slate-100 px-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mb-8">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center">
            <ServerCrash className="w-12 h-12 text-gray-600" />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          Có lỗi xảy ra
        </h2>
        
        {/* Description */}
        <p className="text-gray-600 mb-8">
          Hệ thống đang gặp sự cố. Đội ngũ kỹ thuật đã được thông báo 
          và đang khắc phục. Xin vui lòng thử lại.
        </p>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <p className="text-sm text-blue-700">
            <strong>💡 Mẹo:</strong> Thử làm mới trang hoặc quay lại sau vài phút.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            variant="outline" 
            onClick={() => reset()}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Thử lại
          </Button>
          <Button asChild className="gap-2 bg-primary">
            <Link href="/">
              <Home className="w-4 h-4" />
              Về trang chủ
            </Link>
          </Button>
        </div>

        {/* Support Link */}
        <div className="mt-6">
          <Link 
            href="https://t.me/vunven_support" 
            target="_blank"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Liên hệ hỗ trợ
          </Link>
        </div>

        {/* Footer */}
        <p className="mt-8 text-xs text-gray-400">
          VunVen.vn - Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam
        </p>
      </div>
    </div>
  );
}
