import Link from 'next/link';
import Image from 'next/image';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

interface BlogPost {
  postId: number;
  slug: string;
  title: string;
  excerpt: string;
  featuredImage?: string;
  publishedAt: string;
  category?: {
    name: string;
    slug: string;
  };
}

interface RelatedBlogPostsProps {
  title?: string;
  limit?: number;
  excludeSlug?: string;
}

async function fetchBlogPosts(limit: number): Promise<BlogPost[]> {
  try {
    const res = await fetch(`${API_URL}/cms/blog?limit=${limit}&status=published`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.data || data || [];
  } catch {
    return [];
  }
}

function formatDate(dateString: string) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default async function RelatedBlogPosts({
  title = 'Bài viết liên quan',
  limit = 3,
  excludeSlug,
}: RelatedBlogPostsProps) {
  const posts = await fetchBlogPosts(limit + 1);
  const filtered = excludeSlug
    ? posts.filter((p) => p.slug !== excludeSlug).slice(0, limit)
    : posts.slice(0, limit);

  if (filtered.length === 0) return null;

  return (
    <section className="bg-surface-soft rounded-md p-6 mt-8">
      <h3 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
        📝 {title}
      </h3>
      <div className="space-y-4">
        {filtered.map((post) => (
          <Link
            key={post.postId}
            href={`/blog/${post.slug}`}
            className="flex gap-4 bg-canvas rounded-md p-3 hover:shadow-card transition-all group border border-hairline-soft"
          >
            <div className="relative w-20 h-16 rounded-sm overflow-hidden bg-surface-soft flex-shrink-0">
              {post.featuredImage ? (
                <Image
                  src={post.featuredImage}
                  alt={post.title}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              ) : (
                <div className="w-full h-full bg-vv-orange flex items-center justify-center">
                  <span className="text-on-primary text-xs font-bold">TV</span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-medium text-ink line-clamp-2 group-hover:text-vv-orange transition-colors">
                {post.title}
              </h4>
              <p className="text-xs text-vv-textMuted mt-1">
                {formatDate(post.publishedAt)}
                {post.category && ` • ${post.category.name}`}
              </p>
            </div>
          </Link>
        ))}
      </div>
      <Link
        href="/blog"
        className="inline-flex items-center gap-1 text-sm text-vv-orange hover:text-vv-orangeHover font-medium mt-4"
      >
        Xem thêm bài viết →
      </Link>
    </section>
  );
}
