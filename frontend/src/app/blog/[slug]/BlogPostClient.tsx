'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  Calendar,
  Clock,
  Eye,
  Facebook,
  Copy,
  Check,
  ArrowLeft,
  Tag,
  ChevronRight,
  BookOpen,
  Heart,
  Bookmark,
  User,
  Twitter,
  ArrowUp,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { cmsService } from '@/lib/api';
import { sanitizeHtml } from '@/lib/utils/sanitizer';
import Link from 'next/link';
import Image from 'next/image';

interface BlogPost {
  postId: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImageAlt?: string;
  publishedAt: string;
  viewCount: number;
  readingTime?: number;
  wordCount?: number;
  tags?: string[];
  focusKeyword?: string;
  secondaryKeywords?: string[];
  schemaMarkup?: Record<string, unknown>;
  allImages?: Array<{ src: string; alt: string; position: string }>;
  category?: {
    categoryId: number;
    name: string;
    slug: string;
    icon?: string;
  };
  author?: {
    fullName: string;
    avatar?: string;
  };
}

interface BlogPostClientProps {
  initialPost: BlogPost;
}

export default function BlogPostClient({ initialPost }: BlogPostClientProps) {
  const [post] = useState<BlogPost>(initialPost);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [copied, setCopied] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Process blog content: remove duplicate h1, wrap orphaned text, format backlinks
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    // Add blog-content class for CSS targeting
    container.classList.add('blog-content');

    // 1. Remove <h1> tags (hero section already shows title)
    container.querySelectorAll(':scope > h1').forEach(el => el.remove());

    // 2. Wrap orphaned text/inline nodes in <p> tags
    const BLOCK_TAGS = new Set([
      'P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
      'UL', 'OL', 'TABLE', 'BLOCKQUOTE', 'PRE', 'HR',
      'FIGURE', 'SECTION', 'ARTICLE', 'IMG',
    ]);

    const wrapOrphans = () => {
      const nodes = Array.from(container.childNodes);
      let orphans: Node[] = [];
      let didChange = false;

      const flush = (insertBefore: Node | null) => {
        if (orphans.length === 0) return;
        const hasContent = orphans.some(n => {
          if (n.nodeType === Node.TEXT_NODE) return !!n.textContent?.trim();
          if (n.nodeType === Node.ELEMENT_NODE) return true;
          return false;
        });
        if (hasContent) {
          const p = document.createElement('p');
          if (insertBefore) {
            container.insertBefore(p, insertBefore);
          } else {
            container.appendChild(p);
          }
          orphans.forEach(n => p.appendChild(n));
          didChange = true;
        }
        orphans = [];
      };

      for (const node of nodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          if (BLOCK_TAGS.has(el.tagName)) {
            flush(node);
          } else {
            orphans.push(node);
          }
        } else if (node.nodeType === Node.TEXT_NODE) {
          if (node.textContent?.trim() || orphans.length > 0) {
            orphans.push(node);
          }
        }
      }
      flush(null);
      return didChange;
    };

    let iterations = 5;
    while (wrapOrphans() && iterations > 0) iterations--;

    // 3. Format "Bước X:" paragraphs as step cards
    container.querySelectorAll('p').forEach(p => {
      const firstStrong = p.querySelector('strong:first-child');
      if (firstStrong && /^Bước\s*\d+/i.test(firstStrong.textContent || '')) {
        p.classList.add('blog-step');
      }
    });

    // 4. Format all links in blog content
    container.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('http')) return;

      const isVunVen = href.includes('vunven.vn');
      const parent = a.parentElement;
      const parentTag = parent?.tagName || '';

      // Ensure external links open in new tab
      if (!isVunVen) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }

      // Check if link is the ONLY meaningful content in its parent <p>
      // → render as standalone backlink card
      if (isVunVen && parentTag === 'P') {
        const parentText = parent?.textContent?.trim() || '';
        const linkText = a.textContent?.trim() || '';
        if (parentText === linkText) {
          a.classList.add('blog-backlink');
          a.setAttribute('target', '_blank');
          return;
        }
      }

      // All other links → inline styled link
      a.classList.add('blog-inline-link');
    });

    // 5. Add lazy loading to all images
    container.querySelectorAll('img').forEach(img => {
      img.setAttribute('loading', 'lazy');
    });
  }, [post.content]);

  // Reading progress
  const { scrollYProgress } = useScroll({
    target: articleRef,
    offset: ['start start', 'end end'],
  });
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  // AccessTrade floating ads
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://static.accesstrade.vn/js/v2/floating-ads-icon.min.js';
    script.async = true;
    script.onload = () => {
      if (typeof (window as any).FloatingAd !== 'undefined') {
        (window as any).FloatingAd.init({
          publisher_id: '5529470648938884251',
          utm_source: 'VunVen',
          utm_medium: 'FB0000',
          utm_campaign: '',
          utm_content: '',
          position: { top: '40%', right: '20px', bottom: null, left: null },
          width: '120px',
          height: '120px',
          showCloseButton: true,
          animation: 'zoom',
          autoCloseAfter: 0,
          is_auto: true,
        });
      }
    };
    document.body.appendChild(script);

    return () => {
      // Cleanup: remove script and floating ad elements
      script.remove();
      document.querySelectorAll('[id*="floating-ad"], [class*="floating-ad"], [id*="accesstrade"]').forEach(el => el.remove());
    };
  }, []);

  // Scroll to top button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch related posts
  useEffect(() => {
    const fetchRelated = async () => {
      try {
        const res = await cmsService.getBlogPosts({ limit: 4 });
        const posts = (res?.data || [])
          .filter((p: BlogPost) => p.postId !== post.postId)
          .slice(0, 3);
        setRelatedPosts(posts);
      } catch (error) {
        console.error('Error fetching related posts:', error);
      }
    };
    fetchRelated();
  }, [post.postId]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const getReadingTime = () => {
    if (post.readingTime && post.readingTime > 0) return `${post.readingTime} phút đọc`;
    const words = post.content?.split(/\s+/).length || 0;
    const minutes = Math.ceil(words / 200);
    return `${minutes} phút đọc`;
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
      '_blank'
    );
  };

  const shareToTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(post.title)}`,
      '_blank'
    );
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Reading Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 origin-left z-50"
        style={{ scaleX }}
      />

      <article ref={articleRef} className="min-h-screen">
        {/* Hero Section */}
        <div className="relative">
          {/* === MOBILE HERO === */}
          <div className="md:hidden">
            {/* Featured Image */}
            {post.featuredImage ? (
              <div className="relative w-full aspect-[16/9] overflow-hidden">
                <Image
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  fill
                  sizes="100vw"
                  className="object-cover"
                  priority
                />
                {post.category && (
                  <Badge className="absolute top-3 left-3 bg-orange-500 text-white border-0 text-xs shadow-lg">
                    {post.category.icon && <span className="mr-1">{post.category.icon}</span>}
                    {post.category.name}
                  </Badge>
                )}
              </div>
            ) : (
              <div className="w-full aspect-[16/9] bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 flex items-center justify-center">
                <BookOpen className="w-16 h-16 text-white/30" />
              </div>
            )}

            {/* Content below image */}
            <div className="px-4 pt-4 pb-2">
              {/* Breadcrumb */}
              <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
                <Link href="/" className="hover:text-orange-500 transition-colors">Trang chủ</Link>
                <ChevronRight className="w-3 h-3" />
                <Link href="/blog" className="hover:text-orange-500 transition-colors">Blog</Link>
                {post.category && (
                  <>
                    <ChevronRight className="w-3 h-3" />
                    <Link href={`/blog?category=${post.category.categoryId}`} className="hover:text-orange-500 transition-colors text-gray-500">
                      {post.category.name}
                    </Link>
                  </>
                )}
              </nav>

              {/* Title */}
              <h1 className="text-xl font-bold text-gray-900 leading-snug mb-3">
                {post.title}
              </h1>

              {/* Excerpt */}
              {post.excerpt && (
                <p className="text-sm text-gray-500 leading-relaxed mb-4 line-clamp-3">
                  {post.excerpt}
                </p>
              )}

              {/* Author + Meta row */}
              <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {post.author?.fullName || 'Vun Vén'}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {getReadingTime()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {post.viewCount?.toLocaleString() || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* === DESKTOP HERO (overlay style) === */}
          <div className="hidden md:block relative h-[60vh] lg:h-[70vh] overflow-hidden">
            {post.featuredImage ? (
              <>
                <Image
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  fill
                  sizes="100vw"
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
              </>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-orange-500 via-red-500 to-pink-600" />
            )}

            {/* Hero Content */}
            <div className="absolute inset-0 flex items-end">
              <div className="container mx-auto px-4 pb-16">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="max-w-4xl"
                >
                  <nav className="flex items-center gap-2 text-sm text-white/70 mb-4">
                    <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
                    <ChevronRight className="w-4 h-4" />
                    <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
                    {post.category && (
                      <>
                        <ChevronRight className="w-4 h-4" />
                        <Link href={`/blog?category=${post.category.categoryId}`} className="hover:text-white transition-colors">
                          {post.category.name}
                        </Link>
                      </>
                    )}
                  </nav>

                  {post.category && (
                    <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 mb-4 px-3 py-1">
                      {post.category.icon && <span className="mr-1">{post.category.icon}</span>}
                      {post.category.name}
                    </Badge>
                  )}

                  <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-4 leading-tight">
                    {post.title}
                  </h1>

                  {post.excerpt && (
                    <p className="text-xl text-white/80 mb-6 leading-relaxed max-w-3xl">
                      {post.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-sm text-white/70">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center ring-2 ring-white/30">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-white">{post.author?.fullName || 'Vun Vén'}</p>
                        <p className="text-xs text-white/60">Tác giả</p>
                      </div>
                    </div>
                    <Separator orientation="vertical" className="h-8 bg-white/30" />
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        {formatDate(post.publishedAt)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {getReadingTime()}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Eye className="w-4 h-4" />
                        {post.viewCount?.toLocaleString() || 0}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content with Sidebar */}
        <div className="bg-white">
          <div className="container mx-auto px-4 py-12">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-col lg:flex-row gap-8">
                {/* Main Article - Left Column */}
                <div className="flex-1 min-w-0 lg:max-w-[calc(100%-340px)]">
                  {/* Floating Share Bar - Desktop */}
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="hidden xl:flex flex-col gap-3 fixed left-8 top-1/2 -translate-y-1/2 z-40"
                  >
                    <div className="bg-white rounded-full shadow-lg p-2 flex flex-col gap-2">
                      <button
                        onClick={shareToFacebook}
                        className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center transition-all hover:scale-110"
                        title="Chia sẻ Facebook"
                      >
                        <Facebook className="w-5 h-5" />
                      </button>
                      <button
                        onClick={shareToTwitter}
                        className="w-10 h-10 rounded-full bg-sky-500 hover:bg-sky-600 text-white flex items-center justify-center transition-all hover:scale-110"
                        title="Chia sẻ Twitter"
                      >
                        <Twitter className="w-5 h-5" />
                      </button>
                      <button
                        onClick={copyLink}
                        className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-all hover:scale-110"
                        title="Copy link"
                      >
                        {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>
                    <div className="bg-white rounded-full shadow-lg p-2 flex flex-col gap-2 mt-2">
                      <button
                        onClick={() => setLiked(!liked)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 ${
                          liked ? 'bg-red-500 text-white' : 'bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-500'
                        }`}
                        title="Thích"
                      >
                        <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        onClick={() => setSaved(!saved)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 ${
                          saved ? 'bg-orange-500 text-white' : 'bg-gray-100 hover:bg-orange-50 text-gray-600 hover:text-orange-500'
                        }`}
                        title="Lưu bài"
                      >
                        <Bookmark className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </motion.div>

                  {/* Article Content */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    {/* Mobile Share Bar */}
                    <div className="lg:hidden flex items-center justify-center gap-3 mb-8 pb-8 border-b">
                      <span className="text-sm text-gray-500">Chia sẻ:</span>
                      <button
                        onClick={shareToFacebook}
                        className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center transition-all"
                      >
                        <Facebook className="w-5 h-5" />
                      </button>
                      <button
                        onClick={shareToTwitter}
                        className="w-10 h-10 rounded-full bg-sky-500 hover:bg-sky-600 text-white flex items-center justify-center transition-all"
                      >
                        <Twitter className="w-5 h-5" />
                      </button>
                      <button
                        onClick={copyLink}
                        className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-all"
                      >
                        {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                      </button>
                    </div>

                    {/* Content */}
                    <div
                      ref={contentRef}
                      className="prose prose-lg max-w-none
                        prose-headings:font-bold prose-headings:text-gray-900
                        prose-h1:hidden
                        prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-5
                        prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-4
                        prose-p:text-gray-700 prose-p:leading-[1.8] prose-p:mb-5
                        prose-a:text-orange-600 prose-a:font-semibold prose-a:underline prose-a:decoration-orange-300/60 prose-a:underline-offset-2 hover:prose-a:text-orange-700 hover:prose-a:decoration-orange-500
                        prose-strong:text-gray-900 prose-strong:font-semibold
                        prose-ul:my-5 prose-ul:list-disc prose-ul:pl-6 prose-li:text-gray-700 prose-li:leading-relaxed prose-li:mb-2
                        prose-ol:my-5 prose-ol:list-decimal prose-ol:pl-6
                        prose-img:rounded-2xl prose-img:shadow-md prose-img:my-8 prose-img:w-full
                        prose-blockquote:border-l-4 prose-blockquote:border-orange-500 prose-blockquote:bg-gradient-to-r prose-blockquote:from-orange-50 prose-blockquote:to-transparent prose-blockquote:py-3 prose-blockquote:px-5 prose-blockquote:rounded-r-lg prose-blockquote:not-italic prose-blockquote:text-gray-700
                        prose-code:bg-orange-100 prose-code:px-2 prose-code:py-1 prose-code:rounded-lg prose-code:text-orange-600 prose-code:font-medium prose-code:before:content-none prose-code:after:content-none
                        prose-pre:bg-gray-900 prose-pre:rounded-xl prose-pre:shadow-lg
                      "
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }}
                    />

                    {/* Mobile Author & Actions */}
                    <div className="lg:hidden mt-10 pt-8 border-t border-gray-100">
                      {/* Tags */}
                      <div className="flex flex-wrap items-center gap-2 mb-6">
                        <Tag className="w-4 h-4 text-gray-400" />
                        {post.category && (
                          <Link href={`/blog?category=${post.category.categoryId}`}>
                            <Badge className="bg-orange-100 text-orange-600 hover:bg-orange-200 text-xs">
                              {post.category.icon && <span className="mr-1">{post.category.icon}</span>}
                              {post.category.name}
                            </Badge>
                          </Link>
                        )}
                        {post.tags && post.tags.length > 0 ? (
                          post.tags.slice(0, 4).map((tag, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{tag}</Badge>
                          ))
                        ) : (
                          <>
                            <Badge variant="outline" className="text-xs">Cashback</Badge>
                            <Badge variant="outline" className="text-xs">Vun Vén</Badge>
                          </>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center justify-center gap-3">
                        <Button
                          variant={liked ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setLiked(!liked)}
                          className={`gap-1.5 ${liked ? 'bg-red-500 hover:bg-red-600' : ''}`}
                        >
                          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                          {liked ? 'Đã thích' : 'Thích'}
                        </Button>
                        <Button
                          variant={saved ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSaved(!saved)}
                          className={`gap-1.5 ${saved ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                          {saved ? 'Đã lưu' : 'Lưu'}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Sidebar - Right Column */}
                <aside className="hidden lg:block w-[320px] flex-shrink-0">
                  <div className="sticky top-20 space-y-5">
                    {/* Compact Author Card */}
                    <Card className="border-0 shadow-md overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                            <User className="w-6 h-6 text-white" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-orange-600 font-medium">Tác giả</p>
                            <h3 className="font-bold text-gray-900 truncate">
                              {post.author?.fullName || 'Vun Vén Team'}
                            </h3>
                          </div>
                        </div>
                        <p className="text-sm text-gray-500 mt-3 line-clamp-2">
                          Chuyên gia chia sẻ mẹo tiết kiệm và săn deal online.
                        </p>
                        <Button size="sm" className="w-full mt-3 bg-orange-500 hover:bg-orange-600 h-8 text-xs">
                          Theo dõi
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Tags */}
                    <Card className="border-0 shadow-md">
                      <CardContent className="p-4">
                        <h4 className="font-semibold text-gray-900 text-sm mb-3 flex items-center gap-2">
                          <Tag className="w-4 h-4 text-orange-500" />
                          Tags
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {post.category && (
                            <Link href={`/blog?category=${post.category.categoryId}`}>
                              <Badge className="bg-orange-100 text-orange-600 hover:bg-orange-200 text-xs cursor-pointer">
                                {post.category.icon && <span className="mr-1">{post.category.icon}</span>}
                                {post.category.name}
                              </Badge>
                            </Link>
                          )}
                          {post.tags && post.tags.length > 0 ? (
                            post.tags.slice(0, 6).map((tag, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))
                          ) : (
                            <>
                              <Badge variant="outline" className="text-xs">Cashback</Badge>
                              <Badge variant="outline" className="text-xs">Vun Vén</Badge>
                              <Badge variant="outline" className="text-xs">Mua sắm</Badge>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Ad Placeholder 1 */}
                    <Card className="border-0 shadow-md overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
                      <CardContent className="p-0">
                        <div className="aspect-[4/3] flex items-center justify-center bg-gradient-to-br from-orange-50 to-red-50">
                          <div className="text-center p-4">
                            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                              <Sparkles className="w-5 h-5 text-orange-500" />
                            </div>
                            <p className="text-xs text-gray-500 font-medium">Quảng cáo</p>
                            <p className="text-sm font-bold text-gray-700 mt-1">Vun Vén Premium</p>
                            <p className="text-xs text-gray-500 mt-1">Cashback cao hơn 50%</p>
                            <Button size="sm" className="mt-3 h-7 text-xs bg-orange-500 hover:bg-orange-600">
                              Tìm hiểu thêm
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Quick Actions */}
                    <Card className="border-0 shadow-md">
                      <CardContent className="p-4">
                        <div className="flex gap-2">
                          <Button
                            variant={liked ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setLiked(!liked)}
                            className={`flex-1 gap-1.5 h-9 text-xs ${liked ? 'bg-red-500 hover:bg-red-600' : ''}`}
                          >
                            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                            {liked ? 'Đã thích' : 'Thích'}
                          </Button>
                          <Button
                            variant={saved ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setSaved(!saved)}
                            className={`flex-1 gap-1.5 h-9 text-xs ${saved ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
                          >
                            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                            {saved ? 'Đã lưu' : 'Lưu'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Newsletter Mini */}
                    <Card className="border-0 shadow-md overflow-hidden bg-gradient-to-br from-orange-500 to-red-500">
                      <CardContent className="p-4 text-white">
                        <h4 className="font-bold text-sm mb-1">📧 Nhận deal hot</h4>
                        <p className="text-xs text-white/80 mb-3">Mã giảm giá & flash sale mỗi ngày</p>
                        <Input
                          type="email"
                          placeholder="Email của bạn"
                          className="bg-white/20 border-white/30 text-white placeholder:text-white/60 h-8 text-xs"
                        />
                        <Button className="w-full mt-2 bg-white text-orange-500 hover:bg-white/90 h-8 text-xs font-semibold">
                          Đăng ký
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Ad Placeholder 2 - Only show for long articles */}
                    {(post.content?.length || 0) > 1500 && (
                      <Card className="border-0 shadow-md overflow-hidden">
                        <CardContent className="p-0">
                          <div className="aspect-[4/5] bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
                            <div className="text-center p-4">
                              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                <TrendingUp className="w-6 h-6 text-blue-500" />
                              </div>
                              <p className="text-xs text-gray-500 font-medium">Quảng cáo</p>
                              <p className="text-sm font-bold text-gray-700 mt-1">Shopee x Vun Vén</p>
                              <p className="text-xs text-gray-500 mt-1">Hạt gạo thưởng lên đến 15%</p>
                              <Button size="sm" variant="outline" className="mt-3 h-7 text-xs">
                                Mua sắm ngay
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <div className="bg-gray-50 py-12">
            <div className="container mx-auto px-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="max-w-6xl mx-auto"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900">
                      Bài viết liên quan
                    </h2>
                    <p className="text-sm text-gray-500">Khám phá thêm nội dung hữu ích</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                  {relatedPosts.map((relatedPost, index) => (
                    <motion.div
                      key={relatedPost.postId}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Link href={`/blog/${relatedPost.slug}`}>
                        <Card className="h-full overflow-hidden hover:shadow-xl transition-all duration-300 group cursor-pointer border-0 shadow-md hover:-translate-y-1 bg-white">
                          <div className="relative h-40 overflow-hidden">
                            {relatedPost.featuredImage ? (
                              <Image
                                src={relatedPost.featuredImage}
                                alt={relatedPost.title}
                                fill
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
                                <BookOpen className="w-10 h-10 text-white/50" />
                              </div>
                            )}
                            {relatedPost.category && (
                              <Badge className="absolute top-2 left-2 bg-white/90 text-orange-600 text-xs">
                                {relatedPost.category.icon && <span className="mr-1">{relatedPost.category.icon}</span>}
                                {relatedPost.category.name}
                              </Badge>
                            )}
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-bold text-gray-900 line-clamp-2 group-hover:text-orange-500 transition-colors mb-2 leading-snug">
                              {relatedPost.title}
                            </h3>
                            {relatedPost.excerpt && (
                              <p className="text-gray-500 text-sm line-clamp-2 mb-3">
                                {relatedPost.excerpt}
                              </p>
                            )}
                            <div className="flex items-center justify-between text-xs text-gray-400">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(relatedPost.publishedAt)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                {relatedPost.viewCount?.toLocaleString() || 0}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    </motion.div>
                  ))}
                </div>

                {/* Back to Blog */}
                <div className="mt-8 text-center">
                  <Link href="/blog">
                    <Button variant="outline" className="gap-2">
                      <ArrowLeft className="w-4 h-4" />
                      Xem tất cả bài viết
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </article>

      {/* Scroll to Top Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: showScrollTop ? 1 : 0, scale: showScrollTop ? 1 : 0.8 }}
        onClick={scrollToTop}
        className="fixed bottom-6 right-6 w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 text-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-all z-50 hover:scale-110"
      >
        <ArrowUp className="w-5 h-5" />
      </motion.button>
    </>
  );
}
