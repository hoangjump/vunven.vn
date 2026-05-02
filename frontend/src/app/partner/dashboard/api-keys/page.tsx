'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { getApiBaseUrl } from '@/lib/utils';
import {
  Key,
  Copy,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Check,
  Loader2,
  Eye,
  EyeOff,
  Code2,
  BarChart3,
} from 'lucide-react';

interface ApiKeyInfo {
  keyPrefix?: string;
  createdAt?: string;
  lastUsedAt?: string;
}

interface Analytics {
  currentMonth?: {
    requests: number;
    converts: number;
    views: number;
    clicks: number;
  };
  tier?: string;
  limit?: number;
}

export default function PartnerApiKeysPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [keyInfo, setKeyInfo] = useState<ApiKeyInfo | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [confirmAction, setConfirmAction] = useState<'rotate' | 'revoke' | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=/partner/dashboard/api-keys');
      return;
    }
    loadData();
  }, [isAuthenticated, authLoading]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [profileRes, analyticsRes] = await Promise.allSettled([
        api.get('/partner/profile'),
        api.get('/partner/analytics'),
      ]);
      if (profileRes.status === 'fulfilled') {
        const data = profileRes.value.data.data || profileRes.value.data;
        setKeyInfo({
          keyPrefix: data.apiKeyPrefix,
          createdAt: data.apiKeyCreatedAt,
          lastUsedAt: data.apiKeyLastUsed,
        });
      }
      if (analyticsRes.status === 'fulfilled') {
        const data = analyticsRes.value.data.data || analyticsRes.value.data;
        setAnalytics(data);
      }
    } catch {
      setError('Không thể tải thông tin API key.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setProcessing(true);
    setError('');
    setNewKey(null);
    try {
      const res = await api.post('/partner/api-key/generate');
      const data = res.data.data || res.data;
      setNewKey(data.apiKey || data.key);
      setShowKey(true);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Tạo API key thất bại.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRotate = async () => {
    setProcessing(true);
    setError('');
    setNewKey(null);
    try {
      const res = await api.post('/partner/api-key/rotate');
      const data = res.data.data || res.data;
      setNewKey(data.apiKey || data.key);
      setShowKey(true);
      setConfirmAction(null);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Xoay API key thất bại.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRevoke = async () => {
    setProcessing(true);
    setError('');
    try {
      await api.delete('/partner/api-key');
      setKeyInfo(null);
      setNewKey(null);
      setConfirmAction(null);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Thu hồi API key thất bại.');
    } finally {
      setProcessing(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  const monthlyRequests = analytics?.currentMonth?.requests ?? 0;
  const monthlyLimit = analytics?.limit ?? 500;
  const usagePercent = monthlyLimit > 0
    ? Math.min(100, Math.round((monthlyRequests / monthlyLimit) * 100))
    : 0;

  const API_URL = getApiBaseUrl();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">API Keys</h1>
        <p className="text-gray-500 mt-1">Quản lý API key để tích hợp chuyển đổi link affiliate</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* New key display */}
      {newKey && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-green-800 mb-2">
                API Key mới - Sao chep ngay! Key chi hien thi MOT LAN duy nhat.
              </p>
              <div className="flex items-center gap-2 bg-white rounded-lg border border-green-300 p-3">
                <code className="flex-1 text-sm font-mono text-gray-900 break-all">
                  {showKey ? newKey : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => copyToClipboard(newKey)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
                >
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Current key info */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Key className="w-5 h-5 text-orange-600" />
          <h2 className="text-lg font-semibold text-gray-900">API Key hiện tại</h2>
        </div>

        {keyInfo?.keyPrefix ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <code className="text-sm font-mono text-gray-700">{keyInfo.keyPrefix}••••••••••••</code>
            </div>
            {keyInfo.createdAt && (
              <p className="text-xs text-gray-400">
                Tạo lúc: {new Date(keyInfo.createdAt).toLocaleDateString('vi-VN')}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setConfirmAction('rotate')}
                disabled={processing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" />
                Xoay key
              </button>
              <button
                onClick={() => setConfirmAction('revoke')}
                disabled={processing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                Thu hồi key
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-500 text-sm">Chua co API key. Tao key de bat dau su dung API.</p>
            <button
              onClick={handleGenerate}
              disabled={processing}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-5 py-2.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-orange-200 transition-all disabled:opacity-50"
            >
              {processing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Key className="w-5 h-5" />}
              {processing ? 'Đang tạo...' : 'Tạo API Key'}
            </button>
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      {confirmAction && (
        <div className="bg-white rounded-xl border-2 border-amber-300 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">
                {confirmAction === 'rotate' ? 'Xác nhận xoay API key?' : 'Xác nhận thu hồi API key?'}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {confirmAction === 'rotate'
                  ? 'Key cũ sẽ bị vô hiệu hóa ngay lập tức. Key mới sẽ được tạo.'
                  : 'Key sẽ bị xóa vĩnh viễn. Các ứng dụng đang dùng key này sẽ ngừng hoạt động.'}
              </p>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={confirmAction === 'rotate' ? handleRotate : handleRevoke}
                  disabled={processing}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                  Xác nhận
                </button>
                <button
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Usage */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-orange-600" />
          <h2 className="text-lg font-semibold text-gray-900">API Usage tháng này</h2>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">
              {monthlyRequests} / {monthlyLimit} requests
            </span>
            <span className="text-gray-500">{usagePercent}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${
                usagePercent > 90 ? 'bg-red-500' : usagePercent > 70 ? 'bg-amber-500' : 'bg-green-500'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* API Docs */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Code2 className="w-5 h-5 text-orange-600" />
          <h2 className="text-lg font-semibold text-gray-900">Hướng dẫn sử dụng API</h2>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Sử dụng API key để chuyển đổi link affiliate từ ứng dụng của bạn.
        </p>
        <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
          <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap">
{`curl -X POST "${API_URL}/partner/convert" \\
  -H "Content-Type: application/json" \\
  -H "x-partner-key: YOUR_API_KEY" \\
  -d '{
    "url": "https://shopee.vn/product/123",
    "platform": "shopee",
    "subId1": "campaign_01",
    "subId2": "banner_top",
    "subId3": "homepage"
  }'`}
          </pre>
        </div>

        {/* Sub ID explanation */}
        <div className="mt-4 space-y-3">
          <div className="p-4 bg-orange-50 border border-orange-100 rounded-lg">
            <p className="text-sm font-semibold text-orange-800 mb-2">Sub ID — Theo dõi nguồn traffic</p>
            <p className="text-sm text-orange-700 mb-3">
              Sử dụng <code className="bg-orange-100 px-1.5 py-0.5 rounded text-xs font-mono">subId1</code> đến <code className="bg-orange-100 px-1.5 py-0.5 rounded text-xs font-mono">subId5</code> để
              gắn thông tin tracking tùy ý vào mỗi link. Hữu ích để phân biệt nguồn traffic, chiến dịch, vị trí quảng cáo,...
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-orange-800">
                    <th className="pb-2 pr-4 font-semibold">Tham số</th>
                    <th className="pb-2 pr-4 font-semibold">Bắt buộc</th>
                    <th className="pb-2 font-semibold">Ví dụ</th>
                  </tr>
                </thead>
                <tbody className="text-orange-700">
                  <tr><td className="py-1 pr-4 font-mono text-xs">subId1</td><td className="py-1 pr-4">Không</td><td className="py-1">Tên chiến dịch</td></tr>
                  <tr><td className="py-1 pr-4 font-mono text-xs">subId2</td><td className="py-1 pr-4">Không</td><td className="py-1">Vị trí quảng cáo</td></tr>
                  <tr><td className="py-1 pr-4 font-mono text-xs">subId3</td><td className="py-1 pr-4">Không</td><td className="py-1">Trang nguồn</td></tr>
                  <tr><td className="py-1 pr-4 font-mono text-xs">subId4</td><td className="py-1 pr-4">Không</td><td className="py-1">Loại nội dung</td></tr>
                  <tr><td className="py-1 pr-4 font-mono text-xs">subId5</td><td className="py-1 pr-4">Không</td><td className="py-1">Tùy chỉnh</td></tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-orange-600 mt-2">Mỗi sub ID tối đa 100 ký tự. Các giá trị sẽ được ghép vào tracking link dạng: <code className="bg-orange-100 px-1 rounded font-mono">nickname-subId1-subId2-...</code></p>
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Response:</strong> API trả về link affiliate đã chuyển đổi kèm tracking ID của partner.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
