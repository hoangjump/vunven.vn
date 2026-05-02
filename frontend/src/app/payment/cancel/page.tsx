'use client';

import Link from 'next/link';
import { XCircle } from 'lucide-react';

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-6">
          <XCircle className="h-10 w-10 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán đã hủy</h1>
        <p className="text-gray-600 mb-6">
          Bạn đã hủy giao dịch thanh toán. Số tiền không bị trừ.
        </p>
        <div className="flex gap-3">
          <Link
            href="/payment"
            className="flex-1 px-6 py-3 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 transition-colors"
          >
            Thử lại
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-300 transition-colors"
          >
            Về Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
