import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchSocialShareSnapshot } from './snapshot';

const BASE_URL = 'https://vunven.vn';

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const snapshot = await fetchSocialShareSnapshot(id);

  if (!snapshot) {
    return {
      title: 'Bài viết không khả dụng | Vun Vén',
      description: 'Liên kết bài viết này không còn khả dụng.',
      alternates: {
        canonical: `${BASE_URL}/s/post/${id}`,
      },
    };
  }

  const ogImageUrl = `${BASE_URL}/s/post/${id}/opengraph-image`;

  return {
    title: snapshot.title,
    description: snapshot.description,
    alternates: {
      canonical: snapshot.sharePageUrl,
    },
    openGraph: {
      title: snapshot.title,
      description: snapshot.description,
      url: snapshot.sharePageUrl,
      type: 'article',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: snapshot.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: snapshot.title,
      description: snapshot.description,
      images: [ogImageUrl],
    },
  };
}

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default async function SocialSharePage({ params }: PageProps) {
  const { id } = await params;
  const snapshot = await fetchSocialShareSnapshot(id);

  if (!snapshot) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Card className="border-0 shadow-xl shadow-orange-500/10">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <div className="space-y-2">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-orange-500">
                Chia sẻ cộng đồng
              </p>
              <p className="text-sm text-gray-500">
                {snapshot.author.name} · {formatDate(snapshot.createdAt)}
              </p>
            </div>

            {snapshot.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {snapshot.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            {snapshot.content ? (
              <div className="whitespace-pre-wrap text-base leading-7 text-gray-700">
                {snapshot.content}
              </div>
            ) : (
              <p className="text-base leading-7 text-gray-600">
                Bài viết này không có nội dung văn bản công khai.
              </p>
            )}

            {snapshot.imageUrl ? (
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-gray-50">
                <img
                  src={snapshot.imageUrl}
                  alt={snapshot.title}
                  className="h-auto w-full object-cover"
                />
              </div>
            ) : null}

            {snapshot.poll ? (
              <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50 p-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  {snapshot.poll.question}
                </h2>
                <ul className="space-y-2">
                  {snapshot.poll.options.map((option) => (
                    <li
                      key={option.id}
                      className="rounded-xl bg-white px-4 py-3 text-sm text-gray-700"
                    >
                      {option.optionText}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="sm:flex-1">
                <a href={snapshot.deepLink}>Mở trong app Vun Vén</a>
              </Button>
              <Button asChild variant="outline" size="lg" className="sm:flex-1">
                <Link href="/community">Mở cộng đồng trên web</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
