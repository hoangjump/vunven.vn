'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api, { urlShortenerService } from '@/lib/api';

export default function GenerateLinkPage() {
  const router = useRouter();
  const [originalLink, setOriginalLink] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [shortUrl, setShortUrl] = useState(''); // Link rút gọn từ hệ thống
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<{ original: string; short: string; shortUrl?: string }[]>([]);
  
  // Ưu tiên link rút gọn nếu có
  const displayLink = shortUrl || generatedLink;

  const handleGenerate = async () => {
    if (!originalLink.trim()) {
      setError('Vui lòng nhập link Shopee');
      return;
    }

    // Validate link
    if (!originalLink.match(/^https?:\/\/(www\.)?(shopee|shp)\.(vn|co\.th|co\.id|com\.my|sg|ph|tw|com\.br)/)) {
      setError('Link không hợp lệ. Vui lòng nhập link từ Shopee');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedLink('');
    setShortUrl('');

    try {
      const response = await api.post('/shopee/generate-link', {
        originalLink: originalLink.trim(),
        region: 'vn',
      });

      if (response.data.success) {
        const affiliateLink = response.data.shortLink;
        setGeneratedLink(affiliateLink);
        
        // Tự động rút gọn link bằng URL shortener của hệ thống
        let finalShortUrl = '';
        try {
          const shortUrlResponse = await urlShortenerService.createShortUrl({
            originalUrl: affiliateLink,
            title: `Shopee Hoàn Tiền - ${new Date().toLocaleDateString('vi-VN')}`,
          });
          
          if (shortUrlResponse.success && shortUrlResponse.data?.shortUrl) {
            finalShortUrl = shortUrlResponse.data.shortUrl;
            setShortUrl(finalShortUrl);
          }
        } catch (shortErr) {
          console.log('Could not shorten link, using original:', shortErr);
        }
        
        // Add to history
        setHistory(prev => [
          { original: originalLink, short: affiliateLink, shortUrl: finalShortUrl },
          ...prev.slice(0, 9), // Keep last 10
        ]);
      } else {
        setError(response.data.message || 'Không thể tạo link');
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.push('/login');
        return;
      }
      setError(err.response?.data?.message || 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            🔗 Tạo Link Hoàn Tiền
          </h1>
          <p className="text-gray-600">
            Dán link Shopee vào đây để tạo link cashback của bạn
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          {/* Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Link Shopee gốc
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={originalLink}
                onChange={(e) => setOriginalLink(e.target.value)}
                placeholder="https://shopee.vn/product/..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="px-6 py-3 bg-orange-500 text-white font-medium rounded-xl hover:bg-orange-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Đang tạo...</span>
                  </>
                ) : (
                  <>
                    <span>✨</span>
                    <span>Tạo Link</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Hỗ trợ link sản phẩm, shop, campaign từ Shopee Vietnam
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              ❌ {error}
            </div>
          )}

          {/* Result */}
          {generatedLink && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
              <p className="text-sm font-medium text-green-700 mb-2">
                ✅ Link nhận hạt gạo của bạn:
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={displayLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-3 py-2 bg-white border border-green-300 rounded-lg text-sm font-mono text-green-700 hover:text-green-900 hover:bg-green-50 transition truncate block"
                >
                  {displayLink}
                </a>
                <button
                  onClick={() => copyToClipboard(displayLink)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium"
                >
                  {copied ? '✓ Đã copy' : '📋 Copy'}
                </button>
                <a
                  href={displayLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition text-sm font-medium"
                >
                  Mua ngay
                </a>
              </div>
              <p className="mt-2 text-xs text-green-600">
                💰 Click "Mua ngay" hoặc copy link để nhận cashback!
              </p>
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="font-bold text-gray-800 mb-4">📖 Cách hoạt động</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold flex-shrink-0">
                1
              </div>
              <div>
                <p className="font-medium text-gray-800">Copy link sản phẩm từ Shopee</p>
                <p className="text-sm text-gray-500">Tìm sản phẩm trên Shopee và copy link</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold flex-shrink-0">
                2
              </div>
              <div>
                <p className="font-medium text-gray-800">Dán vào đây và tạo link</p>
                <p className="text-sm text-gray-500">Hệ thống sẽ tạo link nhận hạt gạo cho bạn</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold flex-shrink-0">
                3
              </div>
              <div>
                <p className="font-medium text-gray-800">Chia sẻ hoặc mua hàng qua link</p>
                <p className="text-sm text-gray-500">Mọi đơn hàng qua link sẽ được nhận hạt gạo</p>
              </div>
            </div>
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="font-bold text-gray-800 mb-4">🕐 Lịch sử tạo link</h2>
            <div className="space-y-2">
              {history.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-xs text-gray-500 truncate">{item.original}</p>
                    <a 
                      href={item.shortUrl || item.short}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-mono text-orange-600 hover:text-orange-700 truncate block"
                    >
                      {item.shortUrl || item.short}
                    </a>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyToClipboard(item.shortUrl || item.short)}
                      className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 rounded transition"
                    >
                      Copy
                    </button>
                    <a
                      href={item.shortUrl || item.short}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 text-sm bg-orange-500 text-white hover:bg-orange-600 rounded transition"
                    >
                      Mua
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Back button */}
        <div className="mt-6 text-center">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            ← Quay lại Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
