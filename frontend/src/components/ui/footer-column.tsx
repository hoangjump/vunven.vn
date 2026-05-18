import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * FooterColumn — Airbnb-style 3-column footer cell.
 *
 * Spec: title-sm head + body-sm link rows.
 *
 * See .kiro/specs/airbnb-style-redesign/design.md §3.3 Footer
 */
export interface FooterColumnProps {
  title: string;
  links: { label: string; href: string; external?: boolean }[];
  className?: string;
}

export const FooterColumn = ({ title, links, className }: FooterColumnProps) => (
  <div className={cn('flex flex-col gap-4', className)}>
    <h3 className="text-title-sm text-ink">{title}</h3>
    <ul className="flex flex-col gap-3">
      {links.map(link => (
        <li key={link.href + link.label}>
          {link.external ? (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-body-sm text-vv-textMuted transition-colors hover:text-ink"
            >
              {link.label}
            </a>
          ) : (
            <Link
              href={link.href}
              className="text-body-sm text-vv-textMuted transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  </div>
);
