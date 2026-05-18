'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';
import {
  Loader2,
  MessageCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import api from '@/lib/api';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

function MessengerConnectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, accessToken, user, logout } = useAuthStore();

  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Đang xác thực...');
  const [isLinking, setIsLinking] = useState(false);

  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      setMessage('Không tìm thấy token liên kết');
      return;
    }
    verifyToken();
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await fetch(`${API_URL}/messenger-bot/link/${token}`);

      if (!response.ok) {
        setStatus('invalid');
        setMessage('Link liên kết không hợp lệ hoặc đã hết hạn');
        return;
      }

      const data = await response.json();

      if (data.valid) {
        if (!isAuthenticated) {
          const callbackUrl = encodeURIComponent(`/connect/messenger?token=${token}`);
          router.push(`/login?callback=${callbackUrl}`);
          return;
        }
        setStatus('valid');
        setMessage('Xác nhận liên kết tài khoản Messenger với Vun Vén?');
      } else {
        setStatus('invalid');
        setMessage('Link liên kết không hợp lệ');
      }
    } catch (error) {
      console.error('Verify token error:', error);
      setStatus('invalid');
      setMessage('Không thể xác thực link liên kết. Vui lòng thử lại.');
    }
  };

  const handleConfirmLink = async () => {
    if (!token) return;

    if (!accessToken) {
      const callbackUrl = encodeURIComponent(`/connect/messenger?token=${token}`);
      router.push(`/login?callback=${callbackUrl}`);
      return;
    }

    setIsLinking(true);

    try {
      const response = await api.post(`/messenger-bot/link/${token}`);

      if (response.data?.success) {
        setStatus('success');
        setMessage('Liên kết thành công! Bạn có thể đóng trang này và quay lại Messenger.');
      } else {
        setStatus('error');
        setMessage(response.data?.message || 'Liên kết thất bại. Vui lòng thử lại.');
      }
    } catch (error: unknown) {
      const axiosErr = error as { response?: { status?: number; data?: { message?: string } } };
      console.error('Link error:', error);
      if (axiosErr?.response?.status === 401) {
        logout();
        const callbackUrl = encodeURIComponent(`/connect/messenger?token=${token}`);
        router.push(`/login?callback=${callbackUrl}`);
        return;
      }
      setStatus('error');
      setMessage(axiosErr?.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setIsLinking(false);
    }
  };

  const handleRetry = () => {
    setStatus('loading');
    verifyToken();
  };

  const renderIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-10 w-10 text-[var(--vv-primary)] animate-spin" />;
      case 'valid':
        return <MessageCircle className="h-10 w-10 text-[var(--vv-primary)]" />;
      case 'success':
        return <CheckCircle2 className="h-10 w-10 text-[var(--vv-success)]" />;
      case 'invalid':
      case 'error':
        return <XCircle className="h-10 w-10 text-[var(--vv-error)]" />;
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <FadeInView direction="up" distance={20} className="w-full max-w-[480px]">
        {/* Card */}
        <div className="bg-canvas rounded-md shadow-card border border-hairline p-8">
          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 bg-surface-soft rounded-full flex items-center justify-center">
              {renderIcon()}
            </div>
          </div>

          {/* Title */}
          <h1 className="text-display-md text-ink text-center mb-2">
            {status === 'valid' && 'Liên kết Messenger'}
            {status === 'loading' && 'Đang xử lý...'}
            {status === 'success' && 'Thành công!'}
            {(status === 'invalid' || status === 'error') && 'Không thể liên kết'}
          </h1>

          {/* Message */}
          <p className="text-body-md text-vv-textMuted text-center mb-6">
            {message}
          </p>

          {/* Content by status */}
          {status === 'valid' && user && (
            <div className="space-y-4">
              {/* User info */}
              <div className="bg-surface-soft rounded-sm p-4 border border-hairline text-center">
                <p className="text-caption text-vv-textMuted">Đăng nhập với</p>
                <p className="text-title-md text-ink mt-1">{user.email || user.fullName}</p>
              </div>

              {/* Primary CTA */}
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={handleConfirmLink}
                disabled={isLinking}
              >
                {isLinking ? (
                  <><Loader2 className="h-4 w-4 animate-spin" />Đang liên kết...</>
                ) : (
                  <><CheckCircle2 className="h-4 w-4" />Xác nhận liên kết</>
                )}
              </Button>

              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={() => router.push('/dashboard')}
              >
                Hủy
              </Button>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <p className="text-body-sm text-vv-textMuted text-center">
                Tài khoản Messenger của bạn đã được liên kết với Vun Vén.
                Bạn có thể nhắn tin trực tiếp trên Messenger để tra cứu thông tin.
              </p>
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => router.push('/dashboard')}
              >
                Về trang chủ
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {(status === 'invalid' || status === 'error') && (
            <div className="space-y-3">
              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={handleRetry}
              >
                <RefreshCw className="h-4 w-4" />
                Thử lại
              </Button>
              <Button
                variant="tertiary"
                size="sm"
                className="w-full"
                onClick={() => router.push('/dashboard')}
              >
                Về trang chủ
              </Button>
            </div>
          )}
        </div>

        {/* Footer note */}
        <p className="text-center text-caption-sm text-vv-textMuted mt-4">
          Liên kết Messenger giúp bạn tra cứu thông tin hạt gạo thưởng nhanh chóng
        </p>
      </FadeInView>
    </div>
  );
}

export default function MessengerConnectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--vv-primary)]" />
      </div>
    }>
      <MessengerConnectContent />
    </Suspense>
  );
}
