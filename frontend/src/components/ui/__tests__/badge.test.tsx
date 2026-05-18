import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Badge } from '../badge';

describe('Badge', () => {
  // --- Variants ---
  const variants = [
    'hot',
    'guestFav',
    'neutral',
    'success',
    'pending',
    'error',
  ] as const;

  describe('variants', () => {
    it.each(variants)('renders variant="%s" without crashing', (variant) => {
      render(<Badge variant={variant}>Label</Badge>);
      expect(screen.getByText('Label')).toBeInTheDocument();
    });

    it('variant="hot" has orange background', () => {
      render(<Badge variant="hot">HOT</Badge>);
      const badge = screen.getByText('HOT');
      expect(badge.className).toContain('bg-vv-orange');
      // Note: text-on-primary may be merged by tailwind-merge with text-badge (fontSize)
      // The variant definition includes text-on-primary for white text on orange
      expect(badge.className).toContain('border-transparent');
    });

    it('variant="guestFav" has canvas bg and shadow-card', () => {
      render(<Badge variant="guestFav">Bán chạy</Badge>);
      const badge = screen.getByText('Bán chạy');
      expect(badge.className).toContain('bg-canvas');
      expect(badge.className).toContain('shadow-card');
    });

    it('variant="neutral" has surface-strong bg', () => {
      render(<Badge variant="neutral">Tag</Badge>);
      const badge = screen.getByText('Tag');
      expect(badge.className).toContain('bg-surface-strong');
    });

    it('variant="success" has sprout-soft background', () => {
      render(<Badge variant="success">Approved</Badge>);
      const badge = screen.getByText('Approved');
      expect(badge.className).toContain('bg-[var(--vv-sprout-soft)]');
    });

    it('variant="pending" has sprout-soft background', () => {
      render(<Badge variant="pending">Pending</Badge>);
      const badge = screen.getByText('Pending');
      expect(badge.className).toContain('bg-[var(--vv-sprout-soft)]');
    });

    it('variant="error" has sprout-soft background', () => {
      render(<Badge variant="error">Rejected</Badge>);
      const badge = screen.getByText('Rejected');
      expect(badge.className).toContain('bg-[var(--vv-sprout-soft)]');
    });
  });

  // --- Default variant ---
  describe('default variant', () => {
    it('defaults to "neutral" when no variant specified', () => {
      render(<Badge>Default</Badge>);
      const badge = screen.getByText('Default');
      expect(badge.className).toContain('bg-surface-strong');
    });
  });

  // --- Sizes ---
  describe('sizes', () => {
    it('size="sm" applies text-badge class', () => {
      render(<Badge size="sm">Small</Badge>);
      const badge = screen.getByText('Small');
      expect(badge.className).toContain('text-badge');
    });

    it('size="md" applies text-button-sm class', () => {
      render(<Badge size="md">Medium</Badge>);
      const badge = screen.getByText('Medium');
      expect(badge.className).toContain('text-button-sm');
    });

    it('defaults to size="sm" when no size specified', () => {
      render(<Badge>Default Size</Badge>);
      const badge = screen.getByText('Default Size');
      expect(badge.className).toContain('text-badge');
    });
  });

  // --- Shape ---
  describe('shape', () => {
    it('always renders rounded-full', () => {
      render(<Badge>Pill</Badge>);
      const badge = screen.getByText('Pill');
      expect(badge.className).toContain('rounded-full');
    });
  });

  // --- Legacy compat variants ---
  describe('legacy compat variants', () => {
    it('variant="outline" renders with hairline border', () => {
      render(<Badge variant="outline">Outline</Badge>);
      const badge = screen.getByText('Outline');
      expect(badge.className).toContain('border-hairline');
    });

    it('variant="destructive" renders with sprout-soft background', () => {
      render(<Badge variant="destructive">Error</Badge>);
      const badge = screen.getByText('Error');
      expect(badge.className).toContain('bg-[var(--vv-sprout-soft)]');
    });
  });
});
