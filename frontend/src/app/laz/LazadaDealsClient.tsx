'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchEcosystemJson } from '@/lib/ecosystem-client';
import {
  Search, ShoppingBag, Tag, TrendingUp, Star, ChevronLeft, ChevronRight,
  Percent, Package,
} from 'lucide-react';

// ─── Types ─────────────────────────────────────────────────

interface LazadaProduct {
  id: number;
  itemId: string;
  title: string;
  imageUrl: string;
  price: string;            // "73,759"
  discountPercent: string;  // "44%"
  commission: string;       // "4%"
  soldCount: string;        // "57"
  campaignId: string;       // "Bonus_TMALL"
  link: string;             // web link
  affiliateLink: string;
  rawData?: Record<string, unknown>;
}

interface Campaign {
  name: string;
  count: number;
}

// ─── Config ────────────────────────────────────────────────

const LIMIT = 20;

interface LazadaPayload<T> {
  success: boolean;
  data?: T;
  meta?: {
    nextToken?: string;
    [key: string]: unknown;
  };
}

interface ProductsPayload {
  products: LazadaProduct[];
  total: number;
}

interface RedirectPayload {
  redirectUrl: string;
}

interface LazadaDealsClientProps {
  initialToken: string;
  initialCampaigns: Campaign[];
  initialProducts: LazadaProduct[];
  initialTotal: number;
}

// ─── Product Card ──────────────────────────────────────────

function ProductCard({
  product,
  onOpen,
}: {
  product: LazadaProduct;
  onOpen: (product: LazadaProduct) => void;
}) {
  const commissionNum = parseInt(product.commission) || 0;
  const hasHighCommission = commissionNum >= 10;
  const originalPrice = (product.rawData?.formatOriginalPrice as string) || '';
  const salePrice = product.price || '';

  return (
    <button
      type="button"
      onClick={() => onOpen(product)}
      className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
    >
      {/* Image */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-gray-200" />
          </div>
        )}

        {/* Discount badge */}
        {product.discountPercent && (
          <span className="absolute top-2 left-2 bg-[#f57224] text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
            -{product.discountPercent}
          </span>
        )}

        {/* High commission badge */}
        {hasHighCommission && (
          <span className="absolute top-2 right-2 bg-gradient-to-r from-[#f57224] to-[#ff9a3c] text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
            <Percent className="w-2.5 h-2.5" />
            {product.commission} HH
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col flex-1 gap-2">
        <p className="text-[13px] font-medium text-gray-800 line-clamp-2 leading-snug flex-1">
          {product.title}
        </p>

        {/* Price row */}
        <div className="flex items-end gap-2">
          <span className="text-base font-bold text-[#f57224]">{salePrice ? `${salePrice}₫` : '—'}</span>
          {originalPrice && originalPrice !== salePrice && (
            <span className="text-xs text-gray-400 line-through">{originalPrice}₫</span>
          )}
        </div>

        {/* Meta row */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-gray-400 flex items-center gap-1">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            Đã bán {product.soldCount || '0'}
          </span>
          {!hasHighCommission && commissionNum > 0 && (
            <span className="text-[11px] bg-orange-50 text-[#f57224] px-1.5 py-0.5 rounded-full font-medium">
              {product.commission} HH
            </span>
          )}
        </div>

        {/* CTA */}
        <div className="mt-1 w-full py-2 bg-gradient-to-r from-[#f57224] to-[#ff9a3c] text-white text-[12px] font-semibold rounded-xl flex items-center justify-center gap-1.5 group-hover:from-[#e5611a] group-hover:to-[#f08a2c] transition-all">
          <ShoppingBag className="w-3.5 h-3.5" />
          Mua ngay
        </div>
      </div>
    </button>
  );
}

// ─── Page ──────────────────────────────────────────────────

export default function LazadaDealsPage({
  initialToken,
  initialCampaigns,
  initialProducts,
  initialTotal,
}: LazadaDealsClientProps) {
  const [ecosystemToken, setEcosystemToken] = useState(initialToken);
  const [products, setProducts] = useState<LazadaProduct[]>(initialProducts);
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(initialProducts.length === 0);
  const [campaignFilter, setCampaignFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceFilter, setPriceFilter] = useState('');

  const totalPages = Math.ceil(total / LIMIT);

  const loadCampaigns = useCallback(async () => {
    try {
      const json = await fetchEcosystemJson<LazadaPayload<Campaign[]>>(
        '/api/internal/laz/campaigns',
        ecosystemToken,
        setEcosystemToken,
      );
      setCampaigns(json.data || []);
    } catch {
      // ignore
    }
  }, [ecosystemToken]);

  const loadProducts = useCallback(async (p: number, search: string, campaign: string, price?: string) => {
    setLoading(true);
    const priceRanges: Record<string, { min?: string; max?: string }> = {
      '': {},
      'under10k': { max: '10000' },
      'under50k': { max: '50000' },
      'under100k': { max: '100000' },
      'under500k': { max: '500000' },
      '500k+': { min: '500000' },
    };
    const range = priceRanges[price || ''] || {};
    try {
      const params = new URLSearchParams({
        page: String(p),
        limit: String(LIMIT),
        ...(search ? { search } : {}),
        ...(campaign ? { campaign } : {}),
        ...(range.min ? { minPrice: range.min } : {}),
        ...(range.max ? { maxPrice: range.max } : {}),
      });
      const json = await fetchEcosystemJson<LazadaPayload<ProductsPayload>>(
        `/api/internal/laz/products?${params.toString()}`,
        ecosystemToken,
        setEcosystemToken,
      );
      const data = json.data;
      setProducts(data?.products || []);
      setTotal(data?.total || 0);
    } catch {
      setProducts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [ecosystemToken]);

  useEffect(() => {
    if (initialCampaigns.length === 0) {
      loadCampaigns();
    }
    if (initialProducts.length === 0) {
      loadProducts(1, '', '', '');
    }
  }, [initialCampaigns.length, initialProducts.length, loadCampaigns, loadProducts]);

  const handleOpenProduct = useCallback(async (product: LazadaProduct) => {
    if (!product.itemId) return;

    const newTab = window.open('about:blank', '_blank');

    try {
      const json = await fetchEcosystemJson<LazadaPayload<RedirectPayload>>(
        `/api/internal/laz/go/${product.itemId}`,
        ecosystemToken,
        setEcosystemToken,
      );
      const redirectUrl = json.data?.redirectUrl || product.link || product.affiliateLink;
      if (redirectUrl) {
        if (newTab) {
          newTab.location.href = redirectUrl;
        } else {
          window.location.href = redirectUrl;
        }
      } else if (newTab) {
        newTab.close();
      }
    } catch {
      const fallbackUrl = product.link || product.affiliateLink;
      if (fallbackUrl) {
        if (newTab) {
          newTab.location.href = fallbackUrl;
        } else {
          window.location.href = fallbackUrl;
        }
      } else if (newTab) {
        newTab.close();
      }
    }
  }, [ecosystemToken]);

  const handleSearch = () => {
    setSearchQuery(searchInput);
    setPage(1);
    loadProducts(1, searchInput, campaignFilter, priceFilter);
  };

  const handleCampaignFilter = (campaign: string) => {
    setCampaignFilter(campaign);
    setPage(1);
    loadProducts(1, searchQuery, campaign, priceFilter);
  };

  const handlePriceFilter = (price: string) => {
    setPriceFilter(price);
    setPage(1);
    loadProducts(1, searchQuery, campaignFilter, price);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadProducts(newPage, searchQuery, campaignFilter, priceFilter);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero — Lazada orange/navy ── */}
      <div className="bg-gradient-to-br from-[#f57224] via-[#f04e6a] to-[#f02d76] pt-12 pb-16 px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#f02d76]/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-[#f57224]/30 rounded-full blur-2xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        <div className="max-w-4xl mx-auto relative">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/90 text-xs font-medium px-3 py-1.5 rounded-full mb-4 border border-white/20">
            <TrendingUp className="w-3.5 h-3.5 text-[#ff9a3c]" />
            VunVen x Lazada via AccessTrade
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2 leading-tight">
            Deal Lazada Hot
          </h1>
          <p className="text-white/70 text-sm sm:text-base max-w-lg">
            Sản phẩm hạt gạo thưởng cao từ Lazada — mua qua link nhận hạt gạo thưởng về ví ngay.
          </p>

          {/* Search bar */}
          <div className="mt-6 flex gap-2 max-w-lg">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Tìm sản phẩm Lazada..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-gray-800 text-sm placeholder-gray-400 outline-none shadow-sm focus:ring-2 focus:ring-[#f57224]"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-5 py-3 bg-[#f57224] hover:bg-[#e5611a] text-white font-semibold rounded-xl text-sm transition-colors shadow-sm"
            >
              Tìm
            </button>
          </div>
        </div>
      </div>

      {/* ── Price filter (sticky) ── */}
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center gap-1.5 overflow-x-auto py-3 scrollbar-hide">
            {[
              { key: '', label: 'Tất cả' },
              { key: 'under10k', label: 'Dưới 10k' },
              { key: 'under50k', label: 'Dưới 50k' },
              { key: 'under100k', label: 'Dưới 100k' },
              { key: 'under500k', label: 'Dưới 500k' },
              { key: '500k+', label: '500k+' },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => handlePriceFilter(f.key)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  priceFilter === f.key
                    ? 'bg-[#f02d76] text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Count */}
        <p className="text-sm text-gray-500 mb-4">
          <span className="font-bold text-gray-800">{total.toLocaleString('vi-VN')}</span> sản phẩm
        </p>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
                <div className="aspect-square bg-gray-200" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-full" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                  <div className="h-4 bg-gray-200 rounded w-1/2 mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Tag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Chưa có sản phẩm</p>
            <p className="text-gray-400 text-sm mt-1">Vui lòng thử lại sau hoặc chọn campaign khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {products.map(p => (
              <ProductCard
                key={`${p.itemId}-${p.campaignId}`}
                product={p}
                onOpen={handleOpenProduct}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: Math.min(totalPages, 7) }).map((_, i) => {
              let pageNum: number;
              if (totalPages <= 7) {
                pageNum = i + 1;
              } else if (page <= 4) {
                pageNum = i + 1;
              } else if (page >= totalPages - 3) {
                pageNum = totalPages - 6 + i;
              } else {
                pageNum = page - 3 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
                    pageNum === page
                      ? 'bg-[#f02d76] text-white shadow-sm'
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
