'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, XCircle, Coins, ExternalLink, Copy, Key } from 'lucide-react';
import Link from 'next/link';
import { getApiBaseUrl } from '@/lib/utils';

const API_BASE = getApiBaseUrl();

export default function HatGaoRedirectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-50 flex items-center justify-center">
        <Loader2 className="h-10 w-10 text-orange-500 animate-spin" />
      </div>
    }>
      <HatGaoContent />
    </Suspense>
  );
}

function HatGaoContent() {
  const searchParams = useSearchParams();
  const rawUrl = searchParams.get('url') || searchParams.get('0') || '';
  // Support format: /nhan-hat-gao?url=xxx OR /nhan-hat-gao=xxx (iOS shortcut)
  const [status, setStatus] = useState<'loading' | 'success' | 'no-token' | 'error'>('loading');
  const [result, setResult] = useState<{
    shortLink?: string;
    affiliateUrl?: string;
    platform?: string;
    userName?: string;
    newToken?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!rawUrl) {
      setStatus('error');
      setErrorMsg('Thiếu URL sản phẩm. Dùng: vunven.vn/nhan-hat-gao?url=<link sản phẩm>');
      return;
    }

    // Get token from query (iOS Shortcut) or localStorage (web repeat)
    const token = searchParams.get('token') || localStorage.getItem('vunven_api_token') || '';

    if (!token) {
      // Không có token — thử JWT từ cookie/session (user đã đăng nhập web)
      generateLinkWithJwt(rawUrl);
      return;
    }

    generateLink(rawUrl, token);
  }, [rawUrl]);

  async function generateLinkWithJwt(url: string) {
    try {
      setStatus('loading');
      // Lấy JWT từ auth store (key = accessToken)
      const jwtToken = localStorage.getItem('accessToken') || '';
      if (!jwtToken) {
        setStatus('no-token');
        return;
      }
      const res = await fetch(
        `${API_BASE}/shortcut/hat-gao?url=${encodeURIComponent(url)}`,
        { headers: { 'Authorization': `Bearer ${jwtToken}` } },
      );
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setStatus('no-token');
          return;
        }
        throw new Error(data.message || 'Không thể tạo link');
      }
      if (data.newToken) {
        localStorage.setItem('vunven_api_token', data.newToken);
      }
      setResult({
        shortLink: data.shortLink,
        affiliateUrl: data.affiliateUrl,
        platform: data.platform,
        userName: data.user?.name,
        newToken: data.newToken,
      });
      setStatus('success');
      setTimeout(() => {
        const target = data.shortLink || data.affiliateUrl;
        if (target) window.location.href = target;
      }, 2000);
    } catch {
      setStatus('no-token');
    }
  }

  async function generateLink(url: string, token: string) {
    try {
      setStatus('loading');
      const res = await fetch(
        `${API_BASE}/shortcut/hat-gao?url=${encodeURIComponent(url)}&token=${encodeURIComponent(token)}`,
      );

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          // Token invalid
          localStorage.removeItem('vunven_api_token');
          setStatus('no-token');
          return;
        }
        throw new Error(data.message || 'Không thể tạo link');
      }

      // Lưu token mới nếu được auto-gen (lần đầu dùng Shortcut)
      if (data.newToken) {
        localStorage.setItem('vunven_api_token', data.newToken);
      }

      setResult({
        shortLink: data.shortLink,
        affiliateUrl: data.affiliateUrl,
        platform: data.platform,
        userName: data.user?.name,
        newToken: data.newToken,
      });
      setStatus('success');

      // Auto redirect sau 2s
      setTimeout(() => {
        const target = data.shortLink || data.affiliateUrl;
        if (target) {
          window.location.href = target;
        }
      }, 2000);
    } catch (err: unknown) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi không xác định');
    }
  }

  const handleCopy = () => {
    const link = result?.shortLink || result?.affiliateUrl;
    if (link) {
      navigator.clipboard.writeText(link).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const platformLabel = result?.platform === 'shopee' ? 'Shopee'
    : result?.platform === 'tiktokshop' ? 'TikTok Shop'
    : result?.platform === 'lazada' ? 'Lazada' : '';

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-50 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Loading */}
        {status === 'loading' && (
          <div className="bg-white rounded-2xl shadow-lg border border-orange-100 p-8 text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="inline-block"
            >
              <Loader2 className="h-12 w-12 text-orange-500" />
            </motion.div>
            <h2 className="text-lg font-bold text-gray-800 mt-4">Đang tạo link nhận hạt gạo...</h2>
            <p className="text-sm text-gray-500 mt-2">Vui lòng chờ trong giây lát</p>
          </div>
        )}

        {/* Success */}
        {status === 'success' && result && (
          <div className="bg-white rounded-2xl shadow-lg border border-green-100 p-8 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', bounce: 0.5 }}
            >
              <CheckCircle2 className="h-14 w-14 text-green-500 mx-auto" />
            </motion.div>
            <h2 className="text-lg font-bold text-gray-800 mt-4">Link nhận hạt gạo đã tạo!</h2>
            {result.userName && (
              <p className="text-sm text-gray-500 mt-1">Xin chào, {result.userName}</p>
            )}

            {platformLabel && (
              <span className="inline-block mt-3 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
                📦 {platformLabel}
              </span>
            )}

            {/* Link display */}
            <div className="mt-4 p-3 bg-gray-50 rounded-xl border border-gray-200 break-all text-xs text-gray-600">
              {result.shortLink || result.affiliateUrl}
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={handleCopy}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition"
              >
                {copied ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Đã copy!' : 'Copy link'}
              </button>
              <a
                href={result.shortLink || result.affiliateUrl}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-bold hover:from-orange-600 hover:to-red-600 transition"
              >
                <ExternalLink className="h-4 w-4" />
                Mở ngay
              </a>
            </div>

            <p className="text-xs text-gray-400 mt-4">
              ⏳ Tự động chuyển hướng trong 2 giây...
            </p>

            {/* Hiện token mới cho user lưu vào iOS Shortcut */}
            {result.newToken && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-left">
                <div className="flex items-center gap-2 text-yellow-800 text-xs font-bold mb-1">
                  <Key className="h-3.5 w-3.5" />
                  Token đã tạo tự động!
                </div>
                <p className="text-[11px] text-yellow-700">
                  Lưu token này vào iOS Shortcut để dùng lần sau (không cần đăng nhập lại).
                </p>
                <div className="mt-2 p-2 bg-yellow-100 rounded-lg font-mono text-[10px] text-yellow-900 break-all select-all">
                  {result.newToken}
                </div>
              </div>
            )}
          </div>
        )}

        {/* No Token */}
        {status === 'no-token' && (
          <div className="bg-white rounded-2xl shadow-lg border border-orange-100 p-8 text-center">
            <Key className="h-12 w-12 text-orange-400 mx-auto" />
            <h2 className="text-lg font-bold text-gray-800 mt-4">Cần đăng nhập</h2>
            <p className="text-sm text-gray-500 mt-2">
              Bạn cần API Token để sử dụng tính năng này.
              Vào <strong>Hồ sơ → API Token</strong> trên Vun Vén để lấy token.
            </p>
            <div className="mt-4 space-y-2">
              <Link
                href="/profile"
                className="block w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-bold text-center"
              >
                Đi tới Hồ sơ
              </Link>
              <Link
                href="/login"
                className="block w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-medium text-center hover:bg-gray-200"
              >
                Đăng nhập
              </Link>
            </div>
          </div>
        )}

        {/* Error */}
        {status === 'error' && (
          <div className="bg-white rounded-2xl shadow-lg border border-red-100 p-8 text-center">
            <XCircle className="h-12 w-12 text-red-400 mx-auto" />
            <h2 className="text-lg font-bold text-gray-800 mt-4">Không thể tạo link</h2>
            <p className="text-sm text-gray-500 mt-2">{errorMsg}</p>
            <div className="mt-4 space-y-2">
              <button
                onClick={() => window.location.reload()}
                className="w-full py-2.5 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition"
              >
                Thử lại
              </button>
              <Link
                href="/"
                className="block w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-medium text-center hover:bg-gray-200"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        )}

        {/* Branding */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center gap-2 text-gray-400 text-xs">
            <Coins className="h-3.5 w-3.5" />
            <span>Vun Vén — Hạt gạo thưởng mỗi đơn hàng</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
