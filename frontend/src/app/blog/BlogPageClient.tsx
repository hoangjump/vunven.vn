'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  BookOpen, Calendar, Clock, Eye, Search, ChevronRight, ChevronLeft,
  Loader2, TrendingUp, Sparkles, ArrowRight, Flame, Zap, Tag,
  ShoppingBag, Percent, Gift, Star, BookMarked, Newspaper,
} from 'lucide-react';
import { cmsService } from '@/lib/api';
import Link from 'next/link';
import Image from 'next/image';

interface BlogPost {
  postId: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  featuredImage: string;
  publishedAt: string;
  viewCount: number;
  isFeatured?: boolean;
  category?: { categoryId: number; name: string; slug: string };
  author?: { fullName: string; avatar?: string };
}

interface BlogCategory {
  categoryId: number;
  name: string;
  slug: string;
  description?: string;
  postCount?: number;
}

// ── Static banners ───────────────────────────────────────────────────────
const SHOPEE_LINK = 'https://s.shopee.vn/7VBVG8OB7p';
const BANNERS = [
  { id: 1, image: 'https://images.bloggiamgia.vn/full/08-02-2023/Shopee-sale-27-1675824473404.png', href: SHOPEE_LINK },
  { id: 2, image: 'https://cdn.giaiphap.shopee.vn/ops-shopee-files-live/live/shopee-blog/2026/02/af438ae3-san-sale-shopee.jpg', href: SHOPEE_LINK },
  { id: 3, image: 'https://images.bloggiamgia.vn/full/09-01-2026/Shopee-15-1767937864955.webp', href: SHOPEE_LINK },
  { id: 4, image: 'https://mainnmedia.com/wp-content/uploads/2025/01/Kich-thuoc-anh-Shopee.jpg', href: SHOPEE_LINK },
  { id: 5, image: 'https://minhtuanmobile.com/uploads/blog/meo-san-sale-shopee-15-1-bach-phat-bach-trung-voucher-50k-thumb-260113014437.webp', href: SHOPEE_LINK },
  { id: 6, image: 'https://down-vn.img.susercontent.com/file/vn-50009109-ee9e375d8bf258c25b42b639bbb72466', href: SHOPEE_LINK },
  { id: 7, image: 'https://down-vn.img.susercontent.com/file/f89036b53b34b42421851a7de731caeb', href: SHOPEE_LINK },
  { id: 8, image: 'https://cdn-media.sforum.vn/storage/app/media/thanhhuyen/c%C3%A1ch%20s%C4%83n%20sale%20shopee/cach-san-sale-shopee-17.jpg', href: SHOPEE_LINK },
];

const CAT_ICONS: Record<string, React.ReactNode> = {
  'meo-tiet-kiem': <Percent className="w-4 h-4" />,
  'huong-dan': <BookMarked className="w-4 h-4" />,
  'deal-hot': <Flame className="w-4 h-4" />,
  'shopee': <ShoppingBag className="w-4 h-4" />,
  'tin-tuc': <Newspaper className="w-4 h-4" />,
  'khuyen-mai': <Gift className="w-4 h-4" />,
  'default': <Tag className="w-4 h-4" />,
};

function getCatIcon(slug?: string) {
  if (!slug) return CAT_ICONS['default'];
  return CAT_ICONS[slug] || CAT_ICONS['default'];
}

function formatDate(dateString: string) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateShort(dateString: string) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function readTime(content?: string) {
  if (!content) return '3 phút';
  return `${Math.max(1, Math.ceil(content.split(/\s+/).length / 200))} phút`;
}

// ── Sub-components ───────────────────────────────────────────────────────

function PostCardLarge({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <div className="relative rounded-2xl overflow-hidden aspect-[16/9] bg-gray-100">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="(max-width:768px) 100vw, 60vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-orange-300 to-red-400" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        {post.isFeatured && (
          <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Nổi bật
          </span>
        )}
        {post.category && (
          <span className="absolute top-3 right-3 bg-white/90 text-orange-600 text-xs font-semibold px-2 py-1 rounded-full">
            {post.category.name}
          </span>
        )}
        <div className="absolute bottom-0 p-4 text-white">
          <h2 className="font-bold text-xl leading-tight line-clamp-2 group-hover:text-orange-300 transition-colors mb-2">
            {post.title}
          </h2>
          <p className="text-sm text-gray-300 line-clamp-2 mb-3">{post.excerpt}</p>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(post.publishedAt)}</span>
            <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{(post.viewCount || 0).toLocaleString()}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{readTime(post.content)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function PostCardMedium({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
      <div className="relative w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-gray-100">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="96px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-orange-200 to-red-300" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        {post.category && (
          <span className="text-xs text-orange-500 font-semibold">{post.category.name}</span>
        )}
        <h3 className="font-semibold text-gray-800 text-sm line-clamp-2 group-hover:text-orange-500 transition-colors leading-snug mt-0.5">
          {post.title}
        </h3>
        <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-400">
          <span>{formatDateShort(post.publishedAt)}</span>
          <span>·</span>
          <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{post.viewCount || 0}</span>
        </div>
      </div>
    </Link>
  );
}

function PostCardGrid({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group block bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      <div className="relative aspect-[16/10] bg-gray-100">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-orange-200 to-red-300 flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-white/50" />
          </div>
        )}
        {post.category && (
          <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-orange-600 text-xs font-semibold px-2 py-0.5 rounded-full">
            {post.category.name}
          </span>
        )}
        {post.isFeatured && (
          <span className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">HOT</span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-bold text-gray-900 line-clamp-2 group-hover:text-orange-500 transition-colors text-sm leading-snug min-h-[40px]">
          {post.title}
        </h3>
        <p className="text-xs text-gray-500 line-clamp-2 mt-1.5 mb-3 min-h-[32px]">{post.excerpt}</p>
        <div className="flex items-center justify-between text-xs text-gray-400 border-t border-gray-50 pt-3">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(post.publishedAt)}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{readTime(post.content)}</span>
        </div>
      </div>
    </Link>
  );
}

function TrendingItem({ post, rank }: { post: BlogPost; rank: number }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <span className={`text-2xl font-black shrink-0 w-7 ${rank <= 3 ? 'text-orange-500' : 'text-gray-200'}`}>
        {rank}
      </span>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-gray-800 line-clamp-2 group-hover:text-orange-500 transition-colors leading-snug">
          {post.title}
        </h4>
        <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
          <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{(post.viewCount || 0).toLocaleString()}</span>
          {post.category && <><span>·</span><span>{post.category.name}</span></>}
        </div>
      </div>
    </Link>
  );
}

// ── Banner Slider ────────────────────────────────────────────────────────
function BannerSlider() {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const next = useCallback(() => setCurrent(c => (c + 1) % BANNERS.length), []);
  const prev = () => setCurrent(c => (c - 1 + BANNERS.length) % BANNERS.length);

  useEffect(() => {
    timerRef.current = setInterval(next, 4000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [next]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gray-100 select-none">
      {/* Images */}
      <div className="relative w-full" style={{ paddingBottom: '37.5%' }}>
        {BANNERS.map((b, i) => (
          <a
            key={b.id}
            href={b.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`absolute inset-0 transition-opacity duration-700 ${
              i === current ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={b.image}
              alt={`Banner ${b.id}`}
              className="w-full h-full object-contain"
              draggable={false}
            />
          </a>
        ))}
      </div>

      {/* Prev / Next */}
      <button
        onClick={prev}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-black/30 hover:bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center transition-colors"
      >
        <ChevronLeft className="w-4 h-4 text-white" />
      </button>
      <button
        onClick={next}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-black/30 hover:bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center transition-colors"
      >
        <ChevronRight className="w-4 h-4 text-white" />
      </button>

      {/* Dot indicators */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
        {BANNERS.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`h-1.5 rounded-full transition-all ${
              i === current ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
      </div>

      {/* Thumbnail strip */}
      <div className="absolute bottom-0 right-0 z-20 hidden md:flex gap-1 p-2">
        {BANNERS.map((b, i) => (
          <button
            key={b.id}
            onClick={() => setCurrent(i)}
            className={`w-12 h-8 rounded overflow-hidden border-2 transition-all ${
              i === current ? 'border-white scale-110' : 'border-transparent opacity-60 hover:opacity-90'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.image} alt="" className="w-full h-full object-cover" draggable={false} />
          </button>
        ))}
      </div>
    </div>
  );
}

const QUICK_LINKS = [
  { label: 'Deals 1K', href: '/deals/1k', icon: <Zap className="w-4 h-4" />, color: 'text-pink-600 bg-pink-50' },
  { label: 'Mã giảm giá', href: '/platform-coupons', icon: <Percent className="w-4 h-4" />, color: 'text-orange-600 bg-orange-50' },
  { label: 'Flash deals', href: '/flash-deals', icon: <Flame className="w-4 h-4" />, color: 'text-red-600 bg-red-50' },
  { label: 'Hạt gạo thưởng', href: '/generate-link', icon: <ShoppingBag className="w-4 h-4" />, color: 'text-blue-600 bg-blue-50' },
  { label: 'Giới thiệu', href: '/referral', icon: <Gift className="w-4 h-4" />, color: 'text-green-600 bg-green-50' },
  { label: 'Xếp hạng', href: '/rank', icon: <Star className="w-4 h-4" />, color: 'text-yellow-600 bg-yellow-50' },
];

// ── Main Page ────────────────────────────────────────────────────────────
export default function BlogPageClient() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [featuredPosts, setFeaturedPosts] = useState<BlogPost[]>([]);
  const [trendingPosts, setTrendingPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalPosts, setTotalPosts] = useState(0);

  const fetchPosts = useCallback(async (pageNum: number, reset = false) => {
    try {
      if (reset) setLoading(true);
      else setLoadingMore(true);
      const res = await cmsService.getBlogPosts({
        limit: 12,
        page: pageNum,
        categoryId: selectedCategory ?? undefined,
        search: search || undefined,
      });
      const newPosts: BlogPost[] = res?.data || [];
      const total: number = res?.total || 0;
      if (reset) {
        setPosts(newPosts);
        if (res?.featuredPosts?.length) setFeaturedPosts(res.featuredPosts);
        if (res?.categories?.length) setCategories(res.categories);
        const sorted = [...newPosts].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
        setTrendingPosts(sorted.slice(0, 8));
      } else {
        setPosts(prev => [...prev, ...newPosts]);
      }
      setTotalPosts(total);
      setHasMore(newPosts.length === 12);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    setPage(1);
    fetchPosts(1, true);
  }, [selectedCategory, search, fetchPosts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchPosts(next, false);
  };

  const heroPost = !selectedCategory && !search ? featuredPosts[0] : posts[0];
  const sideHeroPosts = !selectedCategory && !search ? featuredPosts.slice(1, 3) : posts.slice(1, 3);
  const gridPosts = !selectedCategory && !search ? posts : posts.slice(3);

  return (
    <div className="min-h-screen bg-[#f5f5f5]">

      <div className="max-w-screen-xl mx-auto px-4 py-6 space-y-8">

        {/* ── Banner Slider ─────────────────────────────────────── */}
        {!selectedCategory && !search && <BannerSlider />}

        {/* ── Category pills ─────────────────────────────────── */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap border ${
                selectedCategory === null
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-500'
              }`}
            >
              Tất cả
            </button>
            {categories.map(cat => (
              <button
                key={cat.categoryId}
                onClick={() => setSelectedCategory(cat.categoryId)}
                className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap border ${
                  selectedCategory === cat.categoryId
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-500'
                }`}
              >
                {getCatIcon(cat.slug)}
                {cat.name}
                {cat.postCount ? <span className="opacity-60">({cat.postCount})</span> : null}
              </button>
            ))}
          </div>
        )}

        {/* ── Main: content + sidebar ───────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">

          {/* Content */}
          <div className="space-y-8">
            {loading ? (
              <div className="flex justify-center py-24">
                <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* Hero grid */}
                {!search && heroPost && (
                  <section>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <PostCardLarge post={heroPost} />
                      </div>
                      <div className="flex flex-col gap-4">
                        {sideHeroPosts.map(p => (
                          <Link key={p.postId} href={`/blog/${p.slug}`} className="group flex gap-3 bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-md transition-all">
                            <div className="relative w-24 shrink-0 bg-gray-100">
                              {p.featuredImage ? (
                                <Image src={p.featuredImage} alt={p.title} fill sizes="96px" className="object-cover" />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-orange-200 to-red-300" />
                              )}
                            </div>
                            <div className="py-3 pr-3 flex-1 min-w-0">
                              {p.category && <span className="text-xs text-orange-500 font-semibold">{p.category.name}</span>}
                              <h3 className="text-sm font-bold text-gray-800 line-clamp-3 group-hover:text-orange-500 transition-colors leading-snug mt-0.5">{p.title}</h3>
                              <p className="text-xs text-gray-400 mt-2">{formatDate(p.publishedAt)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* Section label */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-500" />
                    <h2 className="text-lg font-extrabold text-gray-900">
                      {selectedCategory
                        ? categories.find(c => c.categoryId === selectedCategory)?.name
                        : search ? `Kết quả: "${search}"`
                        : 'Bài viết mới nhất'}
                    </h2>
                    {totalPosts > 0 && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{totalPosts} bài</span>
                    )}
                  </div>
                  {search && (
                    <button onClick={() => { setSearch(''); setSearchInput(''); }} className="text-xs text-orange-500 hover:underline">Xoá tìm kiếm</button>
                  )}
                </div>

                {/* Grid */}
                {gridPosts.length === 0 ? (
                  <div className="text-center py-16 bg-white rounded-2xl">
                    <BookOpen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">Chưa có bài viết nào</p>
                    <p className="text-gray-400 text-sm mt-1">Thử chọn danh mục khác</p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {gridPosts.map((post, i) => (
                      <PostCardGrid key={post.postId} post={post} />
                    ))}
                  </div>
                )}

                {/* Load more */}
                {hasMore && (
                  <div className="text-center pt-2">
                    <button
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 bg-white border-2 border-orange-200 text-orange-500 font-bold px-8 py-3 rounded-full hover:bg-orange-50 hover:border-orange-400 transition-colors disabled:opacity-50"
                    >
                      {loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                      {loadingMore ? 'Đang tải...' : 'Xem thêm bài viết'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            {/* Trending */}
            {trendingPosts.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <h3 className="font-extrabold text-gray-900 text-sm">Xem nhiều nhất</h3>
                </div>
                {trendingPosts.map((post, i) => (
                  <TrendingItem key={post.postId} post={post} rank={i + 1} />
                ))}
              </div>
            )}

            {/* Categories */}
            {categories.length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                  <Tag className="w-4 h-4 text-orange-500" />
                  <h3 className="font-extrabold text-gray-900 text-sm">Danh mục</h3>
                </div>
                <div className="space-y-1">
                  {categories.map(cat => (
                    <button
                      key={cat.categoryId}
                      onClick={() => setSelectedCategory(selectedCategory === cat.categoryId ? null : cat.categoryId)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                        selectedCategory === cat.categoryId ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">{getCatIcon(cat.slug)}{cat.name}</span>
                      <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">{cat.postCount || 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-5 text-white text-center">
              <div className="text-3xl mb-2">💰</div>
              <h3 className="font-extrabold text-base mb-1">Hạt gạo thưởng ngay hôm nay</h3>
              <p className="text-white/80 text-xs mb-4">Mua sắm qua Vun Vén — nhận hạt gạo — đổi thưởng về ngân hàng</p>
              <Link
                href="/generate-link"
                className="inline-flex items-center gap-1.5 bg-white text-orange-500 font-bold text-sm px-5 py-2 rounded-full hover:bg-white/90 transition-colors"
              >
                Thử ngay <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Latest */}
            {posts.slice(0, 5).length > 0 && (
              <div className="bg-white rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                  <BookOpen className="w-4 h-4 text-orange-500" />
                  <h3 className="font-extrabold text-gray-900 text-sm">Bài mới nhất</h3>
                </div>
                {posts.slice(0, 5).map(post => (
                  <PostCardMedium key={post.postId} post={post} />
                ))}
              </div>
            )}
          </aside>
        </div>

        {/* ── Newsletter ────────────────────────────────────────── */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl overflow-hidden">
          <div className="px-8 py-8 md:py-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-white">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-orange-400" />
                <span className="text-orange-400 font-bold text-sm uppercase tracking-wide">Newsletter</span>
              </div>
              <h3 className="text-2xl font-extrabold mb-1">Đừng bỏ lỡ deal hot! 🔥</h3>
              <p className="text-gray-400 text-sm">Mã giảm giá, flash sale và mẹo tiết kiệm mỗi ngày</p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <input
                type="email"
                placeholder="Email của bạn..."
                className="flex-1 md:w-64 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
              />
              <button className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-5 py-2.5 rounded-xl transition-colors text-sm whitespace-nowrap">
                Đăng ký
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

