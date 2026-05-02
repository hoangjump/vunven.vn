export interface SocialPostShareSnapshot {
  entityType: 'social_post';
  entityId: number;
  title: string;
  description: string;
  content: string | null;
  postType: 'text' | 'image' | 'video' | 'poll';
  imageUrl: string | null;
  videoUrl: string | null;
  tags: string[];
  author: {
    id: number;
    name: string;
    avatar: string | null;
  };
  createdAt: string;
  sharePageUrl: string;
  sharePayloadUrl: string;
  deepLink: string;
  ogImageUrl: string;
  poll?: {
    id: number;
    question: string;
    expiresAt: string | null;
    options: Array<{
      id: number;
      optionText: string;
    }>;
  } | null;
}

const CDN_BASE_URL =
  process.env.NEXT_PUBLIC_CDN_URL || 'https://cdn.vunven.vn';

export async function fetchSocialShareSnapshot(
  id: string,
): Promise<SocialPostShareSnapshot | null> {
  const snapshotUrl = `${CDN_BASE_URL}/social-share/post/${id}/payload.json`;

  try {
    const response = await fetch(snapshotUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as SocialPostShareSnapshot;
  } catch {
    return null;
  }
}
