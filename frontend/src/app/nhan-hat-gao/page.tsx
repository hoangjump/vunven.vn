'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2, XCircle, Coins, ExternalLink, Copy, Key, Link2, Zap, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { FadeInView } from '@/components/ui/fade-in-view';
import { getApiBaseUrl } from '@/lib/utils';

const API_BASE = getApiBaseUrl();

export default function HatGaoRedirectPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <Loader2 className="h-10 w-10 text-vv-orange animate-spin" />
      </div>
    }>
      <HatGaoContent />
    </Suspense>
  );
}

function HatGaoContent() {
  const searchParams = useSearchParams();
  const rawUrl = searchParams.get('url') || searchParams.get('0') || '';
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

    const token = searchParams.get('token') || localStorage.getItem('vunven_api_token') || '';

    if (!token) {
      generateLinkWithJwt(rawUrl);
      return;
    }

    generateLink(rawUrl, token);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawUrl]);

  async function generateLinkWithJwt(url: string) {
    try {
      setStatus('loading');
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
        if (res.status === 401) { setStatus('no-token'); return; }
        throw new Error(data.message || 'Không thể tạo link');
      }
      if (data.newToken) localStorage.setItem('vunven_api_token', data.newToken);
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
          localStorage.removeItem('vunven_api_token');
          setStatus('no-token');
          return;
        }
        throw new Error(data.message || 'Không thể tạo link');
      }
      if (data.newToken) localStorage.setItem('vunven_api_token', data.newToken);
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
    <div className="min-h-screen bg-canvas text-ink">
      {/* ─── Hero Band ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section text-center">
          <FadeInView direction="down">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Coins className="h-6 w-6 text-vv-orange" />
              <span className="text-body-sm text-vv-textMuted font-medium uppercase tracking-wide">Affiliate Link</span>
            </div>
            <h1 className="text-display-xl text-ink">Nhận Hạt Gạo Thưởng</h1>
            <p className="mt-4 text-body-md text-vv-textMuted max-w-2xl mx-auto">
              Chuyển đổi link sản phẩm thành link nhận hạt gạo. Mua sắm qua link này để tích lũy thưởng tự động.
            </p>
            {!rawUrl && (
              <div className="mt-8">
                <Button asChild variant="pill" size="pill">
                  <Link href="/merchants">Khám phá cửa hàng</Link>
                </Button>
              </div>
            )}
          </FadeInView>
        </div>
      </section>

      {/* ─── 3-col Benefit Grid ─── */}
      <section className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-1 gap-6 tablet:grid-cols-3">
              {[
                { icon: Link2, title: 'Dán link sản phẩm', desc: 'Dùng URL sản phẩm từ Shopee, Lazada hoặc TikTok Shop.' },
                { icon: Zap, title: 'Tự động chuyển đổi', desc: 'Hệ thống tạo link affiliate và chuyển hướng bạn ngay lập tức.' },
                { icon: ShieldCheck, title: 'Nhận hạt gạo thưởng', desc: 'Mua hàng qua link để tích lũy hạt gạo, đổi thưởng sau.' },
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

      {/* ─── Main Content (Status Card) ─── */}
      {rawUrl && (
        <section className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="max-w-md mx-auto">
            {/* Loading */}
            {status === 'loading' && (
              <div className="rounded-md border border-hairline bg-canvas shadow-card p-8 text-center">
                <Loader2 className="h-12 w-12 text-vv-orange animate-spin mx-auto" />
                <h2 className="text-display-sm text-ink mt-4">Đang tạo link nhận hạt gạo...</h2>
                <p className="text-body-sm text-vv-textMuted mt-2">Vui lòng chờ trong giây lát</p>
              </div>
            )}

            {/* Success */}
            {status === 'success' && result && (
              <div className="rounded-md border border-hairline bg-canvas shadow-card p-8 text-center">
                <CheckCircle2 className="h-14 w-14 text-vv-sprout mx-auto" />
                <h2 className="text-display-sm text-ink mt-4">Link nhận hạt gạo đã tạo!</h2>
                {result.userName && (
                  <p className="text-body-sm text-vv-textMuted mt-1">Xin chào, {result.userName}</p>
                )}
                {platformLabel && (
                  <span className="inline-block mt-3 px-3 py-1 bg-surface-soft text-ink rounded-full text-body-sm font-medium">
                    📦 {platformLabel}
                  </span>
                )}
                <div className="mt-4 p-3 bg-surface-soft rounded-md border border-hairline break-all text-body-sm text-vv-textMuted">
                  {result.shortLink || result.affiliateUrl}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="flex-1"
                  >
                    {copied ? <CheckCircle2 className="h-4 w-4 text-vv-sprout" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Đã copy!' : 'Copy link'}
                  </Button>
                  <Button
                    asChild
                    variant="pill"
                    size="pill"
                    className="flex-1"
                  >
                    <a href={result.shortLink || result.affiliateUrl}>
                      <ExternalLink className="h-4 w-4" />
                      Mở ngay
                    </a>
                  </Button>
                </div>
                <p className="text-caption-sm text-vv-textMuted mt-4">
                  ⏳ Tự động chuyển hướng trong 2 giây...
                </p>
                {result.newToken && (
                  <div className="mt-4 p-3 bg-surface-soft border border-hairline rounded-md text-left">
                    <div className="flex items-center gap-2 text-ink text-body-sm font-medium mb-1">
                      <Key className="h-3.5 w-3.5 text-vv-orange" />
                      Token đã tạo tự động!
                    </div>
                    <p className="text-caption-sm text-vv-textMuted">
                      Lưu token này vào iOS Shortcut để dùng lần sau.
                    </p>
                    <div className="mt-2 p-2 bg-canvas rounded-sm border border-hairline font-mono text-caption-sm text-ink break-all select-all">
                      {result.newToken}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* No Token */}
            {status === 'no-token' && (
              <div className="rounded-md border border-hairline bg-canvas shadow-card p-8 text-center">
                <Key className="h-12 w-12 text-vv-orange mx-auto" />
                <h2 className="text-display-sm text-ink mt-4">Cần đăng nhập</h2>
                <p className="text-body-md text-vv-textMuted mt-2">
                  Bạn cần API Token để sử dụng tính năng này.
                  Vào <strong>Hồ sơ → API Token</strong> trên Vun Vén để lấy token.
                </p>
                <div className="mt-6 space-y-3">
                  <Button asChild variant="pill" size="md" className="w-full">
                    <Link href="/profile">Đi tới Hồ sơ</Link>
                  </Button>
                  <Button asChild variant="outline" size="md" className="w-full">
                    <Link href="/login">Đăng nhập</Link>
                  </Button>
                </div>
              </div>
            )}

            {/* Error */}
            {status === 'error' && (
              <div className="rounded-md border border-hairline bg-canvas shadow-card p-8 text-center">
                <XCircle className="h-12 w-12 text-vv-error mx-auto" />
                <h2 className="text-display-sm text-ink mt-4">Không thể tạo link</h2>
                <p className="text-body-md text-vv-textMuted mt-2">{errorMsg}</p>
                <div className="mt-6 space-y-3">
                  <Button variant="pill" size="md" className="w-full" onClick={() => window.location.reload()}>
                    Thử lại
                  </Button>
                  <Button asChild variant="outline" size="md" className="w-full">
                    <Link href="/">Về trang chủ</Link>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ─── Editorial Band (Bottom CTA) ─── */}
      <section className="border-t border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section text-center">
          <FadeInView direction="up" delay={0.2}>
            <h2 className="text-display-md text-ink">Cách sử dụng</h2>
            <p className="mt-3 text-body-md text-vv-textMuted max-w-xl mx-auto">
              Dùng format: <code className="px-2 py-0.5 bg-surface-soft rounded-sm text-body-sm font-mono">vunven.vn/nhan-hat-gao?url=LINK_SẢN_PHẨM</code>
            </p>
            <p className="mt-2 text-body-sm text-vv-textMuted">
              Hỗ trợ Shopee, Lazada, TikTok Shop. Tích hợp iOS Shortcut và Chrome Extension.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
              <Button asChild variant="pill" size="pill">
                <Link href="/extension">Cài Extension</Link>
              </Button>
              <Button asChild variant="outline" size="pill">
                <Link href="/merchants">Xem cửa hàng</Link>
              </Button>
            </div>
          </FadeInView>
        </div>
      </section>
    </div>
  );
}
