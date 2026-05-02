'use client';

import { useState, useEffect, useRef } from 'react';

interface GoogleLoginButtonProps {
  onSuccess: (credential: string) => void;
  onError?: (error: any) => void;
  text?: string;
  disabled?: boolean;
}

/**
 * Google Login Button Component
 * 
 * Uses google.accounts.id.renderButton — Google renders its own button
 * that handles auth via iframe (NOT popup).
 * → No CORS preflight during auth
 * → No COOP issues  
 * → No popup blockers
 * → Returns JWT credential directly
 */
export function GoogleLoginButton({
  onSuccess,
  onError,
  text = 'Tiếp tục với Google',
  disabled = false,
}: GoogleLoginButtonProps) {
  const [isReady, setIsReady] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  // Load Google Identity Services script
  useEffect(() => {
    if (!clientId) return;

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      // Script loaded but may need time to initialize
      const checkReady = setInterval(() => {
        // @ts-ignore
        if (window.google?.accounts?.id) {
          setIsReady(true);
          clearInterval(checkReady);
        }
      }, 100);
      setTimeout(() => clearInterval(checkReady), 5000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      // Small delay for Google to initialize
      setTimeout(() => setIsReady(true), 100);
    };
    document.body.appendChild(script);
  }, [clientId]);

  // Initialize and render Google button
  useEffect(() => {
    if (!isReady || !clientId || !buttonRef.current || initializedRef.current) return;
    if (typeof window === 'undefined') return;

    try {
      // @ts-ignore
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response: any) => {
          if (response.credential) {
            onSuccess(response.credential);
          } else {
            onError?.('No credential received');
          }
        },
      });

      // @ts-ignore
      google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'left',
        width: buttonRef.current.offsetWidth || 360,
        locale: 'vi_VN',
      });

      initializedRef.current = true;
    } catch (err) {
      console.error('Google Sign-In init failed:', err);
      onError?.(err);
    }
  }, [isReady, clientId, onSuccess, onError]);

  if (!clientId) {
    return null;
  }

  if (!isReady) {
    return (
      <div className="w-full flex items-center justify-center gap-3 px-4 py-3 
                     border border-gray-200 rounded-full bg-white text-gray-400">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        <span>Đang tải Google...</span>
      </div>
    );
  }

  return (
    <div 
      ref={buttonRef} 
      className="w-full flex items-center justify-center [&>div]:!mx-auto [&_iframe]:!mx-auto"
      style={{ 
        opacity: disabled ? 0.5 : 1, 
        pointerEvents: disabled ? 'none' : 'auto',
        minHeight: '44px',
      }}
    />
  );
}
