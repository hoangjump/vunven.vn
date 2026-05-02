'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TedLoader } from '@/components/ui/ted-loader';
import { getApiBaseUrl } from '@/lib/utils';
import { Home, Search, ShieldCheck, AlertTriangle } from 'lucide-react';

/**
 * Short URL redirect page
 * Clean, minimal design - no header/footer
 */
export default function ShortUrlRedirect() {
  const params = useParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('Đang xác thực link...');

  // Hide header/footer on mount
  useEffect(() => {
    // Hide header, footer, mobile nav
    const header = document.querySelector('header') as HTMLElement | null;
    const footer = document.querySelector('footer') as HTMLElement | null;
    const mobileNav = document.querySelector('[data-mobile-nav]') as HTMLElement | null;
    const main = document.querySelector('main') as HTMLElement | null;
    
    if (header) header.style.display = 'none';
    if (footer) footer.style.display = 'none';
    if (mobileNav) mobileNav.style.display = 'none';
    if (main) main.style.paddingBottom = '0';

    // Cleanup on unmount
    return () => {
      if (header) header.style.display = '';
      if (footer) footer.style.display = '';
      if (mobileNav) mobileNav.style.display = '';
      if (main) main.style.paddingBottom = '';
    };
  }, []);

  useEffect(() => {
    const code = params.code as string;
    if (!code) {
      setError('Không tìm thấy mã link');
      return;
    }

    // Update status text
    const timer1 = setTimeout(() => setStatusText('Đang kiểm tra liên kết...'), 800);
    const timer2 = setTimeout(() => setStatusText('Chuyển hướng đến trang đích...'), 1600);

    // Redirect after brief delay for animation
    const redirectTimer = setTimeout(() => {
      window.location.href = `${getApiBaseUrl()}/url-shortener/r/${code}`;
    }, 2000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(redirectTimer);
    };
  }, [params.code]);

  // Error state
  if (error) {
    return (
      <div className="fixed inset-0 z-50 bg-gradient-to-br from-orange-50 via-white to-red-50 flex flex-col items-center justify-center px-4 py-12">
        {/* Logo */}
        <Link href="/" className="absolute top-6 left-1/2 -translate-x-1/2">
          <Image src="/vunven.svg" alt="Vun Vén" width={120} height={40} priority />
        </Link>

        <div className="text-center max-w-md mx-auto">
          {/* Error icon */}
          <div className="mb-6 flex justify-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-10 h-10 text-red-500" />
            </div>
          </div>

          {/* Message */}
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            Link không hợp lệ
          </h1>
          <p className="text-gray-500 mb-8">
            {error}
            <br />
            Link có thể đã hết hạn hoặc không tồn tại.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600">
              <Link href="/">
                <Home className="w-4 h-4 mr-2" />
                Về Trang Chủ
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/merchants">
                <Search className="w-4 h-4 mr-2" />
                Tìm Cửa Hàng
              </Link>
            </Button>
          </div>
        </div>

        {/* Footer */}
        <p className="absolute bottom-4 right-4 text-[10px] text-gray-400">
          Powered by <span className="font-semibold text-orange-500">Vun Vén</span>
        </p>
      </div>
    );
  }

  // Loading state
  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-orange-50 via-white to-red-50 flex flex-col items-center justify-center px-4">
      {/* Main content */}
      <Card className="w-full max-w-xs border-0 shadow-2xl shadow-orange-500/10 bg-white/80 backdrop-blur">
        <CardContent className="pt-8 pb-6 px-6">
          <div className="text-center">
            {/* Logo */}
            <Link href="/" className="inline-block mb-6">
              <Image src="/vunven.svg" alt="Vun Vén" width={100} height={32} priority />
            </Link>

            {/* Ted loader */}
            <div className="mb-4">
              <TedLoader size="lg" />
            </div>

            {/* Status */}
            <h2 className="text-base font-medium text-gray-700 mb-3">
              {statusText}
            </h2>
            
            {/* Progress dots */}
            <div className="flex justify-center gap-1.5 mb-4">
              <span className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-orange-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>

            {/* Security badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Liên kết an toàn
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Powered by - right below card */}
      <div className="mt-4 text-[11px] text-gray-400">
        Powered by <span className="font-semibold text-orange-500">Vun Vén</span>
      </div>
    </div>
  );
}
