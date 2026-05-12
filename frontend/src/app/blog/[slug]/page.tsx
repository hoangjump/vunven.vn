import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import BlogPostClient from './BlogPostClient';
import RelatedMerchants from '@/components/seo/RelatedMerchants';
import { getApiBaseUrl } from '@/lib/utils';

// API URL for server-side fetching
const API_URL = getApiBaseUrl();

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
  metaTitle?: string;
  metaDescription?: string;
  category?: {
    categoryId: number;
    name: string;
    slug: string;
  };
  author?: {
    fullName: string;
    avatar?: string;
  };
}

const getPost = cache(async (slug: string): Promise<BlogPost | null> => {
  try {
    const res = await fetch(`${API_URL}/cms/blog/${slug}`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 60 }, // Revalidate every 60 seconds
    });

    if (!res.ok) return null;

    // API returns post directly, not wrapped in {success, data}
    return await res.json();
  } catch (error) {
    console.error('Error fetching post:', error);
    return null;
  }
});

// Generate metadata dynamically
export async function generateMetadata({ 
  params 
}: { 
  params: { slug: string } 
}): Promise<Metadata> {
  const post = await getPost(params.slug);
  
  if (!post) {
    return {
      title: 'Bài viết không tồn tại | Blog Vun Vén',
    };
  }

  const title = post.metaTitle || `${post.title} | Blog Vun Vén`;
  const description = post.metaDescription || post.excerpt || `Đọc bài viết "${post.title}" trên Blog Vun Vén`;

  return {
    title,
    description,
    keywords: [
      post.focusKeyword || '',
      post.title,
      post.category?.name || 'blog',
      ...(post.secondaryKeywords || []),
      ...(post.tags?.slice(0, 5) || []),
      'Vun Vén',
      'cashback',
    ].filter(Boolean) as string[],
    openGraph: {
      title: post.title,
      description,
      url: `https://vunven.vn/blog/${post.slug}`,
      siteName: 'Vun Vén',
      images: post.featuredImage ? [
        {
          url: post.featuredImage,
          width: 1200,
          height: 630,
          alt: post.featuredImageAlt || post.title,
        },
      ] : [
        {
          url: 'https://vunven.vn/og-image.svg?v=20260503',
          width: 1200,
          height: 630,
          alt: 'Blog Vun Vén',
        },
      ],
      locale: 'vi_VN',
      type: 'article',
      publishedTime: post.publishedAt,
      authors: post.author?.fullName ? [post.author.fullName] : ['Vun Vén'],
      section: post.category?.name || 'Blog',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: post.featuredImage ? [post.featuredImage] : ['https://vunven.vn/og-image.svg?v=20260503'],
    },
    alternates: {
      canonical: `https://vunven.vn/blog/${post.slug}`,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

// Generate JSON-LD structured data
function generateJsonLd(post: BlogPost) {
  // Use schema_markup from Blog Rewriter API if available
  if (post.schemaMarkup && Object.keys(post.schemaMarkup).length > 0) {
    return post.schemaMarkup;
  }

  // Fallback: generate basic schema
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: post.featuredImage || 'https://vunven.vn/og-image.svg?v=20260503',
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': post.author?.fullName ? 'Person' : 'Organization',
      name: post.author?.fullName || 'Vun Vén',
      ...(post.author?.fullName ? {} : { url: 'https://vunven.vn' }),
    },
    publisher: {
      '@type': 'Organization',
      name: 'Vun Vén - vunven.vn',
      logo: {
        '@type': 'ImageObject',
        url: 'https://vunven.vn/logo.png',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://vunven.vn/blog/${post.slug}`,
    },
    articleSection: post.category?.name || 'Blog',
    wordCount: post.wordCount || post.content?.split(/\s+/).length || 0,
    ...(post.tags ? { keywords: post.tags.join(', ') } : {}),
    inLanguage: 'vi-VN',
  };
}

export default async function BlogPostPage({ 
  params 
}: { 
  params: { slug: string } 
}) {
  const post = await getPost(params.slug);
  
  if (!post) {
    notFound();
  }

  let jsonLdString = '{}';
  try {
    const jsonLd = generateJsonLd(post);
    jsonLdString = JSON.stringify(jsonLd);
  } catch {
    // schemaMarkup from DB may contain non-serializable data
    console.error(`Failed to serialize JSON-LD for blog/${post.slug}`);
  }

  return (
    <>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />
      
      {/* Blog Post Content */}
      <BlogPostClient initialPost={post} />

      {/* Internal Linking — Related Merchants */}
      <div className="container mx-auto px-4 max-w-4xl pb-12">
        <RelatedMerchants title="Mua sắm hạt gạo thưởng tại" limit={6} />
      </div>
    </>
  );
}
