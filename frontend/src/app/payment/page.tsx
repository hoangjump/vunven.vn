'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth.store';
import { getApiBaseUrl } from '@/lib/utils';
import { Loader2, AlertCircle, QrCode, Copy, Check, Clock, Banknote } from 'lucide-react';

const API_URL = getApiBaseUrl();

function PageLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="h-10 w-10 border-4 border-orange-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

interface PaymentData {
  orderCode: string;
  amount: number;
  qrUrl: string;
  bankInfo: { bankName: string; bankCode: string; accountNumber: string; accountName: string };
  transferContent: string;
}

function PaymentContent() {
  const searchParams = useSearchParams();
  const { isAuthenticated, user, accessToken } = useAuthStore();
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState<'NAP_TIEN' | 'MUA_XU'>('NAP_TIEN');
  const [loading, setLoading] = useState(false);
  const [loadingOrder, setLoadingOrder] = useState(!!searchParams.get('orderCode'));
  const [error, setError] = useState('');
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const suggestedAmounts = [50000, 100000, 200000, 500000, 1000000];

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Load existing payment from ?orderCode= param
  useEffect(() => {
    const orderCode = searchParams.get('orderCode');
    if (!orderCode) { setLoadingOrder(false); return; }
    if (!accessToken) return; // Wait for auth hydration

    const loadExisting = async () => {
      try {
        const res = await fetch(`${API_URL}/payment/${orderCode}`, {
          headers: { 'Authorization': `Bearer ${accessToken}` },
        });
        if (!res.ok) { setLoadingOrder(false); return; }
        const result = await res.json();
        const p = result?.data || result;

        if (p.paymentStatus === 'PAID') {
          setPaid(true);
          setPayment({ orderCode: p.orderCode, amount: Number(p.amount), qrUrl: '', bankInfo: { bankName: '', bankCode: '', accountNumber: '', accountName: '' }, transferContent: p.orderCode });
          setLoadingOrder(false);
          return;
        }

        if (p.paymentStatus === 'PENDING') {
          const qrUrl = p.checkoutUrl || `https://qr.sepay.vn/img?bank=MBBank&acc=088389&amount=${p.amount}&des=${p.orderCode}&template=qronly`;
          setPayment({
            orderCode: p.orderCode,
            amount: Number(p.amount),
            qrUrl,
            bankInfo: { bankName: 'MB Bank', bankCode: 'MBBank', accountNumber: '088389', accountName: 'VU VAN HOANG' },
            transferContent: p.orderCode,
          });
          startPolling(p.orderCode);
          startTimer(120 * 60);
        }
      } catch { /* ignore */ }
      setLoadingOrder(false);
    };

    loadExisting();
  }, [searchParams, accessToken]);

  const handleCreatePayment = async () => {
    const amountNum = parseInt(amount);
    if (!amountNum || amountNum < 1000) { setError('Số tiền tối thiểu là 1.000đ'); return; }
    if (amountNum > 50000000) { setError('Số tiền tối đa là 50.000.000đ'); return; }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/payment/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          amount: amountNum,
          description: paymentType === 'NAP_TIEN'
            ? `Nạp ${amountNum.toLocaleString('vi-VN')}đ`
            : `Mua hạt gạo ${amountNum.toLocaleString('vi-VN')}đ`,
          paymentType,
        }),
      });

      const data = await response.json();

      if (data.orderCode && data.qrUrl) {
        setPayment(data);
        startPolling(data.orderCode);
        startTimer(120 * 60); // 2 hours
      } else {
        setError(data.message || 'Không thể tạo thanh toán');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  // Poll payment status every 3s
  const startPolling = (orderCode: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/payment/check/${orderCode}`, {
          headers: { 'Authorization': `Bearer ${accessToken}` },
        });
        const data = await res.json();
        if (data.data?.status === 'PAID') {
          setPaid(true);
          if (pollRef.current) clearInterval(pollRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
        }
      } catch { /* ignore */ }
    }, 3000);
  };

  // Countdown timer
  const startTimer = (seconds: number) => {
    setTimeLeft(seconds);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          if (pollRef.current) clearInterval(pollRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle className="h-16 w-16 text-orange-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Cần đăng nhập</h1>
          <p className="text-gray-600 mb-6">Vui lòng đăng nhập để thực hiện thanh toán</p>
          <a href="/login?redirect=/payment" className="inline-block px-6 py-3 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 transition-colors">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    );
  }

  // SUCCESS SCREEN
  if (paid) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thành công! 🎉</h1>
          <p className="text-gray-600 mb-2">Số tiền: <strong className="text-orange-600">{payment?.amount.toLocaleString('vi-VN')}đ</strong></p>
          <p className="text-gray-500 text-sm mb-6">Mã: {payment?.orderCode}</p>
          <a href="/dashboard" className="inline-block px-6 py-3 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 transition-colors">
            Về Dashboard
          </a>
        </div>
      </div>
    );
  }

  // QR TRANSFER SCREEN
  if (payment) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-gradient-to-b from-orange-600 to-orange-500 text-white">
          <div className="max-w-lg mx-auto px-4 py-8 text-center">
            <QrCode className="h-8 w-8 mx-auto mb-2 text-orange-200" />
            <h1 className="text-2xl font-bold">Chuyển khoản ngân hàng</h1>
            <p className="text-orange-100 text-sm mt-1">Quét QR hoặc chuyển khoản thủ công</p>
          </div>
        </div>

        <div className="max-w-lg mx-auto px-4 -mt-4 pb-12">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            {/* QR Code */}
            <div className="p-6 text-center border-b border-gray-100">
              <img
                src={payment.qrUrl}
                alt="QR Thanh toán"
                className="w-56 h-56 mx-auto rounded-xl border border-gray-200"
              />
              <p className="text-sm text-gray-500 mt-3">Quét mã QR bằng app ngân hàng</p>
            </div>

            {/* Bank Info */}
            <div className="p-6 space-y-3">
              <InfoRow label="Ngân hàng" value={payment.bankInfo.bankName} />
              <InfoRow
                label="Số tài khoản"
                value={payment.bankInfo.accountNumber}
                copyable
                copied={copied === 'acc'}
                onCopy={() => copyToClipboard(payment.bankInfo.accountNumber, 'acc')}
              />
              <InfoRow label="Chủ tài khoản" value={payment.bankInfo.accountName} />
              <InfoRow
                label="Số tiền"
                value={`${payment.amount.toLocaleString('vi-VN')}đ`}
                copyable
                copied={copied === 'amount'}
                onCopy={() => copyToClipboard(String(payment.amount), 'amount')}
                highlight
              />
              <InfoRow
                label="Nội dung CK"
                value={payment.transferContent}
                copyable
                copied={copied === 'content'}
                onCopy={() => copyToClipboard(payment.transferContent, 'content')}
                highlight
                mono
              />
            </div>

            {/* Status */}
            <div className="px-6 pb-6">
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-orange-600 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-orange-800">Đang chờ chuyển khoản...</p>
                  <p className="text-xs text-orange-600">Tự động xác nhận sau khi nhận tiền</p>
                </div>
                {timeLeft > 0 && (
                  <div className="flex items-center gap-1 text-orange-700">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm font-mono font-medium">{formatTime(timeLeft)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Warning */}
            <div className="px-6 pb-6">
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-600">
                ⚠️ <strong>Quan trọng:</strong> Nội dung chuyển khoản phải chính xác <strong>{payment.transferContent}</strong> để hệ thống tự động xác nhận.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Loading existing order
  if (loadingOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-600 mx-auto mb-4" />
          <p className="text-gray-600">Đang tải thông tin thanh toán...</p>
        </div>
      </div>
    );
  }

  // CREATE PAYMENT FORM
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-b from-orange-600 to-orange-500 text-white">
        <div className="max-w-lg mx-auto px-4 py-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl mb-4">
            <Banknote className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Nạp Tiền</h1>
          <p className="text-orange-100">Chuyển khoản ngân hàng — xác nhận tự động</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-6 pb-12">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          {/* Payment Type */}
          <div className="flex gap-2 mb-6">
            <button onClick={() => setPaymentType('NAP_TIEN')} className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${paymentType === 'NAP_TIEN' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              💰 Nạp Tiền
            </button>
            <button onClick={() => setPaymentType('MUA_XU')} className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${paymentType === 'MUA_XU' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              🪙 Mua hạt gạo
            </button>
          </div>

          {/* Balance */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6 flex justify-between items-center">
            <span className="text-gray-600">Số dư:</span>
            <span className="text-2xl font-bold text-gray-900">{(user?.balance || 0).toLocaleString('vi-VN')}đ</span>
          </div>

          {/* Amount Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Số tiền (VNĐ)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Nhập số tiền..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-lg font-semibold focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
            />
          </div>

          {/* Suggested */}
          <div className="grid grid-cols-5 gap-2 mb-6">
            {suggestedAmounts.map((s) => (
              <button key={s} onClick={() => setAmount(s.toString())} className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${amount === s.toString() ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                {(s / 1000).toFixed(0)}K
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" /><span>{error}</span>
            </div>
          )}

          <button onClick={handleCreatePayment} disabled={loading || !amount} className="w-full py-4 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2">
            {loading ? (<><Loader2 className="h-5 w-5 animate-spin" />Đang tạo...</>) : (<><QrCode className="h-5 w-5" />Tạo QR thanh toán</>)}
          </button>

          <div className="mt-6 p-4 bg-blue-50 rounded-xl text-sm text-blue-700">
            <p className="font-medium mb-1">💡 Thông tin:</p>
            <ul className="space-y-1 text-blue-600">
              <li>• Chuyển khoản ngân hàng — xác nhận tự động</li>
              <li>• QR code hết hạn sau 2 giờ</li>
              <li>• Nội dung CK phải chính xác để hệ thống nhận</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component
function InfoRow({ label, value, copyable, copied, onCopy, highlight, mono }: {
  label: string; value: string; copyable?: boolean; copied?: boolean; onCopy?: () => void; highlight?: boolean; mono?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-lg ${highlight ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
      <span className="text-sm text-gray-500">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`text-sm font-semibold ${highlight ? 'text-orange-700' : 'text-gray-900'} ${mono ? 'font-mono tracking-wider' : ''}`}>
          {value}
        </span>
        {copyable && (
          <button onClick={onCopy} className="p-1 hover:bg-gray-200 rounded transition-colors" title="Sao chép">
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-gray-400" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PaymentContent />
    </Suspense>
  );
}
