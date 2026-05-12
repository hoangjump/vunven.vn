import { Metadata } from 'next';
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();
const BASE_URL = 'https://vunven.vn';

export const metadata: Metadata = {
  title: 'Ưu Đãi HOT - Khuyến Mãi Shopee, Lazada Hôm Nay | Vun Vén',
  description: 'Tổng hợp ưu đãi, khuyến mãi hot nhất hôm nay từ Shopee, Lazada, Tiki, TikTok Shop. Mua qua Vun Vén nhận thêm hạt gạo thưởng cashback lên đến 30%!',
  keywords: [
    'ưu đãi shopee hôm nay',
    'khuyến mãi lazada',
    'deal hot shopee',
    'sale shopee',
    'flash sale hôm nay',
    'hạt gạo thưởng thêm',
    'Vun Vén offers',
    'giảm giá shopee',
  ],
  openGraph: {
    title: 'Ưu Đãi HOT Hôm Nay - Shopee, Lazada, Tiki | Vun Vén',
    description: 'Tổng hợp ưu đãi hot + hạt gạo thưởng thêm đến 30% khi mua qua Vun Vén.',
    url: 'https://vunven.vn/offers',
    siteName: 'Vun Vén',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://vunven.vn/og-image.svg?v=20260503',
        width: 1200,
        height: 630,
        alt: 'Vun Vén - Hạt gạo thưởng mua sắm online',
        type: 'image/svg+xml',
      },
    ],
  },
  alternates: {
    canonical: 'https://vunven.vn/offers',
  },
};

interface OfferItem {
  merchantName?: string;
  name?: string;
  cashbackRate?: number;
  commissionRate?: number;
  logoUrl?: string;
  id?: number;
  merchantId?: number;
}

async function getMerchants(): Promise<OfferItem[]> {
  try {
    const res = await fetch(`${API_URL}/merchants?isActive=true&limit=20`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

export default async function OffersLayout({ children }: { children: React.ReactNode }) {
  const merchants = await getMerchants();

  // ItemList schema for offers
  const itemListJsonLd = merchants.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Ưu đãi hạt gạo - Vun Vén',
        description: 'Danh sách ưu đãi hạt gạo khi mua sắm online qua Vun Vén',
        numberOfItems: merchants.length,
        itemListElement: merchants.slice(0, 20).map((m, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Offer',
            name: `Hạt gạo thưởng ${m.merchantName || m.name}`,
            description: `Nhận hạt gạo lên đến ${m.commissionRate || m.cashbackRate || 0}% khi mua sắm tại ${m.merchantName || m.name}`,
            url: `${BASE_URL}/merchants/${m.id || m.merchantId}`,
            ...(m.logoUrl && { image: m.logoUrl }),
            priceCurrency: 'VND',
            availability: 'https://schema.org/InStock',
            seller: {
              '@type': 'Organization',
              name: 'Vun Vén',
            },
          },
        })),
      }
    : null;

  return (
    <>
      <BreadcrumbJsonLd items={[{ name: 'Ưu đãi', url: '/offers' }]} />
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      {children}
    </>
  );
}
