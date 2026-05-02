'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Coupon } from '@/types';
import { Copy, Check, Clock } from 'lucide-react';

interface CouponCardProps {
  coupon: Coupon;
}

export function CouponCard({ coupon }: CouponCardProps) {
  const [copied, setCopied] = useState(false);

  const couponCode = coupon.coupons?.[0]?.coupon_code || '';

  // Extract shop name from coupon name (format: [Shop Name]-Description)
  const shopNameMatch = coupon.name.match(/^\[([^\]]+)\]/);
  const shopName = shopNameMatch ? shopNameMatch[1] : coupon.merchant;

  // Format min spend
  const formatMinSpend = () => {
    if (coupon.min_spend > 0) {
      if (coupon.min_spend >= 1000000) {
        return `Đơn hàng từ ${(coupon.min_spend / 1000000).toFixed(0)}M`;
      }
      if (coupon.min_spend >= 1000) {
        return `Đơn hàng từ ${(coupon.min_spend / 1000).toFixed(0)}K`;
      }
      return `Đơn hàng từ ${coupon.min_spend}`;
    }
    return null;
  };

  // Parse time left - extract days
  const parseTimeLeft = () => {
    if (!coupon.time_left) return null;
    const match = coupon.time_left.match(/Còn (\d+) ngày/);
    if (match) {
      return `Còn ${match[1]} ngày`;
    }
    return coupon.time_left;
  };

  const handleCopyAndRedirect = async () => {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      // Open affiliate link immediately
      window.open(coupon.aff_link || coupon.link, '_blank');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      window.open(coupon.aff_link || coupon.link, '_blank');
    }
  };

  // Calculate usage percentage
  const usagePercent = Math.max(0, Math.min(100, 100 - coupon.remain));

  return (
    <div className="bg-red-50 rounded-xl md:rounded-2xl p-2.5 md:p-4 hover:shadow-md transition-all">
      {/* Header: Logo + Shop Name + Badge + Time */}
      <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
        {/* Shop Logo */}
        <div className="relative w-10 h-10 md:w-16 md:h-16 rounded-lg md:rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 shadow-sm">
          {coupon.image ? (
            <Image
              src={coupon.image}
              alt={shopName}
              fill
              sizes="(max-width: 768px) 40px, 64px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-500 to-red-500 text-white font-bold text-sm md:text-xl">
              {shopName.charAt(0)}
            </div>
          )}
        </div>

        {/* Shop Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 md:gap-2 mb-0.5 md:mb-1 flex-wrap">
            <span className="font-bold text-gray-900 text-xs md:text-base truncate">{shopName}</span>
            <Badge className="bg-orange-500 hover:bg-orange-500 text-white text-[8px] md:text-[10px] px-1.5 md:px-2 py-0.5 font-semibold">
              SHOPEE
            </Badge>
          </div>
          {parseTimeLeft() && (
            <p className="text-[10px] md:text-sm text-gray-500 flex items-center gap-1">
              <Clock className="h-3 w-3 md:h-3.5 md:w-3.5" />
              {parseTimeLeft()}
            </p>
          )}
        </div>
      </div>

      {/* Min Spend */}
      {formatMinSpend() && (
        <p className="font-bold text-gray-900 text-sm md:text-lg mb-2 md:mb-3 truncate">
          {formatMinSpend()}
        </p>
      )}

      {/* Coupon Code Box - Click to copy & redirect */}
      <button
        onClick={handleCopyAndRedirect}
        className="w-full bg-white border-2 border-dashed border-orange-300 rounded-lg px-2 md:px-4 py-2.5 md:py-4 flex items-center justify-center gap-2 md:gap-3 hover:border-orange-500 hover:bg-orange-50 transition-all cursor-pointer group mb-2 md:mb-3"
      >
        <span className="font-mono font-bold text-orange-600 text-xs md:text-lg tracking-wider truncate">
          {couponCode}
        </span>
        {copied ? (
          <Check className="h-4 w-4 md:h-5 md:w-5 text-green-500 flex-shrink-0" />
        ) : (
          <Copy className="h-4 w-4 md:h-5 md:w-5 text-orange-400 flex-shrink-0 group-hover:text-orange-600" />
        )}
      </button>

      {/* Usage Progress */}
      <div className="flex items-center justify-between text-[10px] md:text-xs text-gray-500 mb-1">
        <span>Đang cập nhật</span>
        <span>{usagePercent}% đã dùng</span>
      </div>
      <div className="h-1 md:h-1.5 bg-white rounded-full overflow-hidden">
        <div 
          className="h-full rounded-full bg-gradient-to-r from-orange-400 to-red-500 transition-all"
          style={{ width: `${usagePercent}%` }}
        />
      </div>
    </div>
  );
}
