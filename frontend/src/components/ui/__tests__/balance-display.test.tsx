import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { BalanceDisplay } from '../balance-display';

describe('BalanceDisplay', () => {
  describe('rendering', () => {
    it('renders formatted amount with vi-VN locale', () => {
      render(<BalanceDisplay amount={1234567} />);
      // vi-VN locale formats with dots: 1.234.567
      expect(screen.getByText('1.234.567')).toBeInTheDocument();
    });

    it('renders default unit "hạt gạo"', () => {
      render(<BalanceDisplay amount={100} />);
      expect(screen.getByText('hạt gạo')).toBeInTheDocument();
    });

    it('renders custom unit when provided', () => {
      render(<BalanceDisplay amount={100} unit="điểm" />);
      expect(screen.getByText('điểm')).toBeInTheDocument();
    });

    it('renders zero amount', () => {
      render(<BalanceDisplay amount={0} />);
      expect(screen.getByText('0')).toBeInTheDocument();
    });
  });

  describe('pending amount', () => {
    it('renders pending amount when > 0', () => {
      render(<BalanceDisplay amount={5000} pendingAmount={200} />);
      expect(screen.getByText('+200 đang chờ duyệt')).toBeInTheDocument();
    });

    it('does not render pending line when pendingAmount is 0', () => {
      render(<BalanceDisplay amount={5000} pendingAmount={0} />);
      expect(screen.queryByText(/đang chờ duyệt/)).not.toBeInTheDocument();
    });

    it('does not render pending line when pendingAmount is undefined', () => {
      render(<BalanceDisplay amount={5000} />);
      expect(screen.queryByText(/đang chờ duyệt/)).not.toBeInTheDocument();
    });
  });

  describe('total earned', () => {
    it('renders total earned when > 0', () => {
      render(<BalanceDisplay amount={5000} totalEarned={50000} />);
      expect(screen.getByText(/Đã tích 50.000 hạt gạo từ trước đến nay/)).toBeInTheDocument();
    });

    it('does not render total earned when 0', () => {
      render(<BalanceDisplay amount={5000} totalEarned={0} />);
      expect(screen.queryByText(/Đã tích/)).not.toBeInTheDocument();
    });
  });

  describe('subLine', () => {
    it('renders subLine instead of pending/total when provided', () => {
      render(
        <BalanceDisplay
          amount={5000}
          pendingAmount={200}
          totalEarned={10000}
          subLine={<span>Custom sub line</span>}
        />,
      );
      expect(screen.getByText('Custom sub line')).toBeInTheDocument();
      expect(screen.queryByText(/đang chờ duyệt/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Đã tích/)).not.toBeInTheDocument();
    });
  });

  describe('typography classes (no gradient)', () => {
    it('amount uses text-rating-display text-ink tabular-nums', () => {
      render(<BalanceDisplay amount={1000} />);
      const amountEl = screen.getByLabelText('1.000 hạt gạo');
      expect(amountEl.className).toContain('text-rating-display');
      expect(amountEl.className).toContain('text-ink');
      expect(amountEl.className).toContain('tabular-nums');
    });

    it('container has py-section for generous spacing', () => {
      const { container } = render(<BalanceDisplay amount={1000} />);
      const wrapper = container.firstElementChild;
      expect(wrapper?.className).toContain('py-section');
    });

    it('does not use gradient background (replaces .vv-rewards-balance-card)', () => {
      const { container } = render(<BalanceDisplay amount={1000} />);
      const wrapper = container.firstElementChild;
      expect(wrapper?.className).not.toContain('gradient');
      expect(wrapper?.className).not.toContain('vv-rewards');
    });
  });

  describe('accessibility', () => {
    it('amount has aria-label with formatted value and unit', () => {
      render(<BalanceDisplay amount={2500} unit="hạt gạo" />);
      expect(screen.getByLabelText('2.500 hạt gạo')).toBeInTheDocument();
    });
  });
});
