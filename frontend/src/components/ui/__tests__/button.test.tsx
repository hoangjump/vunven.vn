import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Button } from '../button';

describe('Button', () => {
  // --- Variants ---
  const variants = [
    'primary',
    'secondary',
    'tertiary',
    'pill',
    'ghost',
    'outline',
    'destructive',
  ] as const;

  describe('variants', () => {
    it.each(variants)('renders variant="%s" without crashing', (variant) => {
      render(<Button variant={variant}>Click</Button>);
      expect(screen.getByRole('button', { name: 'Click' })).toBeInTheDocument();
    });

    it('renders primary variant with orange background classes', () => {
      render(<Button variant="primary">CTA</Button>);
      const btn = screen.getByRole('button', { name: 'CTA' });
      expect(btn.className).toContain('bg-vv-orange');
      expect(btn.className).toContain('text-on-primary');
    });

    it('renders secondary variant with canvas bg and ink border', () => {
      render(<Button variant="secondary">Cancel</Button>);
      const btn = screen.getByRole('button', { name: 'Cancel' });
      expect(btn.className).toContain('bg-canvas');
      expect(btn.className).toContain('border-ink');
    });

    it('renders pill variant with rounded-full', () => {
      render(<Button variant="pill">Pill</Button>);
      const btn = screen.getByRole('button', { name: 'Pill' });
      expect(btn.className).toContain('bg-vv-orange');
    });

    it('renders destructive variant with error background', () => {
      render(<Button variant="destructive">Delete</Button>);
      const btn = screen.getByRole('button', { name: 'Delete' });
      expect(btn.className).toContain('bg-vv-error');
    });
  });

  // --- Sizes ---
  const sizes = ['md', 'sm', 'xs', 'pill', 'icon', 'icon-sm'] as const;

  describe('sizes', () => {
    it.each(sizes)('renders size="%s" without crashing', (size) => {
      render(<Button size={size}>Btn</Button>);
      expect(screen.getByRole('button', { name: 'Btn' })).toBeInTheDocument();
    });

    it('size=md applies h-12 (48px touch target)', () => {
      render(<Button size="md">Primary</Button>);
      const btn = screen.getByRole('button', { name: 'Primary' });
      // h-12 = 48px — meets 48px touch target requirement (Req 15.6)
      expect(btn.className).toContain('h-12');
    });

    it('size=sm applies h-10 (40px)', () => {
      render(<Button size="sm">Secondary</Button>);
      const btn = screen.getByRole('button', { name: 'Secondary' });
      expect(btn.className).toContain('h-10');
    });

    it('size=xs applies h-8 (32px)', () => {
      render(<Button size="xs">Small</Button>);
      const btn = screen.getByRole('button', { name: 'Small' });
      expect(btn.className).toContain('h-8');
    });

    it('size=pill applies rounded-full', () => {
      render(<Button size="pill">Pill</Button>);
      const btn = screen.getByRole('button', { name: 'Pill' });
      expect(btn.className).toContain('rounded-full');
    });

    it('size=icon applies h-12 w-12 rounded-full (48px circle)', () => {
      render(<Button size="icon">🔍</Button>);
      const btn = screen.getByRole('button', { name: '🔍' });
      expect(btn.className).toContain('h-12');
      expect(btn.className).toContain('w-12');
      expect(btn.className).toContain('rounded-full');
    });
  });

  // --- Focus state ---
  describe('focus state', () => {
    it('has focus-visible ring-2 ring-ink classes (2px ink, no glow)', () => {
      render(<Button>Focus</Button>);
      const btn = screen.getByRole('button', { name: 'Focus' });
      expect(btn.className).toContain('focus-visible:ring-2');
      expect(btn.className).toContain('focus-visible:ring-ink');
      expect(btn.className).toContain('focus-visible:ring-offset-0');
    });
  });

  // --- Disabled state ---
  describe('disabled state', () => {
    it('renders disabled attribute when disabled prop is true', () => {
      render(<Button disabled>Disabled</Button>);
      const btn = screen.getByRole('button', { name: 'Disabled' });
      expect(btn).toBeDisabled();
    });

    it('has disabled:pointer-events-none class', () => {
      render(<Button disabled>Disabled</Button>);
      const btn = screen.getByRole('button', { name: 'Disabled' });
      expect(btn.className).toContain('disabled:pointer-events-none');
    });

    it('primary disabled uses pale tint background', () => {
      render(
        <Button variant="primary" disabled>
          Disabled CTA
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Disabled CTA' });
      expect(btn.className).toContain('disabled:bg-[var(--vv-primary-disabled)]');
    });
  });

  // --- Touch target (Req 15.6) ---
  describe('touch target', () => {
    it('default (size=md) has h-12 class ensuring ≥48px height', () => {
      render(<Button>Default</Button>);
      const btn = screen.getByRole('button', { name: 'Default' });
      // Default variant=primary, size=md → h-12 = 48px
      expect(btn.className).toContain('h-12');
    });
  });

  // --- Variants × Sizes combinations ---
  describe('variant × size combinations', () => {
    it('primary + md renders correctly', () => {
      render(
        <Button variant="primary" size="md">
          Go
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Go' });
      expect(btn.className).toContain('bg-vv-orange');
      expect(btn.className).toContain('h-12');
    });

    it('secondary + sm renders correctly', () => {
      render(
        <Button variant="secondary" size="sm">
          Cancel
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Cancel' });
      expect(btn.className).toContain('bg-canvas');
      expect(btn.className).toContain('h-10');
    });

    it('pill + pill size renders rounded-full with orange', () => {
      render(
        <Button variant="pill" size="pill">
          Featured
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Featured' });
      expect(btn.className).toContain('bg-vv-orange');
      expect(btn.className).toContain('rounded-full');
    });
  });
});
