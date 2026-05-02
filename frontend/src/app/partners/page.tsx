'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Store,
  Search,
  Filter,
  Percent,
  Star,
  ExternalLink,
  Grid3X3,
  List,
  ArrowUpRight,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import Image from 'next/image';
import { merchantService } from '@/lib/api';
import { BrandWordmark, MarketingPageHero } from '@/components/marketing-page-hero';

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
  { id: 'home', name: 'Nhà cửa' }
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
      // API returns { success: true, data: { data: [...], meta: {...} } }
      const merchantsData = response?.data?.data || response?.data || [];
      // Filter out invalid merchants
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

  const featuredMerchants = filteredMerchants.filter(m => m.isFeatured);
  const regularMerchants = filteredMerchants.filter(m => !m.isFeatured);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <MarketingPageHero
        iconName="store"
        title="Đối tác của"
        accent={<BrandWordmark />}
        description={`Khám phá ${merchants.length}+ thương hiệu và lọc nhanh theo danh mục, ưu đãi hạt gạo.`}
      >
        <div>
          <div className="text-sm font-semibold text-gray-900">Tìm thương hiệu</div>
          <div className="mt-3">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Tìm kiếm thương hiệu..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 h-12 text-base rounded-xl border-gray-200 shadow-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('grid')}
                    className={`h-12 w-12 rounded-xl ${viewMode === 'grid' ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
                  >
                    <Grid3X3 className="w-5 h-5" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('list')}
                    className={`h-12 w-12 rounded-xl ${viewMode === 'list' ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
                  >
                    <List className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap justify-center gap-2">
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant={activeCategory === cat.id ? 'default' : 'outline'}
                    onClick={() => setActiveCategory(cat.id)}
                    size="sm"
                    className={activeCategory === cat.id ? 'bg-orange-500 hover:bg-orange-600 rounded-full' : 'rounded-full'}
                  >
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>
        </div>
      </MarketingPageHero>

      <div className="container mx-auto px-4 pb-20">
        {/* Featured Partners */}
        {featuredMerchants.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-12">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Star className="w-6 h-6 text-yellow-500 fill-yellow-500" />
              <span className="text-gray-900">Đối tác </span>
              <span className="text-orange-500">nổi bật</span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredMerchants.slice(0, 6).map((merchant, index) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-all group h-full overflow-hidden">
                    <CardContent className="p-0">
                      <div className="bg-gradient-to-br from-red-500 to-orange-500 p-6 text-white">
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center overflow-hidden">
                            {merchant.logoUrl ? (
                              <Image src={merchant.logoUrl} alt={merchant.name} width={48} height={48} className="object-contain" />
                            ) : (
                              <Store className="w-8 h-8 text-orange-500" />
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-3xl font-bold">đến {merchant.cashbackRate}%</div>
                            <div className="text-sm opacity-80">hạt gạo thưởng</div>
                          </div>
                        </div>
                        <h3 className="text-xl font-bold">{merchant.name}</h3>
                      </div>
                      <div className="p-4 flex items-center justify-between">
                        <span className="text-sm text-gray-500">{merchant.category?.name || 'Khác'}</span>
                        <span className="text-orange-500 flex items-center gap-1 text-sm font-medium group-hover:underline">
                          Mua sắm ngay <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {/* All Partners */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <h2 className="text-2xl font-bold mb-6">
            <span className="text-gray-900">Tất cả </span>
            <span className="text-orange-500">đối tác</span>
            <span className="text-sm font-normal text-gray-500 ml-2">({filteredMerchants.length} thương hiệu)</span>
          </h2>

          {filteredMerchants.length === 0 ? (
            <Card className="border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <Store className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Không tìm thấy đối tác</h3>
                <p className="text-gray-500">Thử tìm kiếm với từ khóa khác</p>
              </CardContent>
            </Card>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {regularMerchants.map((merchant, index) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <Card className="border-0 shadow-md hover:shadow-lg transition-all group h-full">
                    <CardContent className="p-4 text-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform overflow-hidden">
                        {merchant.logoUrl ? (
                          <Image src={merchant.logoUrl} alt={merchant.name} width={40} height={40} className="object-contain" />
                        ) : (
                          <Store className="w-8 h-8 text-gray-400" />
                        )}
                      </div>
                      <h3 className="font-medium text-gray-900 mb-1 text-sm line-clamp-1">{merchant.name}</h3>
                      <div className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        <Percent className="w-3 h-3" />
                        đến {merchant.cashbackRate}%
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {regularMerchants.map((merchant, index) => (
                <Link key={merchant.merchantId} href={`/merchants/${merchant.slug}`}>
                  <Card className="border-0 shadow-md hover:shadow-lg transition-all group">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center shrink-0 overflow-hidden">
                        {merchant.logoUrl ? (
                          <Image src={merchant.logoUrl} alt={merchant.name} width={36} height={36} className="object-contain" />
                        ) : (
                          <Store className="w-7 h-7 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 group-hover:text-orange-500 transition-colors">{merchant.name}</h3>
                        <p className="text-sm text-gray-500">{merchant.category?.name || 'Khác'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                          <Percent className="w-4 h-4" />
                          đến {merchant.cashbackRate}%
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
