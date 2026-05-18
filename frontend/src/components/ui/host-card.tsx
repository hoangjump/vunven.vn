'use client';

import * as React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Badge } from './badge';
import { Button } from './button';
import { cn } from '@/lib/utils';

/**
 * HostCard — Adapted from Airbnb host-card.
 *
 * Used for referral profile, partner card, "About this merchant" host.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3.11
 */
export interface HostCardProps {
  avatarSrc?: string;
  avatarFallback?: string;
  name: string;
  badge?: string;
  stat?: string;
  description?: string;
  ctaLabel?: string;
  onCta?: () => void;
  ctaHref?: string;
  className?: string;
}

export const HostCard = React.forwardRef<HTMLDivElement, HostCardProps>(
  (
    {
      avatarSrc,
      avatarFallback,
      name,
      badge,
      stat,
      description,
      ctaLabel,
      onCta,
      ctaHref,
      className,
    },
    ref,
  ) => (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center gap-3 rounded-md border border-hairline bg-canvas p-6 text-center shadow-card',
        className,
      )}
    >
      <Avatar className="h-16 w-16">
        {avatarSrc && <AvatarImage src={avatarSrc} alt={name} />}
        <AvatarFallback className="bg-surface-strong text-ink">
          {avatarFallback ?? name.charAt(0)}
        </AvatarFallback>
      </Avatar>

      <div className="space-y-1">
        <p className="text-title-md text-ink">{name}</p>
        {badge && <Badge variant="neutral" size="sm" className="mx-auto">{badge}</Badge>}
        {stat && <p className="text-body-sm text-vv-textMuted">{stat}</p>}
      </div>

      {description && <p className="text-body-sm text-body line-clamp-3">{description}</p>}

      {ctaLabel && (
        ctaHref ? (
          <Button variant="secondary" size="sm" asChild className="w-full">
            <a href={ctaHref}>{ctaLabel}</a>
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={onCta} className="w-full">
            {ctaLabel}
          </Button>
        )
      )}
    </div>
  ),
);
HostCard.displayName = 'HostCard';
