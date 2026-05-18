import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ReservationCard } from '../reservation-card';

describe('ReservationCard', () => {
  const baseProps = {
    priceLine: { value: '100.000 ₫', sub: '= 4.500 hạt gạo' },
    ctaLabel: 'Rút hạt gạo',
    onCta: vi.fn(),
  };

  describe('desktop rendering', () => {
    it('renders price value', () => {
      render(<ReservationCard {...baseProps} />);
      // Both desktop and mobile render the price
      const prices = screen.getAllByText('100.000 ₫');
      expect(prices.length).toBeGreaterThan(0);
    });

    it('renders price sub-line', () => {
      render(<ReservationCard {...baseProps} />);
      const subs = screen.getAllByText('= 4.500 hạt gạo');
      expect(subs.length).toBeGreaterThan(0);
    });

    it('renders CTA button with label', () => {
      render(<ReservationCard {...baseProps} />);
      const buttons = screen.getAllByRole('button', { name: 'Rút hạt gạo' });
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('calls onCta when CTA clicked', () => {
      const onCta = vi.fn();
      render(<ReservationCard {...baseProps} onCta={onCta} />);
      const buttons = screen.getAllByRole('button', { name: 'Rút hạt gạo' });
      fireEvent.click(buttons[0]);
      expect(onCta).toHaveBeenCalled();
    });

    it('disables CTA when ctaDisabled=true', () => {
      render(<ReservationCard {...baseProps} ctaDisabled={true} />);
      const buttons = screen.getAllByRole('button', { name: 'Rút hạt gạo' });
      buttons.forEach((btn) => {
        expect(btn).toBeDisabled();
      });
    });
  });

  describe('fee breakdown', () => {
    it('renders fee breakdown rows', () => {
      render(
        <ReservationCard
          {...baseProps}
          feeBreakdown={[
            { label: 'Phí rút', value: '0 ₫' },
            { label: 'Thuế', value: '10.000 ₫' },
          ]}
        />,
      );
      expect(screen.getByText('Phí rút')).toBeInTheDocument();
      expect(screen.getByText('0 ₫')).toBeInTheDocument();
      expect(screen.getByText('Thuế')).toBeInTheDocument();
      expect(screen.getByText('10.000 ₫')).toBeInTheDocument();
    });

    it('does not render fee section when feeBreakdown is empty', () => {
      const { container } = render(<ReservationCard {...baseProps} feeBreakdown={[]} />);
      expect(container.querySelector('ul')).not.toBeInTheDocument();
    });
  });

  describe('responsive layout', () => {
    it('desktop aside has sticky top-24 class', () => {
      const { container } = render(<ReservationCard {...baseProps} />);
      const aside = container.querySelector('aside');
      expect(aside?.className).toContain('sticky');
      expect(aside?.className).toContain('top-24');
    });

    it('desktop aside has shadow-card and border-hairline', () => {
      const { container } = render(<ReservationCard {...baseProps} />);
      const aside = container.querySelector('aside');
      expect(aside?.className).toContain('shadow-card');
      expect(aside?.className).toContain('border-hairline');
    });

    it('mobile bar has fixed bottom-0 inset-x-0 z-40', () => {
      const { container } = render(<ReservationCard {...baseProps} />);
      const mobileBar = container.querySelector('[class*="fixed"]');
      expect(mobileBar?.className).toContain('bottom-0');
      expect(mobileBar?.className).toContain('inset-x-0');
      expect(mobileBar?.className).toContain('z-40');
    });

    it('mobile bar has border-t border-hairline', () => {
      const { container } = render(<ReservationCard {...baseProps} />);
      const mobileBar = container.querySelector('[class*="fixed"]');
      expect(mobileBar?.className).toContain('border-t');
      expect(mobileBar?.className).toContain('border-hairline');
    });
  });

  describe('mode prop', () => {
    it('mode="desktop-only" hides mobile bar', () => {
      const { container } = render(<ReservationCard {...baseProps} mode="desktop-only" />);
      expect(container.querySelector('aside')).not.toBeNull();
      expect(container.querySelector('[class*="fixed"]')).toBeNull();
    });

    it('mode="mobile-only" hides desktop aside', () => {
      const { container } = render(<ReservationCard {...baseProps} mode="mobile-only" />);
      expect(container.querySelector('aside')).toBeNull();
      expect(container.querySelector('[class*="fixed"]')).not.toBeNull();
    });

    it('mode="responsive" renders both', () => {
      const { container } = render(<ReservationCard {...baseProps} mode="responsive" />);
      expect(container.querySelector('aside')).not.toBeNull();
      expect(container.querySelector('[class*="fixed"]')).not.toBeNull();
    });
  });

  describe('fields slot', () => {
    it('renders fields content between price and CTA', () => {
      render(
        <ReservationCard
          {...baseProps}
          fields={<input data-testid="amount-input" />}
        />,
      );
      expect(screen.getByTestId('amount-input')).toBeInTheDocument();
    });
  });
});
