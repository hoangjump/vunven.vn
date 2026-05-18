'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import { NewTag } from './new-tag';
import { IconButton } from './icon-button';
import { cn } from '@/lib/utils';

/**
 * ExperienceCard — Adapted from Airbnb experience-card.
 *
 * Aspect 4:5 photo card, NewTag top-left optional, heart top-right,
 * single-line title beneath. Use for campaign/event listings.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 ExperienceCard
 */
export interface ExperienceCardProps {
  href: string;
  image: { src: string; alt: string };
  title: string;
  isNew?: boolean;
  saved?: boolean;
  onSaveToggle?: (next: boolean) => void;
  className?: string;
  priority?: boolean;
}

export const ExperienceCard = React.forwardRef<HTMLAnchorElement, ExperienceCardProps>(
  ({ href, image, title, isNew, saved = false, onSaveToggle, className, priority }, ref) => {
    const handleSaveClick = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSaveToggle?.(!saved);
    };

    return (
      <Link
        ref={ref}
        href={href}
        className={cn('group flex flex-col gap-3 outline-none rounded-md focus-visible:ring-2 focus-visible:ring-ink', className)}
      >
        <div className="relative overflow-hidden rounded-md aspect-[4/5] bg-surface-soft">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(max-width: 744px) 100vw, (max-width: 1128px) 50vw, 25vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            priority={priority}
          />
          {isNew && <NewTag className="absolute top-3 left-3" />}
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
        <h3 className="text-title-md text-ink line-clamp-1">{title}</h3>
      </Link>
    );
  },
);
ExperienceCard.displayName = 'ExperienceCard';
