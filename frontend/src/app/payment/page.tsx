'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth.store';
import { getApiBaseUrl } from '@/lib/utils';
import { Loader2, AlertCircle, QrCode, Copy, Check, Clock, Banknote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ReservationCard } from '@/components/ui/reservation-card';
import { FadeInView } from '@/components/ui/fade-in-view';

const API_URL = getApiBaseUrl();

function PageLoading() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <div className="h-10 w-10 border-4 border-vv-orange border-t-transparent rounded-full animate-spin" />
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

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const orderCode = searchParams.get('orderCode');
    if (!orderCode) { setLoadingOrder(false); return; }
    if (!accessToken) return;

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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
        startTimer(120 * 60);
      } else {
        setError(data.message || 'Không thể tạo thanh toán');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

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

  // UNAUTHENTICATED
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <FadeInView>
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-8 max-w-[480px] w-full text-center">
            <AlertCircle className="h-12 w-12 text-vv-orange mx-auto mb-4" />
            <h1 className="text-display-md text-ink mb-2">Cần đăng nhập</h1>
            <p className="text-body-md text-vv-textMuted mb-6">Vui lòng đăng nhập để thực hiện thanh toán</p>
            <Button variant="primary" size="md" className="w-full" asChild>
              <a href="/login?redirect=/payment">Đăng nhập ngay</a>
            </Button>
          </div>
        </FadeInView>
      </div>
    );
  }

  // SUCCESS SCREEN
  if (paid) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <FadeInView>
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-8 max-w-[480px] w-full text-center">
            <div className="w-16 h-16 bg-surface-soft rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="h-8 w-8 text-vv-success" />
            </div>
            <h1 className="text-display-md text-ink mb-2">Thanh toán thành công! 🎉</h1>
            <p className="text-body-md text-vv-textMuted mb-1">
              Số tiền: <strong className="text-ink">{payment?.amount.toLocaleString('vi-VN')}đ</strong>
            </p>
            <p className="text-body-sm text-vv-textMuted mb-6">Mã: {payment?.orderCode}</p>
            <Button variant="primary" size="md" className="w-full" asChild>
              <a href="/dashboard">Về Dashboard</a>
            </Button>
          </div>
        </FadeInView>
      </div>
    );
  }

  // QR TRANSFER SCREEN
  if (payment) {
    return (
      <div className="min-h-screen bg-canvas py-8">
        <div className="max-w-[480px] mx-auto px-4 space-y-6">
          <FadeInView>
            {/* Price prominent */}
            <div className="text-center mb-2">
              <QrCode className="h-6 w-6 mx-auto mb-2 text-vv-textMuted" />
              <p className="text-display-md text-ink">{payment.amount.toLocaleString('vi-VN')}đ</p>
              <p className="text-body-sm text-vv-textMuted mt-1">Chuyển khoản ngân hàng</p>
            </div>
          </FadeInView>

          <FadeInView delay={0.1}>
            <div className="bg-canvas rounded-md shadow-card border border-hairline overflow-hidden">
              {/* QR Code */}
              <div className="p-6 text-center border-b border-hairline">
                <img
                  src={payment.qrUrl}
                  alt="QR Thanh toán"
                  className="w-56 h-56 mx-auto rounded-sm border border-hairline"
                />
                <p className="text-body-sm text-vv-textMuted mt-3">Quét mã QR bằng app ngân hàng</p>
              </div>

              {/* Bank Info — stacked fields */}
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

              {/* Fee breakdown */}
              <div className="border-t border-hairline mx-6 pt-4 pb-6 space-y-2">
                <div className="flex justify-between text-body-sm">
                  <span className="text-vv-textMuted">Phí giao dịch</span>
                  <span className="text-vv-success">Miễn phí</span>
                </div>
                <div className="flex justify-between text-body-sm">
                  <span className="text-vv-textMuted">Thời gian xử lý</span>
                  <span className="text-ink">Tự động</span>
                </div>
              </div>
            </div>
          </FadeInView>

          <FadeInView delay={0.2}>
            {/* Status */}
            <div className="bg-surface-soft border border-hairline rounded-sm p-4 flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-vv-orange flex-shrink-0" />
              <div className="flex-1">
                <p className="text-caption text-ink">Đang chờ chuyển khoản...</p>
                <p className="text-caption-sm text-vv-textMuted">Tự động xác nhận sau khi nhận tiền</p>
              </div>
              {timeLeft > 0 && (
                <div className="flex items-center gap-1 text-vv-textMuted">
                  <Clock className="h-4 w-4" />
                  <span className="text-caption font-mono">{formatTime(timeLeft)}</span>
                </div>
              )}
            </div>
          </FadeInView>

          <FadeInView delay={0.3}>
            {/* Warning */}
            <div className="bg-surface-soft border border-hairline rounded-sm p-3 text-caption-sm text-vv-textMuted">
              ⚠️ <strong className="text-ink">Quan trọng:</strong> Nội dung chuyển khoản phải chính xác{' '}
              <strong className="text-ink font-mono">{payment.transferContent}</strong> để hệ thống tự động xác nhận.
            </div>
          </FadeInView>
        </div>
      </div>
    );
  }

  // Loading existing order
  if (loadingOrder) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-vv-orange mx-auto mb-4" />
          <p className="text-body-md text-vv-textMuted">Đang tải thông tin thanh toán...</p>
        </div>
      </div>
    );
  }

  // CREATE PAYMENT FORM — ReservationCard pattern
  return (
    <div className="min-h-screen bg-canvas py-8">
      <div className="max-w-[480px] mx-auto px-4 space-y-6">
        <FadeInView>
          {/* Header */}
          <div className="text-center">
            <Banknote className="h-6 w-6 mx-auto mb-2 text-vv-textMuted" />
            <h1 className="text-display-md text-ink">Nạp Tiền</h1>
            <p className="text-body-sm text-vv-textMuted mt-1">Chuyển khoản ngân hàng — xác nhận tự động</p>
          </div>
        </FadeInView>

        <FadeInView delay={0.1}>
          {/* ReservationCard-style form */}
          <div className="bg-canvas rounded-md shadow-card border border-hairline p-6 space-y-5">
            {/* Price prominent */}
            <div>
              <p className="text-display-md text-ink">
                {amount ? `${parseInt(amount).toLocaleString('vi-VN')}đ` : '0đ'}
              </p>
              <p className="text-body-sm text-vv-textMuted">
                Số dư hiện tại: {(user?.balance || 0).toLocaleString('vi-VN')}đ
              </p>
            </div>

            {/* Payment Type — stacked fields */}
            <div className="flex gap-2">
              <button
                onClick={() => setPaymentType('NAP_TIEN')}
                className={`flex-1 h-12 px-4 rounded-sm text-button-md font-medium transition-colors ${
                  paymentType === 'NAP_TIEN'
                    ? 'bg-vv-orange text-on-primary'
                    : 'bg-surface-soft text-ink border border-hairline hover:bg-surface-strong'
                }`}
              >
                💰 Nạp Tiền
              </button>
              <button
                onClick={() => setPaymentType('MUA_XU')}
                className={`flex-1 h-12 px-4 rounded-sm text-button-md font-medium transition-colors ${
                  paymentType === 'MUA_XU'
                    ? 'bg-vv-orange text-on-primary'
                    : 'bg-surface-soft text-ink border border-hairline hover:bg-surface-strong'
                }`}
              >
                🪙 Mua hạt gạo
              </button>
            </div>

            {/* Amount Input */}
            <TextInput
              label="Số tiền (VNĐ)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Nhập số tiền..."
              error={error || undefined}
              className="text-display-sm"
            />

            {/* Suggested amounts */}
            <div className="grid grid-cols-5 gap-2">
              {suggestedAmounts.map((s) => (
                <button
                  key={s}
                  onClick={() => { setAmount(s.toString()); setError(''); }}
                  className={`h-10 px-2 rounded-sm text-button-sm font-medium transition-colors ${
                    amount === s.toString()
                      ? 'bg-vv-orange text-on-primary'
                      : 'bg-surface-soft text-ink border border-hairline hover:bg-surface-strong'
                  }`}
                >
                  {(s / 1000).toFixed(0)}K
                </button>
              ))}
            </div>

            {/* Fee breakdown (hairline border-t) */}
            <div className="border-t border-hairline pt-4 space-y-2">
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Số tiền nạp</span>
                <span className="text-ink">{amount ? parseInt(amount).toLocaleString('vi-VN') : '—'}đ</span>
              </div>
              <div className="flex justify-between text-body-sm">
                <span className="text-vv-textMuted">Phí giao dịch</span>
                <span className="text-vv-success">Miễn phí</span>
              </div>
            </div>

            {/* Primary full-width CTA */}
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={handleCreatePayment}
              disabled={loading || !amount}
            >
              {loading ? (
                <><Loader2 className="h-5 w-5 animate-spin" />Đang tạo...</>
              ) : (
                <><QrCode className="h-5 w-5" />Tạo QR thanh toán</>
              )}
            </Button>
          </div>
        </FadeInView>

        <FadeInView delay={0.2}>
          {/* Info note */}
          <div className="bg-surface-soft rounded-sm border border-hairline p-4 text-caption-sm text-vv-textMuted">
            <p className="font-medium text-ink mb-1">💡 Thông tin:</p>
            <ul className="space-y-1">
              <li>• Chuyển khoản ngân hàng — xác nhận tự động</li>
              <li>• QR code hết hạn sau 2 giờ</li>
              <li>• Nội dung CK phải chính xác để hệ thống nhận</li>
            </ul>
          </div>
        </FadeInView>
      </div>
    </div>
  );
}

function InfoRow({ label, value, copyable, copied, onCopy, highlight, mono }: {
  label: string; value: string; copyable?: boolean; copied?: boolean; onCopy?: () => void; highlight?: boolean; mono?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-sm ${highlight ? 'bg-surface-soft border border-hairline' : 'bg-surface-soft'}`}>
      <span className="text-body-sm text-vv-textMuted">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`text-body-sm font-semibold text-ink ${mono ? 'font-mono tracking-wider' : ''}`}>
          {value}
        </span>
        {copyable && (
          <button onClick={onCopy} className="p-1 hover:bg-surface-strong rounded transition-colors" title="Sao chép">
            {copied ? <Check className="h-4 w-4 text-vv-success" /> : <Copy className="h-4 w-4 text-vv-textMuted" />}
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
