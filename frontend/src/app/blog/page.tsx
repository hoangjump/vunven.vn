import { Metadata } from 'next';
import BlogPageClient from './BlogPageClient';
import { getApiBaseUrl } from '@/lib/utils';

// Fetch SEO từ API
async function getPageSeo() {
  try {
    const res = await fetch(`${getApiBaseUrl()}/cms/seo/blog`, {
      next: { revalidate: 60 }, // Cache 60s
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo();
  
  // Fallback nếu chưa config SEO
  const title = seo?.title || 'Blog Vun Vén - Mẹo Tiết Kiệm, Săn Deal, Cashback | VunVen.vn';
  const description = seo?.description || 'Blog chia sẻ mẹo tiết kiệm, hướng dẫn săn deal, cách nhận cashback hiệu quả.';
  const keywords = seo?.keywords || ['blog Vun Vén', 'mẹo tiết kiệm', 'săn deal shopee', 'cashback vietnam'];
  const ogTitle = seo?.ogTitle || title;
  const ogDescription = seo?.ogDescription || description;
  const ogImage = seo?.ogImage || 'https://vunven.vn/og-image.svg?v=20260503';
  const canonical = seo?.canonical || 'https://vunven.vn/blog';
  
  return {
    title,
    description,
    keywords,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: 'Vun Vén',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
      locale: 'vi_VN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: seo?.twitterTitle || ogTitle,
      description: seo?.twitterDescription || ogDescription,
      images: [seo?.twitterImage || ogImage],
    },
    alternates: {
      canonical,
    },
    robots: seo?.noIndex || seo?.noFollow ? {
      index: !seo?.noIndex,
      follow: !seo?.noFollow,
    } : {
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

export default function BlogPage() {
  return <BlogPageClient />;
}
