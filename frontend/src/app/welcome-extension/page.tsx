'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Chrome,
  User,
  PartyPopper,
  ArrowRight,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import FadeIn from '@/components/animata/effects/fade-in';

interface ExtensionStatus {
  installed: boolean;
  version?: string;
  hasToken?: boolean;
  user?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

type SetupStep = 'checking' | 'no-extension' | 'no-login' | 'configuring' | 'success' | 'error';

export default function WelcomeExtensionPage() {
  const router = useRouter();
  const { isAuthenticated, user, isLoading: authLoading } = useAuthStore();
  const [step, setStep] = useState<SetupStep>('checking');
  const [extensionStatus, setExtensionStatus] = useState<ExtensionStatus>({ installed: false });
  const [error, setError] = useState<string | null>(null);
  const [isConfiguring, setIsConfiguring] = useState(false);
  const hasCheckedRef = useRef(false);

  // Check if extension is installed using DOM attribute (set by content script)
  const checkExtension = useCallback((): Promise<ExtensionStatus> => {
    return new Promise((resolve) => {
      // Method 1: Check for DOM attribute set by content script
      const extensionAttr = document.documentElement.getAttribute('data-vunven-extension');
      const versionAttr = document.documentElement.getAttribute('data-vunven-extension-version');
      
      if (extensionAttr === 'installed') {
        // Extension is installed, get status via postMessage
        const handleStatusResponse = (event: MessageEvent) => {
          if (event.data?.type === 'VUNVEN_STATUS_RESPONSE') {
            window.removeEventListener('message', handleStatusResponse);
            resolve({
              installed: true,
              version: versionAttr || undefined,
              hasToken: event.data.data?.hasToken || false,
              user: event.data.data?.user || null,
            });
          }
        };
        
        window.addEventListener('message', handleStatusResponse);
        window.postMessage({ type: 'VUNVEN_GET_STATUS' }, '*');
        
        // Timeout fallback
        setTimeout(() => {
          window.removeEventListener('message', handleStatusResponse);
          resolve({
            installed: true,
            version: versionAttr || undefined,
            hasToken: false,
            user: null,
          });
        }, 1000);
        return;
      }
      
      // Method 2: Listen for extension ready event
      const handleReady = (event: CustomEvent) => {
        window.removeEventListener('vunven-extension-ready', handleReady as EventListener);
        clearTimeout(timeout);
        
        // Get status
        const handleStatusResponse = (e: MessageEvent) => {
          if (e.data?.type === 'VUNVEN_STATUS_RESPONSE') {
            window.removeEventListener('message', handleStatusResponse);
            resolve({
              installed: true,
              version: event.detail?.version,
              hasToken: e.data.data?.hasToken || false,
              user: e.data.data?.user || null,
            });
          }
        };
        
        window.addEventListener('message', handleStatusResponse);
        window.postMessage({ type: 'VUNVEN_GET_STATUS' }, '*');
      };
      
      window.addEventListener('vunven-extension-ready', handleReady as EventListener);
      
      // Method 3: Send ping and wait for pong
      const handlePong = (event: MessageEvent) => {
        if (event.data?.type === 'VUNVEN_EXTENSION_PONG') {
          window.removeEventListener('message', handlePong);
          clearTimeout(timeout);
          
          // Get status
          const handleStatusResponse = (e: MessageEvent) => {
            if (e.data?.type === 'VUNVEN_STATUS_RESPONSE') {
              window.removeEventListener('message', handleStatusResponse);
              resolve({
                installed: true,
                version: event.data.data?.version,
                hasToken: e.data.data?.hasToken || false,
                user: e.data.data?.user || null,
              });
            }
          };
          
          window.addEventListener('message', handleStatusResponse);
          window.postMessage({ type: 'VUNVEN_GET_STATUS' }, '*');
        }
      };
      
      window.addEventListener('message', handlePong);
      window.postMessage({ type: 'VUNVEN_EXTENSION_PING' }, '*');
      
      // Timeout - no extension found
      const timeout = setTimeout(() => {
        window.removeEventListener('vunven-extension-ready', handleReady as EventListener);
        window.removeEventListener('message', handlePong);
        resolve({ installed: false });
      }, 1500);
    });
  }, []);

  // Configure extension with API token
  const configureExtension = useCallback(async () => {
    setIsConfiguring(true);
    setError(null);

    try {
      // Generate API token
      const res = await api.post('/users/api-token');
      const data = res.data?.data || res.data;
      
      if (!data?.token) {
        throw new Error('Không thể tạo API token');
      }

      // Get current user info for extension
      const currentUser = useAuthStore.getState().user;
      const extensionUser = currentUser ? {
        userId: currentUser.userId,
        email: currentUser.email,
        displayName: currentUser.fullName || currentUser.email?.split('@')[0],
        referralCode: currentUser.referralCode || `U${currentUser.userId}`,
        refCode: currentUser.referralCode || `U${currentUser.userId}`,
        avatar: currentUser.avatar,
      } : null;

      // Send token to extension via postMessage
      return new Promise<void>((resolve, reject) => {
        const handleResponse = (event: MessageEvent) => {
          if (event.data?.type === 'VUNVEN_TOKEN_SAVED') {
            window.removeEventListener('message', handleResponse);
            clearTimeout(timeout);
            
            if (event.data.data?.success) {
              setExtensionStatus((prev: ExtensionStatus) => ({
                ...prev,
                hasToken: true,
                user: event.data.data.user || extensionUser,
              }));
              setStep('success');
              resolve();
            } else {
              reject(new Error(event.data.data?.error || 'Không thể lưu token'));
            }
          }
        };
        
        window.addEventListener('message', handleResponse);
        window.postMessage({ 
          type: 'VUNVEN_SET_API_TOKEN', 
          data: { 
            apiToken: data.token,
            user: extensionUser,
          } 
        }, '*');
        
        const timeout = setTimeout(() => {
          window.removeEventListener('message', handleResponse);
          reject(new Error('Extension không phản hồi'));
        }, 5000);
      });
    } catch (err: any) {
      console.error('Configure extension error:', err);
      setError(err.message || 'Có lỗi xảy ra khi cấu hình extension');
      setStep('error');
    } finally {
      setIsConfiguring(false);
    }
  }, []);

  // Main setup flow
  useEffect(() => {
    const runSetup = async () => {
      // Prevent double execution
      if (hasCheckedRef.current) return;
      
      // Wait for auth to load
      if (authLoading) return;
      
      // Wait for hydration - small delay to let zustand persist load
      await new Promise(r => setTimeout(r, 500));
      
      // Re-check auth status after hydration
      const currentState = useAuthStore.getState();
      const isLoggedIn = currentState.isAuthenticated && !!currentState.accessToken;
      
      hasCheckedRef.current = true;
      setStep('checking');
      
      // Small delay to let content script inject
      await new Promise(r => setTimeout(r, 300));
      
      // Check extension
      const status = await checkExtension();
      setExtensionStatus(status);

      if (!status.installed) {
        setStep('no-extension');
        return;
      }

      // Check login status
      if (!isLoggedIn) {
        // Not logged in - show login prompt
        // (If they have old token, they can still use extension but we want them to login)
        setStep('no-login');
        return;
      }

      // User is logged in and extension is installed -> always configure with fresh token
      // This ensures token is always valid (even if extension had old token)
      setStep('configuring');
      await configureExtension();
    };

    runSetup();
  }, [authLoading, isAuthenticated, checkExtension, configureExtension]);

  // Manual reconfigure function
  const handleReconfigure = async () => {
    // Clear old token first
    window.postMessage({ type: 'VUNVEN_CLEAR_TOKEN' }, '*');
    await new Promise(r => setTimeout(r, 300));
    
    setStep('configuring');
    await configureExtension();
  };

  const handleRefresh = () => {
    hasCheckedRef.current = false;
    setStep('checking');
    setError(null);
    window.location.reload();
  };

  const handleGoToRegister = () => {
    router.push('/register?redirect=/welcome-extension');
  };

  const handleGoToLogin = () => {
    router.push('/login?redirect=/welcome-extension');
  };

  const handleGoToProfile = () => {
    router.push('/profile');
  };

  const handleInstallExtension = () => {
    window.open('https://chrome.google.com/webstore/detail/vunven', '_blank');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50">
      <div className="container mx-auto px-4 py-12">
        <FadeIn direction="down" duration={0.5}>
          <div className="max-w-md mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Chrome className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                Thiết lập Vun Vén Extension
              </h1>
              <p className="text-gray-600 mt-2">
                Chỉ vài bước để bắt đầu nhận hạt gạo thưởng
              </p>
            </div>

            {/* Status Card */}
            <Card className="shadow-lg">
              <CardContent className="p-6">
                {/* Checking state */}
                {step === 'checking' && (
                  <div className="text-center py-8">
                    <Loader2 className="w-12 h-12 text-orange-500 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Đang kiểm tra...</p>
                  </div>
                )}

                {/* No extension installed */}
                {step === 'no-extension' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <XCircle className="w-8 h-8 text-yellow-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-yellow-800">Extension chưa được cài đặt</p>
                        <p className="text-sm text-yellow-700">Vui lòng cài đặt extension để tiếp tục</p>
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handleInstallExtension}
                      className="w-full bg-orange-500 hover:bg-orange-600"
                    >
                      <Chrome className="w-5 h-5 mr-2" />
                      Cài đặt Extension
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </Button>
                    
                    <Button 
                      onClick={handleRefresh}
                      variant="outline"
                      className="w-full"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Đã cài xong, kiểm tra lại
                    </Button>
                  </div>
                )}

                {/* No login */}
                {step === 'no-login' && (
                  <div className="space-y-6">
                    {/* Extension OK */}
                    <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle2 className="w-8 h-8 text-green-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-green-800">Extension đã cài đặt</p>
                        <p className="text-sm text-green-700">Phiên bản {extensionStatus.version || '1.0'}</p>
                      </div>
                    </div>
                    
                    {/* Need login */}
                    <div className="flex items-center gap-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <User className="w-8 h-8 text-yellow-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-yellow-800">Chưa đăng nhập</p>
                        <p className="text-sm text-yellow-700">Đăng nhập để tự động kết nối extension</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <Button 
                        onClick={handleGoToLogin}
                        className="w-full bg-orange-500 hover:bg-orange-600"
                      >
                        Đăng nhập
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                      
                      <Button 
                        onClick={handleGoToRegister}
                        variant="outline"
                        className="w-full"
                      >
                        Chưa có tài khoản? Đăng ký ngay
                      </Button>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <p className="text-sm text-gray-500 text-center">
                        Bạn vẫn có thể dùng miễn phí 10 lần/ngày mà không cần đăng nhập
                      </p>
                    </div>
                  </div>
                )}

                {/* Configuring */}
                {step === 'configuring' && (
                  <div className="space-y-6">
                    {/* Extension OK */}
                    <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle2 className="w-8 h-8 text-green-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-green-800">Extension đã cài đặt</p>
                        <p className="text-sm text-green-700">Phiên bản {extensionStatus.version || '1.0'}</p>
                      </div>
                    </div>
                    
                    {/* Login OK */}
                    <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle2 className="w-8 h-8 text-green-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-green-800">Đã đăng nhập</p>
                        <p className="text-sm text-green-700">{user?.fullName || user?.email}</p>
                      </div>
                    </div>
                    
                    {/* Configuring */}
                    <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <Loader2 className="w-8 h-8 text-blue-500 animate-spin flex-shrink-0" />
                      <div>
                        <p className="font-medium text-blue-800">Đang kết nối extension...</p>
                        <p className="text-sm text-blue-700">Vui lòng đợi trong giây lát</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Success */}
                {step === 'success' && (
                  <div className="space-y-6">
                    <div className="text-center py-4">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <PartyPopper className="w-8 h-8 text-green-600" />
                      </div>
                      <h2 className="text-xl font-bold text-gray-900 mb-2">
                        🎉 Thiết lập thành công!
                      </h2>
                      <p className="text-gray-600">
                        Extension đã sẵn sàng để sử dụng
                      </p>
                    </div>
                    
                    {/* All checks passed */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                        <span className="text-green-800">Extension đã cài đặt</span>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                        <span className="text-green-800">Tài khoản đã kết nối</span>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                        <span className="text-green-800">Sẵn sàng nhận hạt gạo thưởng</span>
                      </div>
                    </div>
                    
                    <div className="space-y-3 pt-4">
                      <Button 
                        onClick={() => window.open('https://shopee.vn', '_blank')}
                        className="w-full bg-orange-500 hover:bg-orange-600"
                      >
                        Bắt đầu mua sắm
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                      
                      <Button 
                        onClick={handleGoToProfile}
                        variant="outline"
                        className="w-full"
                      >
                        Xem tài khoản của tôi
                      </Button>
                      
                      <button 
                        onClick={handleReconfigure}
                        className="text-sm text-gray-500 hover:text-gray-700 underline mx-auto block"
                      >
                        Cài đặt lại extension
                      </button>
                    </div>
                  </div>
                )}

                {/* Error */}
                {step === 'error' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-4 p-4 bg-red-50 rounded-lg border border-red-200">
                      <XCircle className="w-8 h-8 text-red-500 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-red-800">Có lỗi xảy ra</p>
                        <p className="text-sm text-red-700">{error || 'Vui lòng thử lại'}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <Button 
                        onClick={handleReconfigure}
                        className="w-full"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Cài đặt lại
                      </Button>
                      
                      <Button 
                        onClick={handleRefresh}
                        variant="outline"
                        className="w-full"
                      >
                        Tải lại trang
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tips */}
            <div className="mt-6 p-4 bg-white rounded-lg border shadow-sm">
              <h3 className="font-medium text-gray-900 mb-2">💡 Mẹo sử dụng</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Vào Shopee, Lazada, TikTok Shop để bắt đầu</li>
                <li>• Extension sẽ tự động hiện widget hạt gạo thưởng</li>
                <li>• Quét mã QR trên widget để nhận link nhận hạt gạo</li>
                <li>• Liên hệ hỗ trợ nếu cần giúp đỡ</li>
              </ul>
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
