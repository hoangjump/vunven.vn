'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  History,
  Info,
  Link2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

type FacebookOfferContent = {
  moduleKey: string;
  isEnabled: boolean;
  title: string;
  subtitle: string;
  icon: string;
  facebookPostUrl: string;
  inputLabel: string;
  inputPlaceholder: string;
  submitLabel: string;
  loadingLabel: string;
  supportText: string;
  successTitle: string;
  copyLabel: string;
  copiedLabel: string;
  openFacebookCtaTitle: string;
  openFacebookCtaSubtitle: string;
  articleCtaTitle: string;
  articleCtaSubtitle: string;
  trackingNote: string;
  trackingSource: string;
  steps: string[];
};

const defaultContent: FacebookOfferContent = {
  moduleKey: 'facebook_offer',
  isEnabled: true,
  title: 'Tạo Link Shopee cho Facebook',
  subtitle: 'Tạo link nhận hạt gạo và dán vào bài viết Facebook mẫu',
  icon: 'facebook_offer',
  facebookPostUrl: 'https://www.facebook.com/share/p/187cEUCxJL/',
  inputLabel: 'Link Shopee gốc',
  inputPlaceholder: 'https://shopee.vn/product/...',
  submitLabel: 'Tạo Link',
  loadingLabel: 'Đang tạo...',
  supportText: 'Hỗ trợ link sản phẩm, shop, deal, voucher từ Shopee',
  successTitle: 'Link đã tạo thành công',
  copyLabel: 'Copy',
  copiedLabel: 'Đã copy!',
  openFacebookCtaTitle: 'Đăng lên Facebook ngay',
  openFacebookCtaSubtitle: 'Mở bài viết mẫu để comment link',
  articleCtaTitle: 'Bấm vào đây để mở bài viết',
  articleCtaSubtitle: 'Dán link ngay dưới bài viết này để nhận voucher MXH',
  trackingNote:
    'Link chỉ tracking nguồn VunVenFacebook, không tracking user cụ thể.',
  trackingSource: 'VunVenFacebook',
  steps: [
    'Dán link Shopee vào ô nhập',
    'Nhấn Tạo Link để lấy link nhận hạt gạo',
    'Mở bài viết Facebook mẫu và dán link vừa tạo',
  ],
};

export default function FacebookLinkPage() {
  const [content, setContent] = useState<FacebookOfferContent>(defaultContent);
  const [contentLoading, setContentLoading] = useState(true);
  const [originalLink, setOriginalLink] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<{ original: string; short: string }[]>(
    [],
  );

  useEffect(() => {
    let cancelled = false;

    const loadContent = async () => {
      try {
        const response = await fetch(
          `${API_URL}/mobile/extensions/facebook-offer?platform=web`,
          {
            cache: 'no-store',
          },
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();
        if (!cancelled && data?.success && data.data) {
          setContent((prev) => ({ ...prev, ...data.data }));
        }
      } catch {
        // Keep fallback content on web if API is temporarily unavailable.
      } finally {
        if (!cancelled) {
          setContentLoading(false);
        }
      }
    };

    void loadContent();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleGenerate = async () => {
    if (!content.isEnabled) {
      setError('Tính năng này đang tạm tắt');
      return;
    }

    if (!originalLink.trim()) {
      setError('Vui lòng nhập link Shopee');
      return;
    }

    if (!originalLink.toLowerCase().includes('shopee')) {
      setError('Link không hợp lệ. Vui lòng nhập link từ Shopee');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedLink('');

    try {
      const response = await fetch(
        `${API_URL}/mobile/extensions/facebook-offer/generate-link`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            originalLink: originalLink.trim(),
            region: 'vn',
            subId1: content.trackingSource,
          }),
        },
      );

      const data = await response.json();
      if (data.success && data.data) {
        const finalLink = data.data.shortLink || data.data.affiliateLink;
        setGeneratedLink(finalLink);
        setHistory((prev) => [
          { original: originalLink.trim(), short: finalLink },
          ...prev.slice(0, 9),
        ]);
      } else {
        setError(data.error || 'Không thể tạo link');
      }
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5]">
      <div className="bg-gradient-to-b from-[#1877F2] to-[#0d65d9] text-white">
        <div className="mx-auto max-w-xl px-4 pb-14 pt-10 text-center">
          <div className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 shadow-lg backdrop-blur-sm">
            <svg
              className="h-9 w-9 text-white"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold sm:text-3xl">{content.title}</h1>
          <p className="mt-2 text-sm text-blue-100">{content.subtitle}</p>
        </div>
      </div>

      <div className="-mt-8 mx-auto max-w-xl space-y-4 px-4 pb-10">
        <div className="rounded-2xl bg-white p-5 shadow-md">
          <label className="mb-2 block text-sm font-semibold text-gray-700">
            {content.inputLabel}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="url"
                value={originalLink}
                onChange={(event) => {
                  setOriginalLink(event.target.value);
                  setError('');
                }}
                placeholder={content.inputPlaceholder}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500"
                onKeyDown={(event) =>
                  event.key === 'Enter' && !loading && handleGenerate()
                }
                disabled={!content.isEnabled}
              />
            </div>
            <button
              onClick={handleGenerate}
              disabled={loading || contentLoading || !content.isEnabled}
              className="flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 font-semibold text-white shadow-sm transition-all hover:bg-[#166FE5] disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
              <span className="hidden sm:inline">
                {loading ? content.loadingLabel : content.submitLabel}
              </span>
            </button>
          </div>

          <p className="mt-2 text-xs text-gray-400">{content.supportText}</p>

          {!content.isEnabled && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Tính năng này đang tạm tắt trong mục Mở rộng của admin.
            </div>
          )}

          {error && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {generatedLink && (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    <Check className="h-4 w-4" />
                    {content.successTitle}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2.5">
                    <code className="break-all text-sm text-emerald-800">
                      {generatedLink}
                    </code>
                  </div>
                  <button
                    onClick={() => copyToClipboard(generatedLink)}
                    className={`flex flex-shrink-0 items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                      copied
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                    }`}
                  >
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? content.copiedLabel : content.copyLabel}
                  </button>
                </div>
              </div>

              <a
                href={content.facebookPostUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full items-center justify-between rounded-xl bg-[#1877F2] px-4 py-3.5 text-white shadow-sm transition-all hover:bg-[#166FE5]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20">
                    <svg
                      className="h-5 w-5 text-white"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold">
                      {content.openFacebookCtaTitle}
                    </p>
                    <p className="text-[11px] text-blue-200">
                      {content.openFacebookCtaSubtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-white/60 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-md">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
            <Info className="h-4 w-4 text-blue-500" />
            Cách sử dụng
          </h3>
          <div className="space-y-3">
            {content.steps.map((step, index) => (
              <div key={`${step}-${index}`} className="flex items-center gap-3">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm">
                  {index + 1}
                </div>
                <p className="text-sm text-gray-600">{step}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-gray-100 pt-4">
            <div className="flex items-start gap-2.5 text-xs text-gray-500">
              <span className="mt-0.5 text-blue-500">⚡</span>
              <p>{content.trackingNote}</p>
            </div>
          </div>
        </div>

        <a
          href={content.facebookPostUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group block rounded-2xl bg-white p-5 shadow-md transition-shadow hover:shadow-lg"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-[#1877F2]">
              <svg
                className="h-6 w-6 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900">
                {content.articleCtaTitle}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {content.articleCtaSubtitle}
              </p>
            </div>
            <ExternalLink className="h-4 w-4 flex-shrink-0 text-gray-400 transition-colors group-hover:text-blue-500" />
          </div>
        </a>

        {history.length > 0 && (
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
              <History className="h-4 w-4 text-gray-500" />
              Lịch sử tạo link
            </h3>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {history.map((item, index) => (
                <div
                  key={`${item.short}-${index}`}
                  className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 transition-colors hover:bg-gray-100"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-gray-400">
                      {item.original}
                    </p>
                    <p className="truncate text-sm font-medium text-blue-600">
                      {item.short}
                    </p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(item.short)}
                    className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-100"
                  >
                    <Copy className="h-3 w-3" />
                    {content.copyLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
