import { Metadata } from 'next';
import MerchantDetailClient from './MerchantDetailClient';
import RelatedBlogPosts from '@/components/seo/RelatedBlogPosts';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();
const BASE_URL = 'https://vunven.vn';

interface MerchantData {
  id?: number;
  merchantId?: number;
  merchantName: string;
  name?: string;
  description?: string;
  logoUrl?: string;
  commissionRate?: number;
  cashbackRate?: number;
  category?: {
    categoryName: string;
    categoryId: number;
  };
  websiteUrl?: string;
}

async function getMerchant(id: string): Promise<MerchantData | null> {
  try {
    const res = await fetch(`${API_URL}/merchants/${id}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || json;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const merchant = await getMerchant(params.id);

  if (!merchant) {
    return {
      title: 'Cửa hàng không tồn tại | Vun Vén',
    };
  }

  const name = merchant.merchantName || merchant.name || 'Cửa hàng';
  const rate = merchant.commissionRate || merchant.cashbackRate || 0;
  const category = merchant.category?.categoryName || '';
  const description =
    merchant.description ||
    `Nhận hạt gạo lên đến ${rate}% khi mua sắm tại ${name} qua Vun Vén. ${category ? `Danh mục: ${category}.` : ''} Đơn giản, nhanh chóng!`;

  const title = `${name} - Hoàn Tiền Đến ${rate}% | Vun Vén`;
  const url = `${BASE_URL}/merchants/${params.id}`;

  return {
    title,
    description,
    keywords: [
      `hạt gạo thưởng ${name.toLowerCase()}`,
      `cashback ${name.toLowerCase()}`,
      `${name.toLowerCase()} khuyến mãi`,
      'hạt gạo thưởng mua sắm',
      'cashback',
      'Vun Vén',
      category.toLowerCase(),
    ].filter(Boolean),
    openGraph: {
      title,
      description,
      url,
      siteName: 'Vun Vén',
      images: merchant.logoUrl
        ? [
            {
              url: merchant.logoUrl,
              width: 400,
              height: 400,
              alt: name,
            },
            {
              url: `${BASE_URL}/og-image.svg?v=20260503`,
              width: 1200,
              height: 630,
              alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
            },
          ]
        : [
            {
              url: `${BASE_URL}/og-image.svg?v=20260503`,
              width: 1200,
              height: 630,
              alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
            },
          ],
      locale: 'vi_VN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [merchant.logoUrl || `${BASE_URL}/og-image.svg?v=20260503`],
    },
    alternates: {
      canonical: url,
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

// JSON-LD: Store schema
function generateJsonLd(merchant: MerchantData, merchantId: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: merchant.merchantName || merchant.name,
    description:
      merchant.description ||
      `Hạt gạo thưởng khi mua sắm tại ${merchant.merchantName || merchant.name}`,
    image: merchant.logoUrl || `${BASE_URL}/og-image.svg?v=20260503`,
    url: `${BASE_URL}/merchants/${merchantId}`,
    ...(merchant.websiteUrl && { sameAs: [merchant.websiteUrl] }),
    potentialAction: {
      '@type': 'BuyAction',
      target: `${BASE_URL}/merchants/${merchantId}`,
    },
    offers: {
      '@type': 'Offer',
      description: `Hạt gạo thưởng lên đến ${merchant.commissionRate || merchant.cashbackRate || 0}%`,
      priceCurrency: 'VND',
      availability: 'https://schema.org/InStock',
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
    },
  };
}

// BreadcrumbList JSON-LD
function generateBreadcrumbJsonLd(merchantName: string, merchantId: string) {
  return {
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
        name: 'Cửa hàng',
        item: `${BASE_URL}/merchants`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: merchantName,
        item: `${BASE_URL}/merchants/${merchantId}`,
      },
    ],
  };
}

export default async function MerchantDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const merchant = await getMerchant(params.id);

  const merchantName = merchant?.merchantName || merchant?.name || 'Cửa hàng';
  const jsonLd = merchant ? generateJsonLd(merchant, params.id) : null;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd(merchantName, params.id);

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <MerchantDetailClient />

      {/* Internal Linking — Related Blog Posts */}
      <div className="container mx-auto px-4 max-w-[1280px] pb-12">
        <RelatedBlogPosts title="Mẹo mua sắm tiết kiệm" limit={3} />
      </div>
    </>
  );
}
