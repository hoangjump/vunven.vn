'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import { Badge } from './badge';
import { IconButton } from './icon-button';
import { cn } from '@/lib/utils';

/**
 * PropertyCard — Airbnb-style photo-first card.
 *
 * Generic shell used for merchant / deal / coupon / reward cards.
 *
 * Layout:
 *  - <Link> wrapper
 *  - Image plate aspect-square (default) or 4:5, rounded-md, bg-surface-soft
 *  - Optional Badge floating top-3 left-3
 *  - Optional heart IconButton floating top-3 right-3
 *  - Meta block beneath: title (text-title-md line-clamp-2), meta lines (body-sm muted), price line
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.7
 */

export interface PropertyCardBadge {
  label: string;
  variant?: 'hot' | 'guestFav' | 'neutral' | 'success' | 'pending' | 'error';
}

export interface PropertyCardImage {
  src: string;
  alt: string;
}

export interface PropertyCardProps {
  href: string;
  image: PropertyCardImage;
  /** Optional carousel — first image used for primary slot. */
  images?: PropertyCardImage[];
  badge?: PropertyCardBadge;
  title: string;
  /** Meta lines beneath title (body-sm muted, max 2 lines recommended). */
  metaLines?: string[];
  /** Rating display: "★ 4.8 (120)". */
  rating?: { value: number; count?: number };
  /** Price line: e.g. { primary: "8% hạt gạo", secondary: "≤ 60.000/đơn" }. */
  priceLine?: { primary: string; secondary?: string };
  saved?: boolean;
  onSaveToggle?: (next: boolean) => void;
  aspectRatio?: 'square' | '4:5';
  /** First-row priority hint for next/image. */
  priority?: boolean;
  className?: string;
  /** Optional override for Image sizes attribute. */
  imageSizes?: string;
  /** Logo mode: renders image centered/contained on surface-soft bg instead of fill. Use for merchant logos. */
  logoMode?: boolean;
}

const aspectClass = {
  square: 'aspect-square',
  '4:5': 'aspect-[4/5]',
} as const;

export const PropertyCard = React.forwardRef<HTMLAnchorElement, PropertyCardProps>(
  (
    {
      href,
      image,
      images,
      badge,
      title,
      metaLines,
      rating,
      priceLine,
      saved = false,
      onSaveToggle,
      aspectRatio = 'square',
      priority = false,
      className,
      imageSizes = '(max-width: 744px) 100vw, (max-width: 1128px) 50vw, 25vw',
      logoMode = false,
    },
    ref,
  ) => {
    const handleSaveClick = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSaveToggle?.(!saved);
    };

    return (
      <Link
        ref={ref}
        href={href}
        className={cn(
          'group flex flex-col gap-3 outline-none hover-lift',
          'focus-visible:ring-2 focus-visible:ring-ink rounded-md',
          className,
        )}
      >
        <div
          className={cn(
            'relative overflow-hidden rounded-md bg-surface-soft',
            aspectClass[aspectRatio],
          )}
        >
          {logoMode ? (
            <div className="absolute inset-0 flex items-center justify-center p-8 transition-colors duration-200 group-hover:bg-surface-strong">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes={imageSizes}
                className="object-contain p-8"
                priority={priority}
              />
            </div>
          ) : (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes={imageSizes}
              className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              priority={priority}
            />
          )}

          {badge && (
            <Badge
              variant={badge.variant ?? 'guestFav'}
              size="sm"
              className="absolute top-3 left-3"
            >
              {badge.label}
            </Badge>
          )}

          {onSaveToggle && (
            <IconButton
              variant={saved ? 'circle' : 'outline'}
              size="md"
              active={saved}
              onClick={handleSaveClick}
              aria-label={saved ? 'Bỏ lưu' : 'Lưu'}
              className="absolute top-3 right-3"
              type="button"
            >
              <Heart className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden />
            </IconButton>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-title-md text-ink line-clamp-2">{title}</h3>
          {metaLines?.map((line, i) => (
            <p key={i} className="text-body-sm text-vv-textMuted line-clamp-1">
              {line}
            </p>
          ))}
          {rating && (
            <p className="text-body-sm text-ink">
              <span aria-hidden>★ </span>
              <span className="font-semibold">{rating.value.toFixed(2)}</span>
              {rating.count != null && (
                <span className="ml-1 text-vv-textMuted">({rating.count})</span>
              )}
            </p>
          )}
          {priceLine && (
            <p className="text-body-sm text-ink">
              <span className="font-semibold">{priceLine.primary}</span>
              {priceLine.secondary && (
                <span className="ml-1 text-vv-textMuted">{priceLine.secondary}</span>
              )}
            </p>
          )}
        </div>
      </Link>
    );
  },
);
PropertyCard.displayName = 'PropertyCard';
