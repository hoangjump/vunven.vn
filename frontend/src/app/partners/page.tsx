'use client';

import { useState, useEffect } from 'react';
import {
  Store,
  Search,
  Percent,
  Star,
  Grid3X3,
  List,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import Image from 'next/image';
import { merchantService } from '@/lib/api';
import { FadeInView } from '@/components/ui/fade-in-view';

interface Merchant {
  merchantId: number;
  name: string;
  slug: string;
  logoUrl: string;
  commissionRate: number;
  cashbackRate: number;
  isFeatured: boolean;
  category?: {
    name: string;
  };
}

const categories = [
  { id: 'all', name: 'Tất cả' },
  { id: 'fashion', name: 'Thời trang' },
  { id: 'electronics', name: 'Điện tử' },
  { id: 'beauty', name: 'Làm đẹp' },
  { id: 'food', name: 'Ẩm thực' },
  { id: 'travel', name: 'Du lịch' },
  { id: 'home', name: 'Nhà cửa' },
];

export default function PartnersPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    loadMerchants();
  }, []);

  const loadMerchants = async () => {
    try {
      const response = await merchantService.getMerchants();
      const merchantsData = response?.data?.data || response?.data || [];
      const validMerchants = Array.isArray(merchantsData)
        ? merchantsData.filter((m: Merchant) => m && m.name && m.merchantId)
        : [];
      setMerchants(validMerchants);
    } catch (error) {
      console.error('Failed to load merchants:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredMerchants = merchants.filter((merchant) => {
    if (!merchant || !merchant.name) return false;
    const matchSearch = merchant.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = activeCategory === 'all' || merchant.category?.name?.toLowerCase() === activeCategory;
    return matchSearch && matchCategory;
  });

  const featuredMerchants = filteredMerchants.filter((m) => m.isFeatured);
  const regularMerchants = filteredMerchants.filter((m) => !m.isFeatured);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--vv-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      {/* Hero band */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-[1280px] px-4 py-12 tablet:py-16">
          <FadeInView>
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-display-xl text-ink mb-3">
                Đối tác của{' '}
                <img src="/vunven.svg" alt="Vun Vén" className="inline-block h-7 tablet:h-8 align-middle" />
              </h1>
              <p className="text-body-md text-vv-textMuted mb-8">
                Khám phá {merchants.length}+ thương hiệu và lọc nhanh theo danh mục, ưu đãi hạt gạo.
              </p>

              {/* Search + view toggle */}
              <div className="flex flex-col tablet:flex-row gap-3 max-w-xl mx-auto mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-vv-textMuted" />
                  <Input
                    type="text"
                    placeholder="Tìm kiếm thương hiệu..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 h-12 text-body-md rounded-sm border-hairline"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'primary' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('grid')}
                    className="h-12 w-12"
                  >
                    <Grid3X3 className="w-5 h-5" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'primary' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('list')}
                    className="h-12 w-12"
                  >
                    <List className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Category filter chips */}
              <div className="flex flex-wrap justify-center gap-2">
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant={activeCategory === cat.id ? 'pill' : 'outline'}
                    size="sm"
                    onClick={() => setActiveCategory(cat.id)}
                    className="rounded-full"
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Content */}
      <div className="mx-auto max-w-[1280px] px-4 py-10">
        {/* Featured Partners */}
        {featuredMerchants.length > 0 && (
          <FadeInView className="mb-12">
            <h2 className="text-display-sm text-ink mb-6 flex items-center gap-2">
              <Star className="w-5 h-5 text-[var(--vv-primary)]" />
              Đối tác nổi bật
            </h2>
            <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4">
              {featuredMerchants.slice(0, 6).map((merchant) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <div className="rounded-md border border-hairline bg-canvas overflow-hidden hover:shadow-card transition-shadow group">
                    <div className="bg-[var(--vv-primary)] p-5 text-on-primary">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-14 h-14 bg-canvas rounded-sm flex items-center justify-center overflow-hidden">
                          {merchant.logoUrl ? (
                            <Image src={merchant.logoUrl} alt={merchant.name} width={40} height={40} className="object-contain" />
                          ) : (
                            <Store className="w-6 h-6 text-[var(--vv-primary)]" />
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-display-sm font-bold">đến {merchant.cashbackRate}%</div>
                          <div className="text-body-sm opacity-80">hạt gạo thưởng</div>
                        </div>
                      </div>
                      <h3 className="text-title-md">{merchant.name}</h3>
                    </div>
                    <div className="p-4 flex items-center justify-between">
                      <span className="text-body-sm text-vv-textMuted">{merchant.category?.name || 'Khác'}</span>
                      <span className="text-body-sm text-ink font-medium flex items-center gap-1 group-hover:underline">
                        Mua sắm ngay <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </FadeInView>
        )}

        {/* All Partners */}
        <FadeInView>
          <h2 className="text-display-sm text-ink mb-6">
            Tất cả đối tác
            <span className="text-body-sm font-normal text-vv-textMuted ml-2">({filteredMerchants.length} thương hiệu)</span>
          </h2>

          {filteredMerchants.length === 0 ? (
            <div className="rounded-md border border-hairline bg-canvas p-12 text-center">
              <Store className="w-10 h-10 text-hairline mx-auto mb-3" />
              <h3 className="text-title-md text-ink mb-1">Không tìm thấy đối tác</h3>
              <p className="text-body-sm text-vv-textMuted">Thử tìm kiếm với từ khóa khác</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4 gap-4">
              {regularMerchants.map((merchant) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <div className="rounded-md border border-hairline bg-canvas p-4 text-center hover:shadow-card transition-shadow group">
                    <div className="w-14 h-14 bg-surface-soft rounded-sm flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform overflow-hidden">
                      {merchant.logoUrl ? (
                        <Image src={merchant.logoUrl} alt={merchant.name} width={36} height={36} className="object-contain" />
                      ) : (
                        <Store className="w-6 h-6 text-vv-textMuted" />
                      )}
                    </div>
                    <h3 className="text-title-md text-ink mb-1 text-sm line-clamp-1">{merchant.name}</h3>
                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--vv-sprout-soft)] text-[var(--vv-success)] rounded-full text-badge font-medium">
                      <Percent className="w-3 h-3" />
                      đến {merchant.cashbackRate}%
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {regularMerchants.map((merchant) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <div className="rounded-md border border-hairline bg-canvas p-4 flex items-center gap-4 hover:shadow-card transition-shadow group">
                    <div className="w-12 h-12 bg-surface-soft rounded-sm flex items-center justify-center shrink-0 overflow-hidden">
                      {merchant.logoUrl ? (
                        <Image src={merchant.logoUrl} alt={merchant.name} width={32} height={32} className="object-contain" />
                      ) : (
                        <Store className="w-5 h-5 text-vv-textMuted" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-title-md text-ink group-hover:underline">{merchant.name}</h3>
                      <p className="text-body-sm text-vv-textMuted">{merchant.category?.name || 'Khác'}</p>
                    </div>
                    <div className="shrink-0">
                      <div className="inline-flex items-center gap-1 px-3 py-1 bg-[var(--vv-sprout-soft)] text-[var(--vv-success)] rounded-full text-body-sm font-medium">
                        <Percent className="w-3.5 h-3.5" />
                        đến {merchant.cashbackRate}%
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </FadeInView>
      </div>
    </div>
  );
}
