'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getToken } from '@/lib/auth-cookies';
import { getApiBaseUrl } from '@/lib/api';

const MAIN_SITE = 'https://vunven.vn';

interface PaymentData {
  orderCode: string;
  amount: number;
  description: string;
  paymentStatus: string;
  paymentType: string;
  paidAt?: string;
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const [payment, setPayment] = useState<PaymentData | null>(null);

  useEffect(() => {
    const orderCode = searchParams.get('orderCode');
    if (orderCode) {
      verifyPayment(orderCode);
    } else {
      setStatus('failed');
    }
  }, [searchParams]);

  const verifyPayment = async (orderCode: string) => {
    try {
      const API_URL = getApiBaseUrl();
      const token = getToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const response = await fetch(`${API_URL}/payment/${orderCode}`, { headers });
      if (response.ok) {
        const result = await response.json();
        const data = result.data || result;
        setPayment(data);
        if (data.paymentStatus === 'PAID') {
          setStatus('success');
        } else {
          setStatus('failed');
        }
      } else {
        setStatus('failed');
      }
    } catch {
      setStatus('failed');
    }
  };

  const isPartnerSub = payment?.paymentType === 'PARTNER_SUB';

  const getRedirectUrl = () => {
    if (isPartnerSub) return `${MAIN_SITE}/partner/dashboard/subscription`;
    return `${MAIN_SITE}/dashboard/wallet`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white shadow-sm">
        <div className="container mx-auto flex h-14 items-center justify-center gap-3 px-4">
          <a href={MAIN_SITE}>
            <img src="/logo-vunven.svg" alt="Vun Vén" className="h-8 w-auto" />
          </a>
          <span className="text-gray-300 text-lg font-light">|</span>
          <img src="https://payos.vn/docs/img/logo.svg" alt="PayOS" className="h-6 w-auto" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4">
        {status === 'loading' && (
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
            <div className="w-16 h-16 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Đang xác thực...</h2>
            <p className="text-gray-600">Vui lòng chờ trong giây lát</p>
          </div>
        )}

        {status === 'success' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-10 max-w-lg w-full text-center relative overflow-hidden">
            {/* Decorative top gradient */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-green-400 via-emerald-500 to-teal-500" />

            {/* Confetti-like dots */}
            <div className="absolute top-6 left-8 w-2 h-2 bg-green-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="absolute top-10 right-12 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
            <div className="absolute top-16 left-16 w-1 h-1 bg-teal-300 rounded-full animate-bounce" style={{ animationDelay: '400ms' }} />

            {/* Success icon */}
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="absolute inset-0 bg-green-100 rounded-full animate-ping opacity-30" />
              <div className="relative w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/30">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            {isPartnerSub ? (
              <>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  Cảm ơn quý khách đã thanh toán!
                </h1>
                <p className="text-gray-500 mb-6">
                  Gói dịch vụ của bạn đã được kích hoạt thành công
                </p>

                {/* Subscription details card */}
                <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-5 mb-6 border border-orange-200/60 text-left">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Gói đã kích hoạt</p>
                      <p className="font-bold text-gray-900">{payment?.description || 'Partner'}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider">Mã đơn</p>
                      <p className="font-mono font-semibold text-gray-800 text-sm">{payment?.orderCode}</p>
                    </div>
                    <div className="bg-white/70 rounded-xl p-3">
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider">Số tiền</p>
                      <p className="font-bold text-orange-600 text-sm">
                        {payment?.amount ? new Intl.NumberFormat('vi-VN').format(payment.amount) : '0'}đ
                      </p>
                    </div>
                  </div>
                  {payment?.paidAt && (
                    <p className="text-xs text-gray-400 mt-3 text-center">
                      Thanh toán lúc {new Date(payment.paidAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>

                <a
                  href={getRedirectUrl()}
                  className="inline-flex items-center justify-center gap-2 w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white px-6 py-3.5 rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-orange-500/25"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  Đi tới trang quản lý gói
                </a>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Thanh toán thành công!</h1>
                <p className="text-gray-500 mb-6">Cảm ơn bạn đã sử dụng dịch vụ Vun Vén</p>

                {/* Order details */}
                <div className="bg-gray-50 rounded-2xl p-5 mb-6 text-left">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider">Mã đơn hàng</p>
                      <p className="font-mono font-semibold text-gray-800 text-sm">{payment?.orderCode}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider">Số tiền</p>
                      <p className="font-bold text-green-600 text-sm">
                        {payment?.amount ? new Intl.NumberFormat('vi-VN').format(payment.amount) : '0'}đ
                      </p>
                    </div>
                  </div>
                  {payment?.paidAt && (
                    <p className="text-xs text-gray-400 mt-3 text-center">
                      Thanh toán lúc {new Date(payment.paidAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>

                <a
                  href={getRedirectUrl()}
                  className="inline-flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3.5 rounded-xl font-semibold hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-green-500/25"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  Xem ví của tôi
                </a>
              </>
            )}

            {/* Security badge */}
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400">
              <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Được đảm bảo bởi PayOS | vunven.vn</span>
            </div>
          </div>
        )}

        {status === 'failed' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-10 max-w-lg w-full text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-400 to-orange-400" />

            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Thanh toán thất bại</h1>
            <p className="text-gray-500 mb-8">Không thể xác thực giao dịch. Vui lòng thử lại hoặc liên hệ hỗ trợ.</p>

            <div className="flex gap-3">
              <a
                href="/"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-all"
              >
                Thử lại
              </a>
              <a
                href={MAIN_SITE}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white py-3 rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all shadow-lg shadow-orange-500/25"
              >
                Về trang chủ
              </a>
            </div>
          </div>
        )}
      </main>

      {/* Minimal footer */}
      <footer className="border-t bg-white py-4 text-center text-xs text-gray-400">
        &copy; {new Date().getFullYear()} VunVen. Tất cả quyền được bảo lưu.
      </footer>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-white p-4">
        <div className="w-16 h-16 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
