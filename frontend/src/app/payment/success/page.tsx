'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { getApiBaseUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';

const API_URL = getApiBaseUrl();

export default function PaymentSuccessPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderCode = params.get('orderCode');

    if (orderCode) {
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
      setStatus('success');
    }
  }, []);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <FadeInView>
        <div className="bg-canvas rounded-md shadow-card border border-hairline p-8 max-w-[480px] w-full text-center">
          {status === 'loading' && (
            <>
              <Loader2 className="h-12 w-12 text-vv-orange mx-auto mb-6 animate-spin" />
              <h1 className="text-display-md text-ink mb-2">Đang xác thực...</h1>
              <p className="text-body-md text-vv-textMuted">Vui lòng chờ trong giây lát</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-surface-soft rounded-full mb-6">
                <Check className="h-8 w-8 text-vv-success" />
              </div>
              <h1 className="text-display-md text-ink mb-2">Thanh toán thành công!</h1>
              <p className="text-body-md text-vv-textMuted mb-6">
                Số tiền đã được nạp vào tài khoản của bạn.
              </p>
              <Button variant="primary" size="md" className="w-full" asChild>
                <Link href="/dashboard">Về trang Dashboard</Link>
              </Button>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-surface-soft rounded-full mb-6">
                <AlertCircle className="h-8 w-8 text-vv-error" />
              </div>
              <h1 className="text-display-md text-ink mb-2">Có lỗi xảy ra</h1>
              <p className="text-body-md text-vv-textMuted mb-6">
                Không thể xác thực trạng thái thanh toán. Vui lòng liên hệ support.
              </p>
              <Button variant="secondary" size="md" className="w-full" asChild>
                <Link href="/dashboard">Về trang Dashboard</Link>
              </Button>
            </>
          )}
        </div>
      </FadeInView>
    </div>
  );
}
