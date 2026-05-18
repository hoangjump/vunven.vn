'use client';

import { useState, useEffect, useCallback } from 'react';

interface FacebookLoginButtonProps {
  onSuccess: (accessToken: string) => void;
  onError?: (error: any) => void;
  text?: string;
  disabled?: boolean;
}

declare global {
  interface Window {
    FB: any;
    fbAsyncInit: () => void;
  }
}

/**
 * Facebook Login Button Component
 * Uses Facebook JavaScript SDK for OAuth
 */
export function FacebookLoginButton({
  onSuccess,
  onError,
  text = 'Tiếp tục với Facebook',
  disabled = false,
}: FacebookLoginButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;

  useEffect(() => {
    if (!appId) {
      console.warn('Facebook App ID is not configured');
      return;
    }

    if (window.FB) {
      setIsReady(true);
      return;
    }

    window.fbAsyncInit = function () {
      window.FB.init({
        appId: appId,
        cookie: true,
        xfbml: true,
        version: 'v18.0',
      });
      setIsReady(true);
    };

    const script = document.createElement('script');
    script.id = 'facebook-jssdk';
    script.src = 'https://connect.facebook.net/vi_VN/sdk.js';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
  }, [appId]);

  const handleFacebookLogin = useCallback(() => {
    if (!isReady || !window.FB || disabled) return;

    setIsLoading(true);

    window.FB.login(
      (response: any) => {
        if (response.authResponse) {
          const { accessToken } = response.authResponse;
          onSuccess(accessToken);
        } else {
          console.error('Facebook login cancelled or failed');
          onError?.('Facebook login cancelled');
        }
        setIsLoading(false);
      },
      { scope: '' }
    );
  }, [isReady, disabled, onSuccess, onError]);

  if (!appId) {
    return null;
  }

  if (!isReady) {
    return (
      <div className="w-full flex items-center justify-center gap-3 px-4 h-12 border border-hairline rounded-sm bg-canvas text-vv-textMuted">
        <div className="w-5 h-5 border-2 border-hairline border-t-ink rounded-full animate-spin" />
        <span className="text-body-sm">Đang tải Facebook...</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleFacebookLogin}
      disabled={disabled || isLoading}
      className="w-full flex items-center justify-center gap-3 px-4 h-12
                 border border-hairline rounded-sm bg-canvas text-ink
                 hover:bg-surface-soft transition-colors
                 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-hairline border-t-ink rounded-full animate-spin" />
      ) : (
        <svg className="w-5 h-5 text-[#1877F2] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      )}
      <span className="text-body-sm font-medium">
        {isLoading ? 'Đang xử lý...' : text}
      </span>
    </button>
  );
}
