'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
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
import { FadeInView } from '@/components/ui/fade-in-view';
import { Coins, ShoppingCart, Zap } from 'lucide-react';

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
    <div className="min-h-screen bg-canvas text-ink">
      {/* ─── Hero Band ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section text-center">
          <FadeInView direction="down">
            <div className="w-20 h-20 bg-vv-orange rounded-md flex items-center justify-center mx-auto mb-4 shadow-card">
              <Chrome className="w-10 h-10 text-on-primary" />
            </div>
            <h1 className="text-display-xl text-ink">
              Thiết lập Vun Vén Extension
            </h1>
            <p className="text-body-md text-vv-textMuted mt-4 max-w-2xl mx-auto">
              Chỉ vài bước để bắt đầu nhận hạt gạo thưởng tự động khi mua sắm online.
            </p>
            <div className="mt-8">
              <Button variant="pill" size="pill" onClick={handleInstallExtension}>
                <Chrome className="w-4 h-4" />
                Cài đặt Extension
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ─── 3-col Benefit Grid ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-1 gap-6 tablet:grid-cols-3">
              {[
                { icon: Chrome, title: 'Cài extension miễn phí', desc: 'Thêm vào Chrome chỉ 1 click. Hoạt động trên Shopee, Lazada, TikTok Shop.' },
                { icon: ShoppingCart, title: 'Mua sắm bình thường', desc: 'Extension tự động tạo link affiliate khi bạn xem sản phẩm.' },
                { icon: Coins, title: 'Nhận hạt gạo thưởng', desc: 'Hạt gạo được cộng tự động sau khi đơn hàng hoàn tất.' },
              ].map((b) => (
                <div key={b.title} className="rounded-md border border-hairline bg-canvas p-6 shadow-card">
                  <b.icon className="h-6 w-6 text-vv-orange" />
                  <h3 className="mt-3 text-title-md text-ink">{b.title}</h3>
                  <p className="mt-2 text-body-md text-vv-textMuted">{b.desc}</p>
                </div>
              ))}
            </div>
          </FadeInView>
        </div>
      </section>

      {/* ─── Setup Card ─── */}
      <section className="mx-auto max-w-[1280px] px-4 py-section">
        <FadeInView direction="up" delay={0.2}>
          <div className="max-w-md mx-auto">

            {/* Status Card */}
            <div className="rounded-md border border-hairline bg-canvas shadow-card p-6">
              {/* Checking state */}
              {step === 'checking' && (
                <div className="text-center py-8">
                  <Loader2 className="w-12 h-12 text-vv-orange animate-spin mx-auto mb-4" />
                  <p className="text-body-md text-vv-textMuted">Đang kiểm tra...</p>
                </div>
              )}

              {/* No extension installed */}
              {step === 'no-extension' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <XCircle className="w-8 h-8 text-vv-warning flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Extension chưa được cài đặt</p>
                      <p className="text-body-sm text-vv-textMuted">Vui lòng cài đặt extension để tiếp tục</p>
                    </div>
                  </div>
                  <Button variant="primary" size="md" onClick={handleInstallExtension} className="w-full">
                    <Chrome className="w-5 h-5 mr-2" />
                    Cài đặt Extension
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                  <Button variant="outline" size="md" onClick={handleRefresh} className="w-full">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Đã cài xong, kiểm tra lại
                  </Button>
                </div>
              )}

              {/* No login */}
              {step === 'no-login' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <CheckCircle2 className="w-8 h-8 text-vv-success flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Extension đã cài đặt</p>
                      <p className="text-body-sm text-vv-textMuted">Phiên bản {extensionStatus.version || '1.0'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <User className="w-8 h-8 text-vv-warning flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Chưa đăng nhập</p>
                      <p className="text-body-sm text-vv-textMuted">Đăng nhập để tự động kết nối extension</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Button variant="primary" size="md" onClick={handleGoToLogin} className="w-full">
                      Đăng nhập
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                    <Button variant="outline" size="md" onClick={handleGoToRegister} className="w-full">
                      Chưa có tài khoản? Đăng ký ngay
                    </Button>
                  </div>
                  <div className="pt-4 border-t border-hairline-soft">
                    <p className="text-body-sm text-vv-textMuted text-center">
                      Bạn vẫn có thể dùng miễn phí 10 lần/ngày mà không cần đăng nhập
                    </p>
                  </div>
                </div>
              )}

              {/* Configuring */}
              {step === 'configuring' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <CheckCircle2 className="w-8 h-8 text-vv-success flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Extension đã cài đặt</p>
                      <p className="text-body-sm text-vv-textMuted">Phiên bản {extensionStatus.version || '1.0'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <CheckCircle2 className="w-8 h-8 text-vv-success flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Đã đăng nhập</p>
                      <p className="text-body-sm text-vv-textMuted">{user?.fullName || user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <Loader2 className="w-8 h-8 text-ink animate-spin flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Đang kết nối extension...</p>
                      <p className="text-body-sm text-vv-textMuted">Vui lòng đợi trong giây lát</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Success */}
              {step === 'success' && (
                <div className="space-y-6">
                  <div className="text-center py-4">
                    <div className="w-16 h-16 bg-surface-soft rounded-full flex items-center justify-center mx-auto mb-4">
                      <PartyPopper className="w-8 h-8 text-vv-success" />
                    </div>
                    <h2 className="text-display-sm text-ink mb-2">
                      🎉 Thiết lập thành công!
                    </h2>
                    <p className="text-body-md text-vv-textMuted">
                      Extension đã sẵn sàng để sử dụng
                    </p>
                  </div>
                  <div className="space-y-3">
                    {[
                      'Extension đã cài đặt',
                      'Tài khoản đã kết nối',
                      'Sẵn sàng nhận hạt gạo thưởng',
                    ].map((label) => (
                      <div key={label} className="flex items-center gap-3 p-3 bg-surface-soft rounded-md border border-hairline">
                        <CheckCircle2 className="w-5 h-5 text-vv-success" />
                        <span className="text-body-md text-ink">{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3 pt-4">
                    <Button variant="primary" size="md" onClick={() => window.open('https://shopee.vn', '_blank')} className="w-full">
                      Bắt đầu mua sắm
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                    <Button variant="outline" size="md" onClick={handleGoToProfile} className="w-full">
                      Xem tài khoản của tôi
                    </Button>
                    <button
                      onClick={handleReconfigure}
                      className="text-body-sm text-vv-textMuted hover:text-ink underline mx-auto block"
                    >
                      Cài đặt lại extension
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {step === 'error' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-surface-soft rounded-md border border-hairline">
                    <XCircle className="w-8 h-8 text-vv-error flex-shrink-0" />
                    <div>
                      <p className="text-title-md text-ink">Có lỗi xảy ra</p>
                      <p className="text-body-sm text-vv-textMuted">{error || 'Vui lòng thử lại'}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Button variant="primary" size="md" onClick={handleReconfigure} className="w-full">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Cài đặt lại
                    </Button>
                    <Button variant="outline" size="md" onClick={handleRefresh} className="w-full">
                      Tải lại trang
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Tips */}
            <div className="mt-6 rounded-md border border-hairline bg-canvas shadow-card p-4">
              <h3 className="text-title-md text-ink mb-2">💡 Mẹo sử dụng</h3>
              <ul className="text-body-sm text-vv-textMuted space-y-1">
                <li>• Vào Shopee, Lazada, TikTok Shop để bắt đầu</li>
                <li>• Extension sẽ tự động hiện widget hạt gạo thưởng</li>
                <li>• Quét mã QR trên widget để nhận link nhận hạt gạo</li>
                <li>• Liên hệ hỗ trợ nếu cần giúp đỡ</li>
              </ul>
            </div>
          </div>
        </FadeInView>
      </section>

      {/* ─── Editorial Band (Bottom CTA) ─── */}
      <section className="border-t border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section text-center">
          <FadeInView direction="up" delay={0.3}>
            <h2 className="text-display-md text-ink">Bắt đầu kiếm hạt gạo ngay</h2>
            <p className="mt-3 text-body-md text-vv-textMuted max-w-xl mx-auto">
              Cài extension, đăng nhập, và mua sắm bình thường. Hạt gạo sẽ tự động được cộng vào tài khoản.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
              <Button variant="pill" size="pill" onClick={() => window.open('https://shopee.vn', '_blank')}>
                <Zap className="w-4 h-4" />
                Mua sắm ngay
              </Button>
              <Button asChild variant="outline" size="pill">
                <a href="/merchants">Xem cửa hàng</a>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
