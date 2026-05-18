import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { HostCard } from '../host-card';

describe('HostCard', () => {
  const baseProps = {
    name: 'Nguyễn Văn A',
  };

  describe('rendering', () => {
    it('renders name', () => {
      render(<HostCard {...baseProps} />);
      expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
    });

    it('renders avatar with fallback initial', () => {
      render(<HostCard {...baseProps} />);
      expect(screen.getByText('N')).toBeInTheDocument();
    });

    it('renders custom avatar fallback', () => {
      render(<HostCard {...baseProps} avatarFallback="VA" />);
      expect(screen.getByText('VA')).toBeInTheDocument();
    });

    it('renders badge when provided', () => {
      render(<HostCard {...baseProps} badge="Gold Partner" />);
      expect(screen.getByText('Gold Partner')).toBeInTheDocument();
    });

    it('renders stat when provided', () => {
      render(<HostCard {...baseProps} stat="Đã giới thiệu 50 người" />);
      expect(screen.getByText('Đã giới thiệu 50 người')).toBeInTheDocument();
    });

    it('renders description when provided', () => {
      render(<HostCard {...baseProps} description="Thành viên từ 2023" />);
      expect(screen.getByText('Thành viên từ 2023')).toBeInTheDocument();
    });
  });

  describe('CTA button', () => {
    it('renders CTA button with label', () => {
      const onCta = vi.fn();
      render(<HostCard {...baseProps} ctaLabel="Xem chi tiết" onCta={onCta} />);
      expect(screen.getByRole('button', { name: 'Xem chi tiết' })).toBeInTheDocument();
    });

    it('calls onCta when button clicked', () => {
      const onCta = vi.fn();
      render(<HostCard {...baseProps} ctaLabel="Giới thiệu" onCta={onCta} />);
      fireEvent.click(screen.getByRole('button', { name: 'Giới thiệu' }));
      expect(onCta).toHaveBeenCalled();
    });

    it('renders CTA as link when ctaHref provided', () => {
      render(<HostCard {...baseProps} ctaLabel="Xem profile" ctaHref="/profile/123" />);
      const link = screen.getByRole('link', { name: 'Xem profile' });
      expect(link).toHaveAttribute('href', '/profile/123');
    });

    it('does not render CTA when ctaLabel not provided', () => {
      render(<HostCard {...baseProps} />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
  });

  describe('styling', () => {
    it('has rounded-md border-hairline shadow-card classes', () => {
      const { container } = render(<HostCard {...baseProps} />);
      const card = container.firstElementChild;
      expect(card?.className).toContain('rounded-md');
      expect(card?.className).toContain('border-hairline');
      expect(card?.className).toContain('shadow-card');
    });

    it('has bg-canvas and p-6', () => {
      const { container } = render(<HostCard {...baseProps} />);
      const card = container.firstElementChild;
      expect(card?.className).toContain('bg-canvas');
      expect(card?.className).toContain('p-6');
    });

    it('is centered text layout', () => {
      const { container } = render(<HostCard {...baseProps} />);
      const card = container.firstElementChild;
      expect(card?.className).toContain('text-center');
      expect(card?.className).toContain('items-center');
    });
  });
});
