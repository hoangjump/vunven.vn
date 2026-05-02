'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

export default function PaymentSuccessPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    // Get order code from URL
    const params = new URLSearchParams(window.location.search);
    const orderCode = params.get('orderCode');

    if (orderCode) {
      // Verify payment status with API
      fetch(`${API_URL}/payment/${orderCode}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.paymentStatus === 'PAID') {
            setStatus('success');
          } else {
            setStatus('error');
          }
        })
        .catch(() => setStatus('error'));
    } else {
      setStatus('success'); // Assume success if no order code
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="h-20 w-20 text-orange-600 mx-auto mb-6 animate-spin" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Đang xác thực...</h1>
            <p className="text-gray-600">Vui lòng chờ trong giây lát</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
              <Check className="h-10 w-10 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thành công!</h1>
            <p className="text-gray-600 mb-6">
              Số tiền đã được nạp vào tài khoản của bạn.
            </p>
            <Link
              href="/dashboard"
              className="inline-block px-6 py-3 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 transition-colors"
            >
              Về trang Dashboard
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-6">
              <span className="text-4xl">⚠️</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Có lỗi xảy ra</h1>
            <p className="text-gray-600 mb-6">
              Không thể xác thực trạng thái thanh toán. Vui lòng liên hệ support.
            </p>
            <Link
              href="/dashboard"
              className="inline-block px-6 py-3 bg-gray-600 text-white font-semibold rounded-xl hover:bg-gray-700 transition-colors"
            >
              Về trang Dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
