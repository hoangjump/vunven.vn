'use client';

import { Merchant } from '@/types';
import { PropertyCard } from '@/components/ui/property-card';

// Mapping logo cho các merchant phổ biến
const MERCHANT_LOGOS: Record<string, string> = {
  shopee: 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  lazada: 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  tiki: 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  tiktok: 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  zalora: 'https://img.logo.dev/zalora.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  cellphones: 'https://img.logo.dev/cellphones.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  agoda: 'https://img.logo.dev/agoda.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  booking: 'https://img.logo.dev/booking.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  grabfood: 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  grab: 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
};

// Helper validate URL hợp lệ
const isValidImageUrl = (url: string | undefined | null): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !url.includes('placeholder') &&
      url.includes('/') &&
      url.split('/').length > 3
    );
  } catch {
    return false;
  }
};

// Helper lấy logo URL
const getMerchantLogoUrl = (
  name: string,
  logoUrl?: string,
  websiteUrl?: string,
): string => {
  const lowerName = name.toLowerCase();

  // Check mapping trước
  for (const [key, url] of Object.entries(MERCHANT_LOGOS)) {
    if (lowerName.includes(key)) {
      return url;
    }
  }

  // Nếu có logoUrl hợp lệ từ DB
  if (isValidImageUrl(logoUrl)) {
    return logoUrl!;
  }

  // Dùng Logo.dev API nếu có websiteUrl
  if (websiteUrl) {
    try {
      const domain = new URL(websiteUrl).hostname.replace('www.', '');
      return `https://img.logo.dev/${domain}?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ`;
    } catch {
      // ignore
    }
  }

  // Fallback: first letter placeholder via UI Avatars
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name.charAt(0))}&background=f7f7f7&color=222222&size=128`;
};

interface MerchantCardProps {
  merchant: Merchant;
}

export function MerchantCard({ merchant }: MerchantCardProps) {
  // Handle both API response formats
  const id = merchant.id ?? merchant.merchantId;
  const merchantName = merchant.name ?? merchant.merchantName;
  // Ưu tiên dùng slug, nếu không có thì dùng ID
  const slug = merchant.slug ?? String(id);
  const cashbackRate = merchant.cashbackRate ?? merchant.commissionRate;
  const categoryName = merchant.category?.categoryName ?? 'Mua sắm';
  const logoSrc = getMerchantLogoUrl(merchantName, merchant.logoUrl, merchant.websiteUrl);

  return (
    <PropertyCard
      href={`/merchants/${slug}`}
      image={{ src: logoSrc, alt: merchantName }}
      title={merchantName}
      priceLine={{
        primary: `Tích đến ${cashbackRate}%`,
        secondary: categoryName,
      }}
      badge={
        merchant.isFeatured
          ? { label: 'HOT', variant: 'hot' }
          : undefined
      }
      logoMode
      imageSizes="(max-width: 744px) 100vw, (max-width: 1128px) 50vw, 25vw"
    />
  );
}
