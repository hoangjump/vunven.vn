'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ShoppingBag,
  Eye,
  User,
  Loader2,
  ArrowRight,
  Package,
} from 'lucide-react';
import api from '@/lib/api';
import { PropertyCard } from '@/components/ui/property-card';
import { FadeInView } from '@/components/ui/fade-in-view';
import { Button } from '@/components/ui/button';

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
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Loader2 className="h-8 w-8 animate-spin text-vv-orange" />
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
        <Package className="mb-4 h-16 w-16 text-vv-textMuted" />
        <h2 className="text-display-lg text-ink">{error || 'Không tìm thấy'}</h2>
        <Link href="/" className="mt-6">
          <Button variant="primary" size="md">
            Về trang chủ
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-[1280px] px-4 py-section">
        {/* Collection header */}
        <FadeInView direction="up">
          <div className="mb-10">
            <h1 className="text-display-lg text-ink">{collection.title}</h1>
            {collection.description && (
              <p className="mt-2 max-w-2xl text-body-md text-vv-textMuted">
                {collection.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-body-sm text-vv-textMuted">
              <span className="flex items-center gap-1">
                <User className="h-4 w-4" />
                {collection.creator.fullName}
              </span>
              <span className="flex items-center gap-1">
                <Package className="h-4 w-4" />
                {collection.items.length} sản phẩm
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {collection.viewCount} lượt xem
              </span>
            </div>
          </div>
        </FadeInView>

        {/* Products grid — 4-col desktop, 2-col tablet, 1-col mobile */}
        {collection.items.length === 0 ? (
          <FadeInView direction="up" delay={0.1}>
            <div className="py-12 text-center text-vv-textMuted">
              <Package className="mx-auto mb-3 h-12 w-12 opacity-30" />
              <p className="text-body-md">Bộ sưu tập này chưa có sản phẩm</p>
            </div>
          </FadeInView>
        ) : (
          <FadeInView direction="up" delay={0.1}>
            <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
              {collection.items.map((item, index) => {
                const p = item.savedProduct;
                const buyUrl =
                  item.shortUrl ||
                  item.affiliateUrl ||
                  p.shortUrl ||
                  p.affiliateUrl ||
                  p.productUrl;

                return (
                  <PropertyCard
                    key={item.id}
                    href={buyUrl}
                    image={{
                      src: p.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name.charAt(0))}&background=f7f7f7&color=222222&size=256`,
                      alt: p.name,
                    }}
                    title={p.name}
                    metaLines={[
                      p.shopName ? `🏪 ${p.shopName}` : p.platform.charAt(0).toUpperCase() + p.platform.slice(1),
                    ]}
                    priceLine={
                      p.price
                        ? { primary: `${Number(p.price).toLocaleString('vi-VN')}₫` }
                        : undefined
                    }
                    badge={
                      p.platform === 'shopee'
                        ? { label: 'Shopee', variant: 'neutral' }
                        : p.platform === 'lazada'
                          ? { label: 'Lazada', variant: 'neutral' }
                          : p.platform === 'tiktok'
                            ? { label: 'TikTok', variant: 'neutral' }
                            : undefined
                    }
                    priority={index < 4}
                  />
                );
              })}
            </div>
          </FadeInView>
        )}

        {/* CTA section */}
        <FadeInView direction="up" delay={0.2}>
          <div className="mt-section text-center">
            <div className="inline-block rounded-md border border-hairline bg-canvas p-6 shadow-card">
              <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-vv-orange" />
              <h3 className="text-title-md text-ink">Tạo bộ sưu tập riêng</h3>
              <p className="mt-1 text-body-sm text-vv-textMuted">
                Lưu sản phẩm yêu thích và chia sẻ cho bạn bè
              </p>
              <Link href="/login" className="mt-4 inline-block">
                <Button variant="primary" size="md">
                  Bắt đầu ngay <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </FadeInView>
      </div>
    </div>
  );
}
