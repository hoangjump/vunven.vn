'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Merchant } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Mapping logo cho các merchant phổ biến
const MERCHANT_LOGOS: Record<string, string> = {
  'shopee': 'https://img.logo.dev/shopee.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'lazada': 'https://img.logo.dev/lazada.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'tiki': 'https://img.logo.dev/tiki.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'tiktok': 'https://img.logo.dev/tiktok.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'zalora': 'https://img.logo.dev/zalora.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'cellphones': 'https://img.logo.dev/cellphones.com.vn?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'agoda': 'https://img.logo.dev/agoda.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'booking': 'https://img.logo.dev/booking.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'grabfood': 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
  'grab': 'https://img.logo.dev/grab.com?token=pk_X-1ZO13GSgeOoUrIuJ6GMQ',
};

// Helper validate URL hợp lệ
const isValidImageUrl = (url: string | undefined | null): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && 
           !url.includes('placeholder') &&
           (url.includes('/') && url.split('/').length > 3);
  } catch {
    return false;
  }
};

// Helper lấy logo URL
const getMerchantLogoUrl = (name: string, logoUrl?: string, websiteUrl?: string): string | null => {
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
    } catch {}
  }
  
  return null;
};

interface MerchantCardProps {
  merchant: Merchant;
}

export function MerchantCard({ merchant }: MerchantCardProps) {
  // Handle both API response formats
  const id = merchant.id || merchant.merchantId;
  const name = merchant.name || merchant.merchantName;
  // Ưu tiên dùng slug, nếu không có thì dùng ID
  const slug = merchant.slug || String(id);
  const cashbackRate = merchant.cashbackRate || merchant.commissionRate;
  const logoSrc = getMerchantLogoUrl(name, merchant.logoUrl, merchant.websiteUrl);

  return (
    <Link href={`/merchants/${slug}`}>
      <Card className="group hover:border-primary/50 transition-all hover:shadow-md">
        <CardContent className="p-4">
          {/* Logo */}
          <div className="relative aspect-square w-16 mx-auto mb-3 rounded-lg overflow-hidden bg-muted">
            {logoSrc ? (
              <Image
                src={logoSrc}
                alt={name}
                fill
                sizes="64px"
                className="object-contain p-2"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
                {name.charAt(0)}
              </div>
            )}
            
            {/* Featured badge */}
            {merchant.isFeatured && (
              <Badge 
                variant="default" 
                className="absolute -top-1 -right-1 text-[9px] px-1 py-0"
              >
                HOT
              </Badge>
            )}
          </div>

          {/* Info */}
          <div className="text-center">
            <h3 className="font-medium text-sm truncate group-hover:text-primary transition-colors">
              {name}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {merchant.category?.categoryName || 'Mua sắm'}
            </p>
            
            {/* Cashback Rate */}
            <Badge variant="success" className="mt-2">
              Hoàn {cashbackRate}%
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
