import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PropertyCard } from '../property-card';

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} data-testid="property-card-image" />
  ),
}));

describe('PropertyCard', () => {
  const baseProps = {
    href: '/merchants/123',
    image: { src: '/test.jpg', alt: 'Test merchant' },
    title: 'Shopee Mall',
  };

  describe('rendering', () => {
    it('renders title and link', () => {
      render(<PropertyCard {...baseProps} />);
      expect(screen.getByRole('link')).toHaveAttribute('href', '/merchants/123');
      expect(screen.getByRole('heading', { name: 'Shopee Mall' })).toBeInTheDocument();
    });

    it('renders image with correct alt text', () => {
      render(<PropertyCard {...baseProps} />);
      expect(screen.getByAltText('Test merchant')).toBeInTheDocument();
    });

    it('renders meta lines when provided', () => {
      render(<PropertyCard {...baseProps} metaLines={['Thời trang', 'Hà Nội']} />);
      expect(screen.getByText('Thời trang')).toBeInTheDocument();
      expect(screen.getByText('Hà Nội')).toBeInTheDocument();
    });

    it('renders rating when provided', () => {
      render(<PropertyCard {...baseProps} rating={{ value: 4.85, count: 120 }} />);
      expect(screen.getByText('4.85')).toBeInTheDocument();
      expect(screen.getByText('(120)')).toBeInTheDocument();
    });

    it('renders price line when provided', () => {
      render(
        <PropertyCard
          {...baseProps}
          priceLine={{ primary: '8% hạt gạo', secondary: '≤ 60.000/đơn' }}
        />,
      );
      expect(screen.getByText('8% hạt gạo')).toBeInTheDocument();
      expect(screen.getByText('≤ 60.000/đơn')).toBeInTheDocument();
    });
  });

  describe('badge', () => {
    it('renders badge when provided', () => {
      render(<PropertyCard {...baseProps} badge={{ label: 'HOT', variant: 'hot' }} />);
      expect(screen.getByText('HOT')).toBeInTheDocument();
    });

    it('badge is positioned absolute top-left', () => {
      render(<PropertyCard {...baseProps} badge={{ label: 'Bán chạy', variant: 'guestFav' }} />);
      const badge = screen.getByText('Bán chạy');
      expect(badge.closest('[class*="absolute"]')).not.toBeNull();
    });
  });

  describe('save/heart button', () => {
    it('renders heart button when onSaveToggle provided', () => {
      const onSave = vi.fn();
      render(<PropertyCard {...baseProps} onSaveToggle={onSave} />);
      expect(screen.getByLabelText('Lưu')).toBeInTheDocument();
    });

    it('shows "Bỏ lưu" aria-label when saved=true', () => {
      render(<PropertyCard {...baseProps} saved={true} onSaveToggle={vi.fn()} />);
      expect(screen.getByLabelText('Bỏ lưu')).toBeInTheDocument();
    });

    it('calls onSaveToggle with toggled value on click', () => {
      const onSave = vi.fn();
      render(<PropertyCard {...baseProps} saved={false} onSaveToggle={onSave} />);
      fireEvent.click(screen.getByLabelText('Lưu'));
      expect(onSave).toHaveBeenCalledWith(true);
    });
  });

  describe('aspect ratio', () => {
    it('defaults to aspect-square', () => {
      const { container } = render(<PropertyCard {...baseProps} />);
      const imageWrapper = container.querySelector('[class*="aspect-square"]');
      expect(imageWrapper).not.toBeNull();
    });

    it('renders aspect-[4/5] when aspectRatio="4:5"', () => {
      const { container } = render(<PropertyCard {...baseProps} aspectRatio="4:5" />);
      const imageWrapper = container.querySelector('[class*="aspect-"]');
      expect(imageWrapper?.className).toContain('aspect-[4/5]');
    });
  });

  describe('responsive classes', () => {
    it('image plate has rounded-md class', () => {
      const { container } = render(<PropertyCard {...baseProps} />);
      const imageWrapper = container.querySelector('[class*="rounded-md"]');
      expect(imageWrapper).not.toBeNull();
    });

    it('title has text-title-md and line-clamp-2', () => {
      render(<PropertyCard {...baseProps} />);
      const heading = screen.getByRole('heading', { name: 'Shopee Mall' });
      expect(heading.className).toContain('text-title-md');
      expect(heading.className).toContain('line-clamp-2');
    });
  });

  describe('accessibility', () => {
    it('heart button has aria-label for save state', () => {
      render(<PropertyCard {...baseProps} saved={false} onSaveToggle={vi.fn()} />);
      const btn = screen.getByLabelText('Lưu');
      expect(btn).toBeInTheDocument();
    });

    it('link wraps entire card for keyboard navigation', () => {
      render(<PropertyCard {...baseProps} />);
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', '/merchants/123');
    });

    it('has focus-visible ring classes', () => {
      render(<PropertyCard {...baseProps} />);
      const link = screen.getByRole('link');
      expect(link.className).toContain('focus-visible:ring-2');
      expect(link.className).toContain('focus-visible:ring-ink');
    });
  });
});
