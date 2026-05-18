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
import { FadeInView } from '@/components/ui/fade-in-view';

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
      <div className="relative rounded-md overflow-hidden aspect-[16/9] bg-surface-soft">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="(max-width:768px) 100vw, 60vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-surface-strong" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        {post.isFeatured && (
          <span className="absolute top-3 left-3 bg-vv-orange text-on-primary text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Nổi bật
          </span>
        )}
        {post.category && (
          <span className="absolute top-3 right-3 bg-canvas/90 text-ink text-xs font-semibold px-2 py-1 rounded-full">
            {post.category.name}
          </span>
        )}
        <div className="absolute bottom-0 p-4 text-white">
          <h2 className="font-bold text-xl leading-tight line-clamp-2 group-hover:text-white/80 transition-colors mb-2">
            {post.title}
          </h2>
          <p className="text-sm text-white/70 line-clamp-2 mb-3">{post.excerpt}</p>
          <div className="flex items-center gap-3 text-xs text-white/60">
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
    <Link href={`/blog/${post.slug}`} className="group flex gap-3 p-3 rounded-sm hover:bg-surface-soft transition-colors">
      <div className="relative w-24 h-20 rounded-sm overflow-hidden shrink-0 bg-surface-soft">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="96px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-surface-strong" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        {post.category && (
          <span className="text-xs text-vv-orange font-semibold">{post.category.name}</span>
        )}
        <h3 className="font-semibold text-ink text-body-sm line-clamp-2 group-hover:text-vv-orange transition-colors leading-snug mt-0.5">
          {post.title}
        </h3>
        <div className="flex items-center gap-2 mt-1.5 text-xs text-vv-textMuted">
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
    <Link href={`/blog/${post.slug}`} className="group block bg-canvas rounded-md overflow-hidden border border-hairline hover:shadow-card hover:-translate-y-0.5 transition-all duration-200">
      <div className="relative aspect-[16/10] bg-surface-soft">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.title} fill sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-surface-strong flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-vv-textMuted" />
          </div>
        )}
        {post.category && (
          <span className="absolute top-2 left-2 bg-canvas/90 text-ink text-xs font-semibold px-2 py-0.5 rounded-full">
            {post.category.name}
          </span>
        )}
        {post.isFeatured && (
          <span className="absolute top-2 right-2 bg-vv-orange text-on-primary text-xs px-2 py-0.5 rounded-full font-bold">HOT</span>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-title-md text-ink line-clamp-2 group-hover:text-vv-orange transition-colors leading-snug min-h-[40px]">
          {post.title}
        </h3>
        <p className="text-body-sm text-vv-textMuted line-clamp-2 mt-1.5 mb-3 min-h-[32px]">{post.excerpt}</p>
        <div className="flex items-center justify-between text-body-sm text-vv-textMuted border-t border-hairline-soft pt-3">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(post.publishedAt)}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{readTime(post.content)}</span>
        </div>
      </div>
    </Link>
  );
}

function TrendingItem({ post, rank }: { post: BlogPost; rank: number }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex items-start gap-3 py-3 border-b border-hairline-soft last:border-0">
      <span className={`text-2xl font-black shrink-0 w-7 ${rank <= 3 ? 'text-vv-orange' : 'text-surface-strong'}`}>
        {rank}
      </span>
      <div className="flex-1 min-w-0">
        <h4 className="text-body-sm font-semibold text-ink line-clamp-2 group-hover:text-vv-orange transition-colors leading-snug">
          {post.title}
        </h4>
        <div className="flex items-center gap-2 mt-1 text-xs text-vv-textMuted">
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
    <div className="relative rounded-md overflow-hidden bg-surface-soft select-none">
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
    <div className="min-h-screen bg-canvas">

      <div className="max-w-[1080px] mx-auto px-4 py-6 space-y-8">

        {/* ── Banner Slider ─────────────────────────────────────── */}
        {!selectedCategory && !search && (
          <FadeInView direction="up" distance={16}>
            <BannerSlider />
          </FadeInView>
        )}

        {/* ── Category pills ─────────────────────────────────── */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-body-sm font-semibold transition-colors whitespace-nowrap border ${
                selectedCategory === null
                  ? 'bg-vv-orange text-on-primary border-vv-orange'
                  : 'bg-canvas text-vv-textMuted border-hairline hover:border-hairline-soft hover:text-ink'
              }`}
            >
              Tất cả
            </button>
            {categories.map(cat => (
              <button
                key={cat.categoryId}
                onClick={() => setSelectedCategory(cat.categoryId)}
                className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-body-sm font-semibold transition-colors whitespace-nowrap border ${
                  selectedCategory === cat.categoryId
                    ? 'bg-vv-orange text-on-primary border-vv-orange'
                    : 'bg-canvas text-vv-textMuted border-hairline hover:border-hairline-soft hover:text-ink'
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
                <Loader2 className="w-10 h-10 text-vv-orange animate-spin" />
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
                          <Link key={p.postId} href={`/blog/${p.slug}`} className="group flex gap-3 bg-canvas rounded-md overflow-hidden border border-hairline hover:shadow-card transition-all">
                            <div className="relative w-24 shrink-0 bg-surface-soft">
                              {p.featuredImage ? (
                                <Image src={p.featuredImage} alt={p.title} fill sizes="96px" className="object-cover" />
                              ) : (
                                <div className="w-full h-full bg-surface-strong" />
                              )}
                            </div>
                            <div className="py-3 pr-3 flex-1 min-w-0">
                              {p.category && <span className="text-xs text-vv-orange font-semibold">{p.category.name}</span>}
                              <h3 className="text-body-sm font-bold text-ink line-clamp-3 group-hover:text-vv-orange transition-colors leading-snug mt-0.5">{p.title}</h3>
                              <p className="text-xs text-vv-textMuted mt-2">{formatDate(p.publishedAt)}</p>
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
                    <TrendingUp className="w-5 h-5 text-vv-orange" />
                    <h2 className="text-display-md text-ink">
                      {selectedCategory
                        ? categories.find(c => c.categoryId === selectedCategory)?.name
                        : search ? `Kết quả: "${search}"`
                        : 'Bài viết mới nhất'}
                    </h2>
                    {totalPosts > 0 && (
                      <span className="text-xs text-vv-textMuted bg-surface-soft px-2 py-0.5 rounded-full">{totalPosts} bài</span>
                    )}
                  </div>
                  {search && (
                    <button onClick={() => { setSearch(''); setSearchInput(''); }} className="text-xs text-vv-orange hover:underline">Xoá tìm kiếm</button>
                  )}
                </div>

                {/* Grid */}
                {gridPosts.length === 0 ? (
                  <div className="text-center py-16 bg-canvas rounded-md border border-hairline">
                    <BookOpen className="w-14 h-14 text-vv-textMuted mx-auto mb-4" />
                    <p className="text-ink font-medium">Chưa có bài viết nào</p>
                    <p className="text-vv-textMuted text-body-sm mt-1">Thử chọn danh mục khác</p>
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
                      className="inline-flex items-center gap-2 bg-canvas border border-hairline text-ink font-semibold px-8 py-3 rounded-full hover:bg-surface-soft transition-colors disabled:opacity-50"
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
              <div className="bg-canvas rounded-md p-4 border border-hairline shadow-card">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-hairline-soft">
                  <Flame className="w-4 h-4 text-vv-orange" />
                  <h3 className="text-title-md text-ink">Xem nhiều nhất</h3>
                </div>
                {trendingPosts.map((post, i) => (
                  <TrendingItem key={post.postId} post={post} rank={i + 1} />
                ))}
              </div>
            )}

            {/* Categories */}
            {categories.length > 0 && (
              <div className="bg-canvas rounded-md p-4 border border-hairline shadow-card">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-hairline-soft">
                  <Tag className="w-4 h-4 text-vv-orange" />
                  <h3 className="text-title-md text-ink">Danh mục</h3>
                </div>
                <div className="space-y-1">
                  {categories.map(cat => (
                    <button
                      key={cat.categoryId}
                      onClick={() => setSelectedCategory(selectedCategory === cat.categoryId ? null : cat.categoryId)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-sm text-body-sm transition-colors ${
                        selectedCategory === cat.categoryId ? 'bg-surface-soft text-ink font-semibold' : 'text-vv-textMuted hover:bg-surface-soft'
                      }`}
                    >
                      <span className="flex items-center gap-2">{getCatIcon(cat.slug)}{cat.name}</span>
                      <span className="text-xs text-vv-textMuted bg-surface-soft px-1.5 py-0.5 rounded-full">{cat.postCount || 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="bg-vv-orange rounded-md p-5 text-on-primary text-center">
              <div className="text-3xl mb-2">💰</div>
              <h3 className="text-title-md text-on-primary mb-1">Hạt gạo thưởng ngay hôm nay</h3>
              <p className="text-on-primary/80 text-body-sm mb-4">Mua sắm qua Vun Vén — nhận hạt gạo — đổi thưởng về ngân hàng</p>
              <Link
                href="/generate-link"
                className="inline-flex items-center gap-1.5 bg-canvas text-vv-orange font-bold text-body-sm px-5 py-2 rounded-full hover:bg-surface-soft transition-colors"
              >
                Thử ngay <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Latest */}
            {posts.slice(0, 5).length > 0 && (
              <div className="bg-canvas rounded-md p-4 border border-hairline shadow-card">
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-hairline-soft">
                  <BookOpen className="w-4 h-4 text-vv-orange" />
                  <h3 className="text-title-md text-ink">Bài mới nhất</h3>
                </div>
                {posts.slice(0, 5).map(post => (
                  <PostCardMedium key={post.postId} post={post} />
                ))}
              </div>
            )}
          </aside>
        </div>

        {/* ── Newsletter ────────────────────────────────────────── */}
        <FadeInView direction="up" distance={16}>
          <div className="bg-ink rounded-md overflow-hidden">
            <div className="px-8 py-8 md:py-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-on-primary">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-5 h-5 text-vv-orange" />
                  <span className="text-vv-orange font-bold text-body-sm uppercase tracking-wide">Newsletter</span>
                </div>
                <h3 className="text-display-md text-on-primary mb-1">Đừng bỏ lỡ deal hot! 🔥</h3>
                <p className="text-on-primary/60 text-body-sm">Mã giảm giá, flash sale và mẹo tiết kiệm mỗi ngày</p>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <input
                  type="email"
                  placeholder="Email của bạn..."
                  className="flex-1 md:w-64 px-4 py-2.5 rounded-sm bg-white/10 border border-white/20 text-on-primary placeholder:text-on-primary/40 focus:outline-none focus:ring-2 focus:ring-vv-orange text-body-sm"
                />
                <button className="bg-vv-orange hover:bg-vv-orangeHover text-on-primary font-bold px-5 py-2.5 rounded-sm transition-colors text-body-sm whitespace-nowrap">
                  Đăng ký
                </button>
              </div>
            </div>
          </div>
        </FadeInView>

      </div>
    </div>
  );
}

