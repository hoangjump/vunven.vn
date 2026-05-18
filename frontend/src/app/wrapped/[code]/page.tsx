import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getApiBaseUrl } from '@/lib/utils';
import WrappedCardView from './WrappedCardView';

interface WrappedPageProps {
  params: { code: string };
}

export async function generateMetadata({ params }: WrappedPageProps): Promise<Metadata> {
  return {
    title: `Wrapped ${params.code} - VunVen`,
    description: 'Xem tổng kết mua sắm của bạn trên VunVen',
    openGraph: {
      title: 'VunVen Wrapped - Tổng kết mua sắm',
      description: 'Xem tổng kết mua sắm của bạn trên VunVen',
    },
  };
}

async function fetchWrappedHtml(code: string): Promise<string | null> {
  const apiUrl = getApiBaseUrl();

  try {
    const response = await fetch(`${apiUrl}/wrapped/view/${code}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return await response.text();
  } catch {
    return null;
  }
}

export default async function WrappedPage({ params }: WrappedPageProps) {
  const { code } = params;
  const html = await fetchWrappedHtml(code);

  if (!html) {
    notFound();
  }

  return <WrappedCardView code={code} html={html} />;
}
