'use client';

import * as React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Button } from './button';
import { cn } from '@/lib/utils';

/**
 * ReviewsCard — Adapted from Airbnb reviews-card pattern.
 *
 * 2-column grid of review excerpts (mobile single column).
 * Each cell: author row + 3-line excerpt + "Show more" tertiary link.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 ReviewsCard
 */

export interface ReviewItem {
  id: string;
  author: string;
  avatarSrc?: string;
  date: string;
  excerpt: string;
  full?: string;
}

export interface ReviewsCardProps {
  reviews: ReviewItem[];
  className?: string;
}

const ReviewCell = ({ review }: { review: ReviewItem }) => {
  const [expanded, setExpanded] = React.useState(false);
  const hasMore = !!review.full && review.full.length > review.excerpt.length;
  const text = expanded && review.full ? review.full : review.excerpt;
  return (
    <article className="space-y-3">
      <header className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          {review.avatarSrc && <AvatarImage src={review.avatarSrc} alt={review.author} />}
          <AvatarFallback className="bg-surface-strong text-ink text-body-sm">
            {review.author.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-body-md text-ink truncate">{review.author}</p>
          <p className="text-body-sm text-vv-textMuted">{review.date}</p>
        </div>
      </header>
      <p className={cn('text-body-md text-body', !expanded && 'line-clamp-3')}>{text}</p>
      {hasMore && (
        <Button
          variant="tertiary"
          size="sm"
          className="px-0"
          onClick={() => setExpanded(v => !v)}
        >
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </Button>
      )}
    </article>
  );
};

export const ReviewsCard = React.forwardRef<HTMLDivElement, ReviewsCardProps>(
  ({ reviews, className }, ref) => (
    <div
      ref={ref}
      className={cn('grid grid-cols-1 gap-x-12 gap-y-8 tablet:grid-cols-2', className)}
    >
      {reviews.map(r => (
        <ReviewCell key={r.id} review={r} />
      ))}
    </div>
  ),
);
ReviewsCard.displayName = 'ReviewsCard';
