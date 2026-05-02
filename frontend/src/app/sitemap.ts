import { MetadataRoute } from 'next';
import { getApiBaseUrl } from '@/lib/utils';

const BASE_URL = 'https://vunven.vn';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages — high priority (daily crawl)
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/merchants`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/coupons`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/offers`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/share-deals`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/categories`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/generate-link`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/announcements`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/community`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.7,
    },
    // Content pages — weekly/monthly
    {
      url: `${BASE_URL}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/how-it-works`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/guide`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/referral`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/download`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/extension`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/social`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.5,
    },
    // Info pages
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/press`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/careers`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/partners`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  // Dynamic content — fetch from API
  const apiUrl = getApiBaseUrl();

  // Fetch blog posts (paginated to get ALL posts)
  // revalidate: 60 — cập nhật sitemap mỗi 60 giây để bài mới index nhanh
  let blogPosts: MetadataRoute.Sitemap = [];
  try {
    let page = 1;
    const limit = 100;
    let hasMore = true;

    while (hasMore) {
      const response = await fetch(`${apiUrl}/cms/blog?limit=${limit}&page=${page}`, {
        next: { revalidate: 60 },
      });
      if (!response.ok) break;

      const data = await response.json();
      const posts = data.data || [];

      blogPosts.push(
        ...posts.map((post: { slug: string; updatedAt?: string; createdAt?: string; publishedAt?: string }) => ({
          url: `${BASE_URL}/blog/${post.slug}`,
          lastModified: new Date(post.updatedAt || post.publishedAt || post.createdAt || new Date()),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        }))
      );

      // Stop if we got fewer than the limit (no more pages)
      hasMore = posts.length >= limit;
      page++;

      // Safety limit — max 10 pages (1000 posts)
      if (page > 10) break;
    }
  } catch (error) {
    console.error('Failed to fetch blog posts for sitemap:', error);
  }

  // Fetch merchants
  let merchantPages: MetadataRoute.Sitemap = [];
  try {
    const response = await fetch(`${apiUrl}/merchants?limit=200`, {
      next: { revalidate: 300 },
    });
    if (response.ok) {
      const data = await response.json();
      const merchants = data.data || [];
      merchantPages = merchants.map((m: { id: number; updatedAt?: string; createdAt?: string }) => ({
        url: `${BASE_URL}/merchants/${m.id}`,
        lastModified: new Date(m.updatedAt || m.createdAt || new Date()),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      }));
    }
  } catch (error) {
    console.error('Failed to fetch merchants for sitemap:', error);
  }

  // Fetch careers
  let careerPages: MetadataRoute.Sitemap = [];
  try {
    const response = await fetch(`${apiUrl}/cms/careers?limit=100`, {
      next: { revalidate: 300 },
    });
    if (response.ok) {
      const data = await response.json();
      const careers = data.data || [];
      careerPages = careers.map((c: { slug: string; updatedAt?: string; createdAt?: string }) => ({
        url: `${BASE_URL}/careers/${c.slug}`,
        lastModified: new Date(c.updatedAt || c.createdAt || new Date()),
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      }));
    }
  } catch (error) {
    console.error('Failed to fetch careers for sitemap:', error);
  }

  return [...staticPages, ...blogPosts, ...merchantPages, ...careerPages];
}
