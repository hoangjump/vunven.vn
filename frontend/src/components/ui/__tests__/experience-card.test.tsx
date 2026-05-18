import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ExperienceCard } from '../experience-card';

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => (
    <img src={src} alt={alt} data-testid="experience-card-image" />
  ),
}));

describe('ExperienceCard', () => {
  const baseProps = {
    href: '/campaigns/summer',
    image: { src: '/campaign.jpg', alt: 'Summer campaign' },
    title: 'Mùa hè sôi động',
  };

  describe('rendering', () => {
    it('renders title and link', () => {
      render(<ExperienceCard {...baseProps} />);
      expect(screen.getByRole('link')).toHaveAttribute('href', '/campaigns/summer');
      expect(screen.getByRole('heading', { name: 'Mùa hè sôi động' })).toBeInTheDocument();
    });

    it('renders image with correct alt text', () => {
      render(<ExperienceCard {...baseProps} />);
      expect(screen.getByAltText('Summer campaign')).toBeInTheDocument();
    });

    it('title has text-title-md and line-clamp-1', () => {
      render(<ExperienceCard {...baseProps} />);
      const heading = screen.getByRole('heading', { name: 'Mùa hè sôi động' });
      expect(heading.className).toContain('text-title-md');
      expect(heading.className).toContain('line-clamp-1');
    });
  });

  describe('aspect ratio 4:5', () => {
    it('image container has aspect-[4/5] class', () => {
      const { container } = render(<ExperienceCard {...baseProps} />);
      const imageWrapper = container.querySelector('[class*="aspect-[4/5]"]');
      expect(imageWrapper).not.toBeNull();
    });
  });

  describe('NewTag', () => {
    it('renders NewTag when isNew=true', () => {
      render(<ExperienceCard {...baseProps} isNew={true} />);
      expect(screen.getByText('MỚI')).toBeInTheDocument();
    });

    it('does not render NewTag when isNew is false/undefined', () => {
      render(<ExperienceCard {...baseProps} />);
      expect(screen.queryByText('MỚI')).not.toBeInTheDocument();
    });
  });

  describe('save/heart button', () => {
    it('renders heart button when onSaveToggle provided', () => {
      render(<ExperienceCard {...baseProps} onSaveToggle={vi.fn()} />);
      expect(screen.getByLabelText('Lưu')).toBeInTheDocument();
    });

    it('shows "Bỏ lưu" when saved=true', () => {
      render(<ExperienceCard {...baseProps} saved={true} onSaveToggle={vi.fn()} />);
      expect(screen.getByLabelText('Bỏ lưu')).toBeInTheDocument();
    });

    it('calls onSaveToggle with toggled value on click', () => {
      const onSave = vi.fn();
      render(<ExperienceCard {...baseProps} saved={false} onSaveToggle={onSave} />);
      fireEvent.click(screen.getByLabelText('Lưu'));
      expect(onSave).toHaveBeenCalledWith(true);
    });

    it('does not render heart button when onSaveToggle not provided', () => {
      render(<ExperienceCard {...baseProps} />);
      expect(screen.queryByLabelText('Lưu')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('link wraps entire card', () => {
      render(<ExperienceCard {...baseProps} />);
      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', '/campaigns/summer');
    });

    it('has focus-visible ring classes', () => {
      render(<ExperienceCard {...baseProps} />);
      const link = screen.getByRole('link');
      expect(link.className).toContain('focus-visible:ring-2');
      expect(link.className).toContain('focus-visible:ring-ink');
    });

    it('heart button has aria-label', () => {
      render(<ExperienceCard {...baseProps} saved={false} onSaveToggle={vi.fn()} />);
      expect(screen.getByLabelText('Lưu')).toBeInTheDocument();
    });
  });
});
