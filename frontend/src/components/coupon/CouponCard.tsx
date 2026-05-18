'use client';

import { useState } from 'react';
import { PropertyCard } from '@/components/ui/property-card';
import { Coupon } from '@/types';

interface CouponCardProps {
  coupon: Coupon;
}

/**
 * CouponCard — Airbnb-style PropertyCard variant for coupons.
 *
 * Uses PropertyCard with:
 * - priceLine showing "Giảm X% / -Y₫"
 * - badge `hot` for featured/hot coupons
 * - metaLines for min spend and time left
 */
export function CouponCard({ coupon }: CouponCardProps) {
  const [copied, setCopied] = useState(false);

  const couponCode = coupon.coupons?.[0]?.coupon_code || '';

  // Extract shop name from coupon name (format: [Shop Name]-Description)
  const shopNameMatch = coupon.name.match(/^\[([^\]]+)\]/);
  const shopName = shopNameMatch ? shopNameMatch[1] : coupon.merchant;

  // Format discount for priceLine.primary — "Giảm X% / -Y₫"
  const formatDiscount = (): string => {
    if (coupon.discount_percentage > 0) {
      return `Giảm ${coupon.discount_percentage}%`;
    }
    if (coupon.discount_value > 0) {
      return `-${Number(coupon.discount_value).toLocaleString('vi-VN')}₫`;
    }
    return coupon.name;
  };

  // Format min spend for metaLines
  const formatMinSpend = (): string | null => {
    if (coupon.min_spend > 0) {
      if (coupon.min_spend >= 1_000_000) {
        return `Đơn từ ${(coupon.min_spend / 1_000_000).toFixed(0)}M`;
      }
      if (coupon.min_spend >= 1_000) {
        return `Đơn từ ${(coupon.min_spend / 1_000).toFixed(0)}K`;
      }
      return `Đơn từ ${coupon.min_spend}`;
    }
    return null;
  };

  // Parse time left
  const parseTimeLeft = (): string | null => {
    if (!coupon.time_left) return null;
    const match = coupon.time_left.match(/Còn (\d+) ngày/);
    if (match) return `Còn ${match[1]} ngày`;
    return coupon.time_left;
  };

  const handleCopyAndRedirect = async () => {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      window.open(coupon.aff_link || coupon.link, '_blank');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(coupon.aff_link || coupon.link, '_blank');
    }
  };

  const usagePercent = Math.max(0, Math.min(100, 100 - coupon.remain));
  const isFeatured = coupon.is_hot === '1' || coupon.is_hot === 'true' || usagePercent >= 70;

  const metaLines: string[] = [];
  const minSpend = formatMinSpend();
  if (minSpend) metaLines.push(minSpend);
  const timeLeft = parseTimeLeft();
  if (timeLeft) metaLines.push(timeLeft);

  // Fallback image: avatar placeholder
  const imageSrc =
    coupon.image ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(shopName)}&background=f47b20&color=fff&size=200`;

  return (
    <div onClick={handleCopyAndRedirect} className="cursor-pointer">
      <PropertyCard
        href={coupon.aff_link || coupon.link || '#'}
        image={{ src: imageSrc, alt: shopName }}
        badge={isFeatured ? { label: 'HOT', variant: 'hot' } : undefined}
        title={shopName}
        metaLines={metaLines.length > 0 ? metaLines : undefined}
        priceLine={{
          primary: formatDiscount(),
          secondary: couponCode ? `Mã: ${couponCode}` : undefined,
        }}
        className="pointer-events-none"
      />
    </div>
  );
}
