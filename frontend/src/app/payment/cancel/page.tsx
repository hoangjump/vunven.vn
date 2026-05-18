'use client';

import Link from 'next/link';
import { XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <FadeInView>
        <div className="bg-canvas rounded-md shadow-card border border-hairline p-8 max-w-[480px] w-full text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-surface-soft rounded-full mb-6">
            <XCircle className="h-8 w-8 text-vv-error" />
          </div>
          <h1 className="text-display-md text-ink mb-2">Thanh toán đã hủy</h1>
          <p className="text-body-md text-vv-textMuted mb-6">
            Bạn đã hủy giao dịch thanh toán. Số tiền không bị trừ.
          </p>
          <div className="flex gap-3">
            <Button variant="primary" size="md" className="flex-1" asChild>
              <Link href="/payment">Thử lại</Link>
            </Button>
            <Button variant="outline" size="md" className="flex-1" asChild>
              <Link href="/dashboard">Về Dashboard</Link>
            </Button>
          </div>
        </div>
      </FadeInView>
    </div>
  );
}
