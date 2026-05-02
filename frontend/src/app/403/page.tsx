'use client';

import Link from 'next/link';
import { ShieldX, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 px-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mb-8">
          <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center">
            <ShieldX className="w-12 h-12 text-red-600" />
          </div>
        </div>

        {/* Error Code */}
        <p className="text-6xl font-bold text-red-600 mb-4" aria-hidden="true">403</p>
        
        {/* Title */}
        <h1 className="text-2xl font-semibold text-gray-800 mb-4">
          Truy cập bị từ chối
        </h1>
        
        {/* Description */}
        <p className="text-gray-600 mb-8">
          Bạn không có quyền truy cập vào trang này. 
          Nếu bạn cho rằng đây là lỗi, vui lòng liên hệ với chúng tôi.
        </p>

        {/* Warning Box */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
          <p className="text-sm text-red-700">
            <strong>⚠️ Lưu ý:</strong> Mọi hoạt động truy cập trái phép đều được ghi nhận và có thể bị xử lý theo quy định của pháp luật.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            variant="outline" 
            onClick={() => window.history.back()}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>
          <Button asChild className="gap-2 bg-primary">
            <Link href="/">
              <Home className="w-4 h-4" />
              Về trang chủ
            </Link>
          </Button>
        </div>

        {/* Footer */}
        <p className="mt-8 text-xs text-gray-400">
          VunVen.vn - Nền tảng hạt gạo thưởng mua sắm hàng đầu Việt Nam
        </p>
      </div>
    </div>
  );
}
