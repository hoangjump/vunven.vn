import Link from 'next/link';
import Image from 'next/image';
import { getApiBaseUrl } from '@/lib/utils';

const API_URL = getApiBaseUrl();

interface Merchant {
  merchantId: number;
  merchantName: string;
  logoUrl?: string;
  commissionRate?: number;
  slug?: string;
  category?: {
    categoryName: string;
  };
}

interface RelatedMerchantsProps {
  title?: string;
  limit?: number;
  categoryId?: number;
  excludeId?: number;
}

async function fetchMerchants(limit: number, categoryId?: number): Promise<Merchant[]> {
  try {
    const params = new URLSearchParams({ limit: String(limit), status: 'active' });
    if (categoryId) params.set('categoryId', String(categoryId));
    const res = await fetch(`${API_URL}/merchants?${params}`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.data || data || [];
  } catch {
    return [];
  }
}

export default async function RelatedMerchants({
  title = 'Cửa hàng hạt gạo thưởng nổi bật',
  limit = 6,
  categoryId,
  excludeId,
}: RelatedMerchantsProps) {
  const merchants = await fetchMerchants(limit + 1, categoryId);
  const filtered = excludeId
    ? merchants.filter((m) => m.merchantId !== excludeId).slice(0, limit)
    : merchants.slice(0, limit);

  if (filtered.length === 0) return null;

  return (
    <section className="bg-surface-soft rounded-md p-6 mt-8">
      <h3 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
        🏪 {title}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {filtered.map((merchant) => (
          <Link
            key={merchant.merchantId}
            href={`/merchants/${merchant.merchantId}`}
            className="flex items-center gap-3 bg-canvas rounded-md p-3 hover:shadow-card transition-all group border border-hairline-soft"
          >
            <div className="relative w-10 h-10 rounded-sm overflow-hidden bg-surface-soft flex-shrink-0">
              {merchant.logoUrl ? (
                <Image
                  src={merchant.logoUrl}
                  alt={`Logo ${merchant.merchantName} - hạt gạo thưởng cashback`}
                  fill
                  className="object-contain p-1"
                  sizes="40px"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm font-bold text-vv-textMuted">
                  {merchant.merchantName.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate group-hover:text-vv-orange transition-colors">
                {merchant.merchantName}
              </p>
              {merchant.commissionRate && (
                <p className="text-xs text-vv-orange font-semibold">
                  Hoàn đến {merchant.commissionRate}%
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
      <Link
        href="/merchants"
        className="inline-flex items-center gap-1 text-sm text-vv-orange hover:text-vv-orangeHover font-medium mt-4"
      >
        Xem tất cả cửa hàng →
      </Link>
    </section>
  );
}
