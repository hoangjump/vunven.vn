'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getToken, getAuthCookies, setAuthCookies, clearAuthCookies } from '@/lib/auth-cookies';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { getApiBaseUrl } from '@/lib/api';

interface User {
  id: number;
  email: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  balance?: number;
  coins?: number;
}

interface PaymentInfo {
  orderCode: string;
  amount: number;
  qrUrl: string;
  bankInfo: {
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
  };
  transferContent: string;
}

const MAIN_SITE = 'https://vunven.vn';

function PaymentContent() {
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('Nạp tiền vào tài khoản');
  const [paymentType, setPaymentType] = useState<'NAP_TIEN' | 'MUA_XU'>('NAP_TIEN');
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const API_URL = getApiBaseUrl();

  useEffect(() => {
    const checkAuth = async () => {
      let token = getToken();
      if (!token) { setLoading(false); return; }
      try {
        let res = await fetch(`${API_URL}/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        // Token expired -> try refresh
        if (res.status === 401) {
          const { refreshToken } = getAuthCookies();
          if (refreshToken) {
            try {
              const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken }),
              });
              if (refreshRes.ok) {
                const refreshData = await refreshRes.json();
                const data = refreshData.data || refreshData;
                const newAccessToken = data.accessToken;
                const newRefreshToken = data.refreshToken || refreshToken;
                setAuthCookies(newAccessToken, newRefreshToken);
                token = newAccessToken;
                // Retry with new token
                res = await fetch(`${API_URL}/users/me`, {
                  headers: { 'Authorization': `Bearer ${newAccessToken}` },
                });
              } else {
                clearAuthCookies();
              }
            } catch {
              clearAuthCookies();
            }
          }
        }

        if (res.ok) {
          const data = await res.json();
          setUser(data.data || data);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Handle orderCode param - load existing payment
  useEffect(() => {
    const orderCodeParam = searchParams.get('orderCode');
    if (orderCodeParam && user) {
      const loadExistingPayment = async () => {
        try {
          const token = getToken();
          const res = await fetch(`${API_URL}/payment/${orderCodeParam}`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (res.ok) {
            const result = await res.json();
            const payment = result?.data || result;
            const payosData = payment.payosData || {};
            if (payment.paymentStatus === 'PAID') {
              setMessage('Thanh toán đã hoàn tất! Đang chuyển hướng...');
              setTimeout(() => { window.location.href = `${MAIN_SITE}/partner/dashboard/subscription`; }, 2000);
              return;
            }
            // For existing payments, checkoutUrl is now the SePay QR URL
            setPaymentInfo({
              orderCode: payment.orderCode,
              amount: payment.amount,
              qrUrl: payment.checkoutUrl || '',
              bankInfo: {
                bankName: payosData.bankName || '',
                bankCode: payosData.bankCode || '',
                accountNumber: payosData.accountNumber || '',
                accountName: payosData.accountName || '',
              },
              transferContent: payosData.paymentCode || payment.orderCode || '',
            });
            setPolling(true);
          }
        } catch (error) {
          console.error('Failed to load payment:', error);
        }
      };
      loadExistingPayment();
    }

    const amountParam = searchParams.get('amount');
    if (amountParam) setAmount(amountParam);
  }, [searchParams, user]);

  // Poll for payment status every 3s
  useEffect(() => {
    if (paymentInfo && polling) {
      pollingRef.current = setInterval(async () => {
        try {
          const token = getToken();
          const res = await fetch(`${API_URL}/payment/check/${paymentInfo.orderCode}`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            const status = data?.data?.paymentStatus || data?.paymentStatus;
            if (status === 'PAID') {
              setPolling(false);
              setPaymentInfo(null);
              const pType = data?.data?.paymentType || data?.paymentType;
              const redirectUrl = pType === 'PARTNER_SUB'
                ? `${MAIN_SITE}/partner/dashboard/subscription`
                : `${MAIN_SITE}/dashboard/wallet`;
              setMessage('Thanh toán thành công! Đang chuyển hướng...');
              setTimeout(() => {
                window.location.href = redirectUrl;
              }, 3000);
            }
          }
        } catch { /* ignore */ }
      }, 3000);
    }
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [paymentInfo, polling]);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(null), 2000);
  };

  const createPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountValue = parseInt(amount);
    if (!amountValue || amountValue < 1000) {
      setMessage('Số tiền phải từ 1.000đ trở lên');
      return;
    }

    setIsCreating(true);
    setPaymentInfo(null);
    setQrLoaded(false);

    try {
      const token = getToken();
      const res = await fetch(`${API_URL}/payment/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: amountValue, description, paymentType }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to create payment');
      }

      const result = await res.json();
      const data = result?.data || result;

      if (!data?.qrUrl) {
        throw new Error('Không nhận được mã QR từ server');
      }

      setPaymentInfo({
        orderCode: data.orderCode,
        amount: data.amount,
        qrUrl: data.qrUrl,
        bankInfo: data.bankInfo,
        transferContent: data.transferContent,
      });
      setPolling(true);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại.';
      console.error('Payment error:', error);
      setMessage(errMsg);
    } finally {
      setIsCreating(false);
    }
  };

  const cancelPayment = async () => {
    if (!paymentInfo) return;
    if (!confirm('Bạn có chắc muốn huỷ giao dịch này?')) return;
    setIsCancelling(true);
    try {
      const token = getToken();
      const res = await fetch(`${API_URL}/payment/${paymentInfo.orderCode}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        setPolling(false);
        setPaymentInfo(null);
        setMessage('Giao dịch đã được huỷ.');
      } else {
        const err = await res.json();
        setMessage(err.message || 'Không thể huỷ giao dịch.');
      }
    } catch {
      setMessage('Không thể huỷ giao dịch. Vui lòng thử lại.');
    } finally {
      setIsCancelling(false);
    }
  };

  const quickAmounts = [10000, 20000, 50000, 100000, 200000, 500000];

  if (loading) {
    return (
      <>
        <Header />
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent"></div>
        </div>
        <Footer />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <div className="flex-1 bg-gradient-to-b from-orange-50 to-white">
          <div className="min-h-[60vh] flex items-center justify-center p-4">
            <div className="animate-fadeIn bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce-slow">
                <svg className="w-10 h-10 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Cần đăng nhập</h2>
              <p className="text-gray-600 mb-6">Vui lòng đăng nhập để tiếp tục thanh toán</p>
              <a
                href={`${MAIN_SITE}/login?redirect=${encodeURIComponent(window.location.href)}`}
                className="inline-block w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] text-center shadow-lg shadow-orange-500/25"
              >
                Đăng nhập
              </a>
              <p className="text-sm text-gray-500 mt-4">
                Chưa có tài khoản? <a href={`${MAIN_SITE}/register`} className="text-orange-500 hover:underline">Đăng ký ngay</a>
              </p>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (message) {
    const isSuccess = message.includes('thành công');
    const isCancelled = message.includes('huỷ');
    return (
      <>
        <Header />
        <div className={`flex-1 flex items-center justify-center p-4 ${
          isSuccess ? 'bg-gradient-to-br from-green-50 via-white to-emerald-50'
          : isCancelled ? 'bg-gradient-to-br from-gray-50 via-white to-slate-50'
          : 'bg-gradient-to-br from-orange-50 via-white to-amber-50'
        }`}>
          <div className="animate-fadeIn bg-white rounded-3xl shadow-2xl p-8 md:p-10 max-w-lg w-full text-center relative overflow-hidden">
            {/* Top accent bar */}
            <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${
              isSuccess ? 'from-green-400 via-emerald-500 to-teal-500'
              : isCancelled ? 'from-gray-300 via-slate-400 to-gray-300'
              : 'from-orange-400 via-amber-500 to-orange-400'
            }`} />

            {isSuccess ? (
              <>
                <div className="relative w-24 h-24 mx-auto mb-6">
                  <div className="absolute inset-0 bg-green-100 rounded-full animate-ping opacity-30" />
                  <div className="relative w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/30">
                    <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thành công!</h2>
                <p className="text-gray-500">{message}</p>
                <div className="mt-6 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full animate-progress" />
                </div>
              </>
            ) : isCancelled ? (
              <>
                <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-11 h-11 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 0a9 9 0 110 0m6 0a9 9 0 100 0" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Giao dịch đã huỷ</h2>
                <p className="text-gray-500 mb-2">Giao dịch của bạn đã được huỷ thành công.</p>
                <p className="text-sm text-gray-400 mb-8">Không có khoản nào bị trừ. Bạn có thể tạo giao dịch mới bất cứ lúc nào.</p>

                <div className="flex gap-3">
                  <button
                    onClick={() => setMessage('')}
                    className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-all duration-300"
                  >
                    Tạo giao dịch mới
                  </button>
                  <a
                    href={MAIN_SITE}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold hover:from-orange-600 hover:to-amber-600 transition-all duration-300 shadow-lg shadow-orange-500/25"
                  >
                    Về trang chủ
                  </a>
                </div>
              </>
            ) : (
              <>
                <div className="w-24 h-24 bg-gradient-to-br from-amber-50 to-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-11 h-11 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Không thể xử lý</h2>
                <p className="text-gray-500 mb-8">{message}</p>

                <div className="flex gap-3">
                  <button
                    onClick={() => setMessage('')}
                    className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-all duration-300"
                  >
                    Thử lại
                  </button>
                  <a
                    href={MAIN_SITE}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold hover:from-orange-600 hover:to-amber-600 transition-all duration-300 shadow-lg shadow-orange-500/25"
                  >
                    Về trang chủ
                  </a>
                </div>
              </>
            )}

            {/* Security badge */}
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400">
              <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Vun Vén | vunven.vn</span>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="flex-1 bg-gradient-to-b from-orange-50 via-white to-gray-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-sm animate-fadeIn">
            <a href={MAIN_SITE} className="text-gray-500 hover:text-orange-500 transition-colors">Trang chủ</a>
            <span className="text-gray-300">/</span>
            <span className="text-orange-500 font-medium">Thanh toán</span>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Left: Payment Form */}
            <div className="animate-slideUp bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-500 p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Nạp tiền vào tài khoản</h1>
              <p className="text-gray-500 text-sm mb-6">Chuyển khoản ngân hàng qua QR</p>

              <form onSubmit={createPayment} className="space-y-5">
                {/* Payment Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Loại thanh toán</label>
                  <div className="flex gap-2">
                    {(['NAP_TIEN', 'MUA_XU'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPaymentType(type)}
                        className={`flex-1 py-2.5 px-4 rounded-xl border-2 font-medium transition-all duration-300 ${
                          paymentType === type
                            ? 'border-orange-500 bg-orange-50 text-orange-600 shadow-sm shadow-orange-500/10'
                            : 'border-gray-200 text-gray-500 hover:border-orange-300 hover:text-orange-500'
                        }`}
                      >
                        {type === 'NAP_TIEN' ? 'Nạp tiền' : 'Mua hạt gạo'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Số tiền (VNĐ)</label>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {quickAmounts.map((amt, i) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAmount(amt.toString())}
                        style={{ animationDelay: `${i * 50}ms` }}
                        className={`animate-fadeIn py-2.5 px-3 rounded-xl border font-medium text-sm transition-all duration-300 transform hover:scale-[1.03] active:scale-[0.97] ${
                          amount === amt.toString()
                            ? 'border-orange-500 bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20'
                            : 'border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-500 hover:bg-orange-50'
                        }`}
                      >
                        {(amt / 1000).toLocaleString('vi-VN')}k
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min="1000"
                    step="1000"
                    placeholder="Nhập số tiền khác..."
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all duration-300"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nội dung</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Nội dung thanh toán..."
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all duration-300"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isCreating}
                  className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white py-3.5 rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all duration-300 transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25"
                >
                  {isCreating ? (
                    <>
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Đang tạo mã...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                      Tạo mã QR thanh toán
                    </>
                  )}
                </button>
              </form>

              {/* Security badges */}
              <div className="mt-6 flex items-center justify-center gap-4 text-xs text-gray-400">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span>SSL Encrypted</span>
                </div>
                <span className="text-gray-300">|</span>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Vun Vén</span>
                </div>
              </div>
            </div>

            {/* Right: QR Payment */}
            <div className="animate-slideUp animation-delay-100 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-500 p-6 relative overflow-hidden">
              {/* Decorative gradient */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500" />

              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Thông tin thanh toán</h2>
                {paymentInfo && (
                  <button
                    onClick={() => { setPaymentInfo(null); setPolling(false); setQrLoaded(false); }}
                    className="text-sm text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Đóng
                  </button>
                )}
              </div>

              {paymentInfo ? (
                <div className="animate-fadeIn space-y-4">
                  {/* QR Code from SePay */}
                  <div className="text-center">
                    <div className="relative inline-block">
                      {/* Glow effect */}
                      <div className="absolute -inset-1 bg-gradient-to-r from-orange-400 to-amber-400 rounded-2xl blur-sm opacity-20 animate-pulse-slow" />
                      <div className="relative bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
                        {/* QR loading skeleton */}
                        {!qrLoaded && (
                          <div className="w-56 h-56 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-3 border-orange-500 border-t-transparent" />
                          </div>
                        )}
                        <img
                          src={paymentInfo.qrUrl}
                          alt="QR Code thanh toán"
                          className={`w-56 h-56 transition-all duration-500 ${qrLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95 h-0 w-0'}`}
                          onLoad={() => setQrLoaded(true)}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-3 flex items-center justify-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      Mở app ngân hàng & quét mã QR
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-dashed border-gray-200" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-white px-4 text-xs text-gray-400 font-medium uppercase tracking-wider">hoặc chuyển khoản</span>
                    </div>
                  </div>

                  {/* Bank Info Cards */}
                  <div className="space-y-2.5">
                    {/* Bank */}
                    {paymentInfo.bankInfo.bankName && (
                      <div className="group flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-gray-50 to-white border border-gray-100 hover:border-orange-200 transition-all duration-300">
                        <div className="w-10 h-10 bg-gradient-to-br from-orange-100 to-amber-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                          <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-400 uppercase tracking-wider">Ngân hàng</p>
                          <p className="font-semibold text-gray-800">{paymentInfo.bankInfo.bankName}</p>
                        </div>
                      </div>
                    )}

                    {/* Account Number */}
                    {paymentInfo.bankInfo.accountNumber && (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-gray-50 to-white border border-gray-100 hover:border-orange-200 transition-all duration-300">
                        <div>
                          <p className="text-[11px] text-gray-400 uppercase tracking-wider">Số tài khoản</p>
                          <p className="font-mono font-bold text-lg text-gray-800 tracking-widest">{paymentInfo.bankInfo.accountNumber}</p>
                        </div>
                        <button
                          onClick={() => copyToClipboard(paymentInfo.bankInfo.accountNumber, 'account')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 ${
                            copied === 'account'
                              ? 'bg-green-500 text-white shadow-sm shadow-green-500/30'
                              : 'bg-orange-100 text-orange-600 hover:bg-orange-500 hover:text-white hover:shadow-sm hover:shadow-orange-500/30'
                          }`}
                        >
                          {copied === 'account' ? '✓ Đã chép' : 'Sao chép'}
                        </button>
                      </div>
                    )}

                    {/* Account Name */}
                    {paymentInfo.bankInfo.accountName && (
                      <div className="p-3 rounded-xl bg-gradient-to-r from-gray-50 to-white border border-gray-100">
                        <p className="text-[11px] text-gray-400 uppercase tracking-wider">Chủ tài khoản</p>
                        <p className="font-semibold text-gray-800">{paymentInfo.bankInfo.accountName}</p>
                      </div>
                    )}

                    {/* Amount - highlighted */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200/60 hover:border-orange-300 transition-all duration-300">
                      <div>
                        <p className="text-[11px] text-orange-500 uppercase tracking-wider font-medium">Số tiền</p>
                        <p className="font-bold text-xl bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                          {new Intl.NumberFormat('vi-VN').format(paymentInfo.amount)} VNĐ
                        </p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(paymentInfo.amount.toString(), 'amount')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 ${
                          copied === 'amount'
                            ? 'bg-green-500 text-white shadow-sm shadow-green-500/30'
                            : 'bg-orange-100 text-orange-600 hover:bg-orange-500 hover:text-white hover:shadow-sm hover:shadow-orange-500/30'
                        }`}
                      >
                        {copied === 'amount' ? '✓ Đã chép' : 'Sao chép'}
                      </button>
                    </div>

                    {/* Transfer Content */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/60 hover:border-blue-300 transition-all duration-300">
                      <div className="flex-1 mr-3">
                        <p className="text-[11px] text-blue-500 uppercase tracking-wider font-medium">Nội dung CK</p>
                        <p className="font-mono font-bold text-gray-800 break-all">{paymentInfo.transferContent}</p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(paymentInfo.transferContent, 'transfer')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 whitespace-nowrap ${
                          copied === 'transfer'
                            ? 'bg-green-500 text-white shadow-sm shadow-green-500/30'
                            : 'bg-blue-100 text-blue-600 hover:bg-blue-500 hover:text-white hover:shadow-sm hover:shadow-blue-500/30'
                        }`}
                      >
                        {copied === 'transfer' ? '✓ Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  {/* Warning */}
                  <div className="bg-amber-50/80 backdrop-blur-sm border border-amber-200/60 rounded-xl p-3">
                    <div className="flex gap-2">
                      <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-[11px] text-amber-700 leading-relaxed">
                        Vui lòng nhập <strong>chính xác</strong> nội dung chuyển khoản <strong>&quot;{paymentInfo.transferContent}&quot;</strong> để hệ thống tự động xác nhận. Sai nội dung sẽ không được ghi nhận.
                      </p>
                    </div>
                  </div>

                  {/* Polling status */}
                  {polling && (
                    <div className="flex items-center justify-center gap-2 py-2">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-xs text-gray-500">Đang chờ thanh toán...</span>
                    </div>
                  )}

                  {/* Cancel button */}
                  <button
                    onClick={cancelPayment}
                    disabled={isCancelling}
                    className="w-full mt-2 py-2.5 rounded-xl border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50 hover:border-red-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isCancelling ? (
                      <>
                        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Đang huỷ...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Huỷ giao dịch
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="min-h-[400px] flex items-center justify-center">
                  {isCreating ? (
                    <div className="text-center">
                      <div className="relative w-20 h-20 mx-auto mb-4">
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-400 to-amber-400 animate-spin-slow opacity-20" />
                        <div className="absolute inset-2 rounded-xl bg-white flex items-center justify-center">
                          <svg className="w-8 h-8 text-orange-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                          </svg>
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 animate-pulse">Đang tạo mã thanh toán...</p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                        <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                      </div>
                      <p className="text-sm text-gray-400">Chọn số tiền & bấm tạo mã QR</p>
                      <p className="text-xs text-gray-300 mt-1">Quét QR bằng app ngân hàng để thanh toán</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Balance Card */}
          {user && user.balance !== undefined && (
            <div className="mt-6 animate-slideUp animation-delay-200 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-500 p-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-100 to-amber-100 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <span className="text-gray-600 font-medium">Số dư khả dụng</span>
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                  {new Intl.NumberFormat('vi-VN').format(user.balance)}đ
                </span>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-orange-50 to-white">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-400 to-amber-400 animate-ping opacity-20" />
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent" />
        </div>
      </div>
    }>
      <PaymentContent />
    </Suspense>
  );
}
