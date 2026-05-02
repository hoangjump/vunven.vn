'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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

    // Verify token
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
        // Check if user is logged in
        if (!isAuthenticated) {
          // Redirect to login with callback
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
    
    // If no accessToken, redirect to login
    if (!accessToken) {
      const callbackUrl = encodeURIComponent(`/connect/messenger?token=${token}`);
      router.push(`/login?callback=${callbackUrl}`);
      return;
    }
    
    setIsLinking(true);
    
    try {
      // Use api instance which has auto token refresh
      const response = await api.post(`/messenger-bot/link/${token}`);

      if (response.data?.success) {
        setStatus('success');
        setMessage('Liên kết thành công! Bạn có thể đóng trang này và quay lại Messenger.');
      } else {
        setStatus('error');
        setMessage(response.data?.message || 'Liên kết thất bại. Vui lòng thử lại.');
      }
    } catch (error: any) {
      console.error('Link error:', error);
      if (error?.response?.status === 401) {
        // Token expired and refresh failed - redirect to login
        logout();
        const callbackUrl = encodeURIComponent(`/connect/messenger?token=${token}`);
        router.push(`/login?callback=${callbackUrl}`);
        return;
      }
      setStatus('error');
      setMessage(error?.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setIsLinking(false);
    }
  };

  const handleRetry = () => {
    setStatus('loading');
    verifyToken();
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />;
      case 'valid':
        return <MessageCircle className="h-12 w-12 text-blue-500" />;
      case 'success':
        return <CheckCircle2 className="h-12 w-12 text-green-500" />;
      case 'invalid':
      case 'error':
        return <XCircle className="h-12 w-12 text-red-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return 'border-green-200 bg-green-50';
      case 'invalid':
      case 'error':
        return 'border-red-200 bg-red-50';
      default:
        return 'border-blue-200 bg-blue-50';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className={`border-2 ${getStatusColor()}`}>
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              {getStatusIcon()}
            </div>
            <CardTitle className="text-xl">
              {status === 'valid' && 'Liên kết Messenger'}
              {status === 'loading' && 'Đang xử lý...'}
              {status === 'success' && 'Thành công!'}
              {(status === 'invalid' || status === 'error') && 'Không thể liên kết'}
            </CardTitle>
            <CardDescription className="text-base mt-2">
              {message}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {status === 'valid' && user && (
              <div className="text-center space-y-4">
                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-sm text-gray-500">Đăng nhập với</p>
                  <p className="font-medium">{user.email || user.fullName}</p>
                </div>
                
                <div className="flex flex-col gap-3">
                  <Button
                    onClick={handleConfirmLink}
                    disabled={isLinking}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {isLinking ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang liên kết...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Xác nhận liên kết
                      </>
                    )}
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => router.push('/dashboard')}
                    className="w-full"
                  >
                    Hủy
                  </Button>
                </div>
              </div>
            )}

            {status === 'success' && (
              <div className="text-center space-y-4">
                <p className="text-sm text-gray-600">
                  Tài khoản Messenger của bạn đã được liên kết với Vun Vén.
                  Bạn có thể nhắn tin trực tiếp trên Messenger để tra cứu thông tin.
                </p>
                
                <Button
                  onClick={() => router.push('/dashboard')}
                  className="w-full"
                >
                  Về trang chủ
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}

            {(status === 'invalid' || status === 'error') && (
              <div className="flex flex-col gap-3">
                <Button
                  variant="outline"
                  onClick={handleRetry}
                  className="w-full"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Thử lại
                </Button>
                
                <Button
                  variant="link"
                  onClick={() => router.push('/dashboard')}
                  className="w-full text-gray-500"
                >
                  Về trang chủ
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-sm text-gray-500 mt-4">
          Liên kết Messenger giúp bạn tra cứu thông tin hạt gạo thưởng nhanh chóng
        </p>
      </motion.div>
    </div>
  );
}

export default function MessengerConnectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    }>
      <MessengerConnectContent />
    </Suspense>
  );
}
