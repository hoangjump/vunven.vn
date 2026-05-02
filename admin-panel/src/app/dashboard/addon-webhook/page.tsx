'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { api } from '@/lib/api';
import { Radio, RefreshCw, ExternalLink, Image, Link2, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';

interface AddonLink {
  original: string;
  expanded: string;
  platform: string;
  itemId?: string;
  skuId?: string;
  affiliateUrl?: string;
  shortUrl?: string;
}

interface AddonPrice {
  originalPrice: number;
  salePrice?: number;
  discountPercent: number;
  rawText: string;
}

interface AddonMedia {
  type: string;
  fileId?: string;
  url?: string;
  mimeType?: string;
  hasProduct?: boolean;
}

interface AddonMessage {
  id: number;
  source: string;
  channelUsername: string;
  messageId: number;
  text: string;
  processedText: string;
  links: AddonLink[];
  prices: AddonPrice[];
  media: AddonMedia[];
  hasAffiliateLink: boolean;
  hasPriceInfo: boolean;
  hasMedia: boolean;
  sentAt: string;
  capturedAt: string;
  createdAt: string;
}

// Uses admin JWT auth (via api axios instance), not webhook secret

export default function AddonWebhookPage() {
  const [messages, setMessages] = useState<AddonMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [channel, setChannel] = useState('');
  const [channels, setChannels] = useState<string[]>([]);

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ limit: '50' });
      if (channel) params.set('channel', channel);

      const res = await api.get(`/webhooks/addon/messages?${params}`);
      const list: AddonMessage[] = res.data?.data || [];
      setMessages(list);

      // Extract unique channels
      const uniqueChannels = Array.from(new Set(list.map(m => m.channelUsername))).sort();
      if (!channel) setChannels(uniqueChannels);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [channel]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const platformColor = (platform: string) => {
    switch (platform) {
      case 'shopee': return 'bg-orange-100 text-orange-700';
      case 'lazada': return 'bg-blue-100 text-blue-700';
      case 'tiktok': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Radio className="h-6 w-6 text-orange-500" />
            <div>
              <h1 className="text-2xl font-bold">Addon Webhook</h1>
              <p className="text-sm text-gray-500">Dữ liệu từ Telegram Monitor — {messages.length} tin nhắn</p>
            </div>
          </div>
          <button
            onClick={fetchMessages}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        {/* Channel Filter */}
        {channels.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setChannel('')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                !channel ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tất cả
            </button>
            {channels.map(ch => (
              <button
                key={ch}
                onClick={() => setChannel(ch)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  channel === ch ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        )}

        {/* Messages Table */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">#</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Kênh</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Nội dung</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">
                  <Link2 className="h-4 w-4 inline" />
                </th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">
                  <DollarSign className="h-4 w-4 inline" />
                </th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">
                  <Image className="h-4 w-4 inline" />
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Thời gian</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {messages.map(msg => (
                <>
                  <tr key={msg.id} className="hover:bg-gray-50 transition cursor-pointer" onClick={() => setExpandedId(expandedId === msg.id ? null : msg.id)}>
                    <td className="px-4 py-3 text-gray-400">{msg.id}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded">{msg.channelUsername}</span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <p className="truncate text-gray-700">{msg.text?.substring(0, 80) || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {msg.hasAffiliateLink ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-green-100 text-green-600 rounded-full text-xs font-bold">{msg.links?.length || 0}</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {msg.hasPriceInfo ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-yellow-100 text-yellow-600 rounded-full text-xs font-bold">{msg.prices?.length || 0}</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {msg.hasMedia ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-bold">{msg.media?.length || 0}</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatTime(msg.createdAt)}</td>
                    <td className="px-4 py-3">
                      {expandedId === msg.id ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                    </td>
                  </tr>
                  {/* Expanded Detail Row */}
                  {expandedId === msg.id && (
                    <tr key={`${msg.id}-detail`}>
                      <td colSpan={8} className="px-4 py-4 bg-gray-50">
                        <div className="space-y-4">
                          {/* Addon Processed Text */}
                          <div>
                            <h4 className="text-xs font-semibold text-blue-600 uppercase mb-1">
                              Đã xử lý bởi byvanhoang addon
                              {msg.text !== msg.processedText && !msg.links?.some((l: AddonLink) => l.shortUrl) && (
                                <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-[10px] font-bold">đã chỉnh sửa</span>
                              )}
                            </h4>
                            <p className="text-sm whitespace-pre-wrap bg-blue-50 p-3 rounded-lg border border-blue-200">{msg.text}</p>
                          </div>

                          {/* VunVen Processed Text — final result with affiliate links */}
                          {msg.processedText && msg.links?.some((l: AddonLink) => l.shortUrl || l.affiliateUrl) && (
                            <div>
                              <h4 className="text-xs font-semibold text-orange-600 uppercase mb-1">
                                Đã xử lý bởi VunVen
                                {msg.links?.some((l: AddonLink) => l.shortUrl) && (
                                  <span className="ml-2 px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-[10px] font-bold">
                                    {msg.links.filter((l: AddonLink) => l.shortUrl).length} link rút gọn
                                  </span>
                                )}
                              </h4>
                              <p className="text-sm whitespace-pre-wrap bg-orange-50 p-3 rounded-lg border border-orange-200">{msg.processedText}</p>
                            </div>
                          )}

                          {/* Links */}
                          {msg.links?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Links ({msg.links.length})</h4>
                              <div className="space-y-2">
                                {msg.links.map((link, i) => (
                                  <div key={i} className="bg-white p-3 rounded-lg border text-xs space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${platformColor(link.platform)}`}>
                                        {link.platform}
                                      </span>
                                      {(link as AddonLink).itemId && (
                                        <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs">
                                          itemId: {(link as AddonLink).itemId}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-gray-500">
                                      <span className="font-medium">Original:</span>{' '}
                                      <a href={link.original} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline break-all">
                                        {link.original}
                                      </a>
                                    </div>
                                    {link.expanded !== link.original && (
                                      <div className="text-green-700">
                                        <span className="font-medium">Expanded:</span>{' '}
                                        <a href={link.expanded} target="_blank" rel="noopener noreferrer" className="hover:underline break-all">
                                          {link.expanded}
                                        </a>
                                      </div>
                                    )}
                                    {link.affiliateUrl && (
                                      <div className="text-blue-700">
                                        <span className="font-medium">Affiliate:</span>{' '}
                                        <a href={link.affiliateUrl} target="_blank" rel="noopener noreferrer" className="hover:underline break-all">
                                          {link.affiliateUrl}
                                        </a>
                                      </div>
                                    )}
                                    {link.shortUrl && (
                                      <div className="text-orange-600 font-semibold">
                                        <span className="font-medium">VunVen:</span>{' '}
                                        <a href={link.shortUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                          {link.shortUrl}
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Prices */}
                          {msg.prices?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Giá ({msg.prices.length})</h4>
                              <div className="flex gap-2 flex-wrap">
                                {msg.prices.map((p, i) => (
                                  <div key={i} className="bg-white p-2 rounded-lg border text-xs">
                                    <span className="font-bold text-orange-600">-{p.discountPercent}%</span>
                                    <span className="ml-2 text-gray-500">{p.rawText}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Media */}
                          {msg.media?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Media ({msg.media.length})</h4>
                              <div className="flex gap-3 flex-wrap">
                                {msg.media.map((m, i) => (
                                  <div key={i} className="relative">
                                    {m.url && m.type === 'photo' ? (
                                      <a href={m.url} target="_blank" rel="noopener noreferrer">
                                        <img
                                          src={m.url}
                                          alt={`media-${i}`}
                                          className="w-24 h-24 object-cover rounded-lg border hover:opacity-80 transition"
                                        />
                                      </a>
                                    ) : (
                                      <div className="w-24 h-24 bg-gray-100 rounded-lg border flex items-center justify-center text-xs text-gray-400">
                                        {m.type}
                                      </div>
                                    )}
                                    {m.hasProduct && (
                                      <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[10px] px-1.5 rounded-full">SP</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Meta */}
                          <div className="flex gap-4 text-xs text-gray-400">
                            <span>ID: {msg.id}</span>
                            <span>MsgID: {msg.messageId}</span>
                            <span>Sent: {formatTime(msg.sentAt)}</span>
                            <span>Captured: {formatTime(msg.capturedAt)}</span>
                            <span>Saved: {formatTime(msg.createdAt)}</span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>

          {!loading && messages.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <Radio className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>Chưa có dữ liệu webhook</p>
            </div>
          )}

          {loading && (
            <div className="text-center py-12">
              <RefreshCw className="h-6 w-6 mx-auto animate-spin text-orange-500" />
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
