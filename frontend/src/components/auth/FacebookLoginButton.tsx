'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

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

    // Check if SDK already loaded
    if (window.FB) {
      setIsReady(true);
      return;
    }

    // Initialize Facebook SDK
    window.fbAsyncInit = function () {
      window.FB.init({
        appId: appId,
        cookie: true,
        xfbml: true,
        version: 'v18.0',
      });
      setIsReady(true);
    };

    // Load Facebook SDK
    const script = document.createElement('script');
    script.id = 'facebook-jssdk';
    script.src = 'https://connect.facebook.net/vi_VN/sdk.js';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      // Don't remove SDK as it might be used by other components
    };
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

  // Hide button if Facebook is not configured
  if (!appId) {
    return null;
  }

  // Loading state while SDK initializes
  if (!isReady) {
    return (
      <div className="w-full flex items-center justify-center gap-3 px-4 py-3 
                     border border-gray-300 rounded-xl bg-white text-gray-400">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
        <span>Đang tải Facebook...</span>
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={handleFacebookLogin}
      disabled={disabled || isLoading}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 
                 border border-[#1877F2] rounded-xl bg-[#1877F2] hover:bg-[#166FE5]
                 text-white font-medium transition-all duration-200
                 disabled:opacity-50 disabled:cursor-not-allowed
                 shadow-sm hover:shadow-md"
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      )}
      <span>{isLoading ? 'Đang xử lý...' : text}</span>
    </motion.button>
  );
}
