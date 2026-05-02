'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ShoppingBag,
  ExternalLink,
  Eye,
  User,
  Loader2,
  ArrowRight,
  Package,
} from 'lucide-react';
import api from '@/lib/api';

interface SavedProduct {
  id: number;
  name: string;
  platform: string;
  productUrl: string;
  affiliateUrl: string;
  shortUrl: string;
  imageUrl: string | null;
  price: number | null;
  shopName: string | null;
}

interface CollectionItem {
  id: number;
  affiliateUrl: string | null;
  shortUrl: string | null;
  savedProduct: SavedProduct;
}

interface CollectionData {
  id: number;
  title: string;
  description: string | null;
  slug: string;
  viewCount: number;
  items: CollectionItem[];
  creator: { fullName: string; avatarUrl?: string };
}

const platformConfig: Record<string, { label: string; color: string; bg: string }> = {
  shopee: { label: 'Shopee', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
  lazada: { label: 'Lazada', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  tiktok: { label: 'TikTok Shop', color: 'text-gray-800', bg: 'bg-gray-50 border-gray-200' },
};

export default function PublicCollectionPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [collection, setCollection] = useState<CollectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const { data } = await api.get(`/collections/public/${slug}`);
        setCollection(data.data);
      } catch {
        setError('Bộ sưu tập không tồn tại hoặc đã bị ẩn.');
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-orange-50 to-white">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-orange-50 to-white px-4 text-center">
        <Package className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">{error || 'Không tìm thấy'}</h2>
        <Link
          href="/"
          className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors text-sm font-medium"
        >
          Về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-gray-50">
      {/* Collection info */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{collection.title}</h1>
          {collection.description && (
            <p className="text-gray-500 mt-2 max-w-xl mx-auto">{collection.description}</p>
          )}
          <div className="flex items-center justify-center gap-4 mt-3 text-sm text-gray-400">
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" />
              {collection.creator.fullName}
            </span>
            <span className="flex items-center gap-1">
              <Package className="w-4 h-4" />
              {collection.items.length} sản phẩm
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {collection.viewCount} lượt xem
            </span>
          </div>
        </div>

        {/* Products grid */}
        {collection.items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Bộ sưu tập này chưa có sản phẩm</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {collection.items.map((item) => {
              const p = item.savedProduct;
              const cfg = platformConfig[p.platform] || platformConfig.shopee;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border overflow-hidden hover:shadow-lg transition-all bg-white"
                >
                  {/* Product image */}
                  <div className="relative w-full aspect-[4/3] bg-gradient-to-br from-gray-100 to-gray-200">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-4xl">
                          {p.platform === 'shopee' ? '🛒' : p.platform === 'lazada' ? '🏪' : '🛍️'}
                        </span>
                      </div>
                    )}
                    {/* Platform badge */}
                    <span className={`absolute top-2 left-2 text-xs font-bold px-2 py-0.5 rounded-lg shadow-sm ${cfg.bg}`}>
                      <span className={cfg.color}>{cfg.label}</span>
                    </span>
                    {/* Price badge */}
                    {p.price && (
                      <span className="absolute bottom-2 right-2 text-sm font-bold text-white bg-red-500/90 px-2.5 py-0.5 rounded-lg shadow-sm">
                        {Number(p.price).toLocaleString('vi-VN')}₫
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-2 min-h-[2.5rem]">
                      {p.name}
                    </h3>

                    {p.shopName && (
                      <p className="text-xs text-gray-400 mb-3">🏪 {p.shopName}</p>
                    )}

                    <a
                      href={item.shortUrl || item.affiliateUrl || p.shortUrl || p.affiliateUrl || p.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-2.5 bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold rounded-xl text-center hover:shadow-lg transition-all flex items-center justify-center gap-2"
                    >
                      Mua ngay
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* CTA */}
        <div className="mt-12 text-center">
          <div className="inline-block bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <ShoppingBag className="w-10 h-10 text-orange-500 mx-auto mb-3" />
            <h3 className="font-bold text-gray-800 mb-1">Tạo bộ sưu tập riêng</h3>
            <p className="text-sm text-gray-500 mb-4">
              Lưu sản phẩm yêu thích và chia sẻ cho bạn bè
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all"
            >
              Bắt đầu ngay <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
