import { Metadata } from 'next';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();
const BASE_URL = 'https://vunven.vn';

export const metadata: Metadata = {
  title: 'Câu Hỏi Thường Gặp (FAQ) - Hoàn Tiền Mua Sắm Online | Vun Vén',
  description: 'Giải đáp mọi thắc mắc về hạt gạo thưởng mua sắm online qua Vun Vén. Cách nhận cashback Shopee, Lazada, thời gian hạt gạo thưởng, cách đổi thưởng về tài khoản ngân hàng.',
  keywords: [
    'câu hỏi thường gặp hạt gạo thưởng',
    'FAQ cashback',
    'cách nhận hạt gạo thưởng shopee',
    'hạt gạo thưởng bao lâu',
    'đổi thưởng cashback',
    'Vun Vén FAQ',
    'hướng dẫn hạt gạo thưởng mua sắm',
  ],
  openGraph: {
    title: 'FAQ - Câu Hỏi Thường Gặp Về Hoàn Tiền | Vun Vén',
    description: 'Giải đáp mọi thắc mắc về hạt gạo thưởng mua sắm online. Shopee, Lazada, TikTok Shop.',
    url: 'https://vunven.vn/faq',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/faq',
  },
};

// Fetch FAQs server-side for JSON-LD
interface FaqGroup {
  category: { categoryId: number; name: string };
  faqs: { faqId: number; question: string; answer: string }[];
}

async function getFaqsForSchema(): Promise<FaqGroup[]> {
  try {
    const res = await fetch(`${API_URL}/cms/faqs?grouped=true`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : data.data || [];
  } catch {
    return [];
  }
}

function stripHtml(html: string): string {
  return html?.replace(/<[^>]*>/g, '').trim() || '';
}

export default async function FaqLayout({ children }: { children: React.ReactNode }) {
  const faqGroups = await getFaqsForSchema();

  // Build FAQPage JSON-LD
  const allFaqs = faqGroups.flatMap((g) => g.faqs);
  const faqJsonLd = allFaqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: allFaqs.map((faq) => ({
          '@type': 'Question',
          name: stripHtml(faq.question),
          acceptedAnswer: {
            '@type': 'Answer',
            text: stripHtml(faq.answer),
          },
        })),
      }
    : null;

  // Breadcrumb JSON-LD
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: BASE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Câu hỏi thường gặp',
        item: `${BASE_URL}/faq`,
      },
    ],
  };

  return (
    <>
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {children}
    </>
  );
}
