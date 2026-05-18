import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ReviewsCard } from '../reviews-card';

describe('ReviewsCard', () => {
  const mockReviews = [
    {
      id: '1',
      author: 'Trần Minh',
      date: '2 ngày trước',
      excerpt: 'Dịch vụ rất tốt, giao hàng nhanh.',
      full: 'Dịch vụ rất tốt, giao hàng nhanh. Sản phẩm chất lượng cao, đóng gói cẩn thận. Sẽ mua lại.',
    },
    {
      id: '2',
      author: 'Lê Hoa',
      avatarSrc: '/avatar.jpg',
      date: '1 tuần trước',
      excerpt: 'Hạt gạo về nhanh, rất hài lòng.',
    },
  ];

  describe('rendering', () => {
    it('renders all review authors', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      expect(screen.getByText('Trần Minh')).toBeInTheDocument();
      expect(screen.getByText('Lê Hoa')).toBeInTheDocument();
    });

    it('renders review dates', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      expect(screen.getByText('2 ngày trước')).toBeInTheDocument();
      expect(screen.getByText('1 tuần trước')).toBeInTheDocument();
    });

    it('renders review excerpts', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      expect(screen.getByText('Dịch vụ rất tốt, giao hàng nhanh.')).toBeInTheDocument();
      expect(screen.getByText('Hạt gạo về nhanh, rất hài lòng.')).toBeInTheDocument();
    });

    it('renders avatar fallback initial when no avatarSrc', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      expect(screen.getByText('T')).toBeInTheDocument(); // Trần Minh → T
    });
  });

  describe('expand/collapse', () => {
    it('shows "Xem thêm" button when review has full text', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      expect(screen.getByRole('button', { name: 'Xem thêm' })).toBeInTheDocument();
    });

    it('does not show "Xem thêm" when review has no full text', () => {
      render(<ReviewsCard reviews={[mockReviews[1]]} />);
      expect(screen.queryByRole('button', { name: 'Xem thêm' })).not.toBeInTheDocument();
    });

    it('expands to full text on click', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      fireEvent.click(screen.getByRole('button', { name: 'Xem thêm' }));
      expect(screen.getByText(/Sẽ mua lại/)).toBeInTheDocument();
    });

    it('shows "Thu gọn" after expanding', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      fireEvent.click(screen.getByRole('button', { name: 'Xem thêm' }));
      expect(screen.getByRole('button', { name: 'Thu gọn' })).toBeInTheDocument();
    });

    it('collapses back to excerpt on second click', () => {
      render(<ReviewsCard reviews={mockReviews} />);
      fireEvent.click(screen.getByRole('button', { name: 'Xem thêm' }));
      fireEvent.click(screen.getByRole('button', { name: 'Thu gọn' }));
      expect(screen.getByRole('button', { name: 'Xem thêm' })).toBeInTheDocument();
    });
  });

  describe('responsive grid', () => {
    it('has grid layout with tablet:grid-cols-2', () => {
      const { container } = render(<ReviewsCard reviews={mockReviews} />);
      const grid = container.firstElementChild;
      expect(grid?.className).toContain('grid');
      expect(grid?.className).toContain('grid-cols-1');
      expect(grid?.className).toContain('tablet:grid-cols-2');
    });
  });

  describe('empty state', () => {
    it('renders empty grid when no reviews', () => {
      const { container } = render(<ReviewsCard reviews={[]} />);
      const grid = container.firstElementChild;
      expect(grid?.children.length).toBe(0);
    });
  });
});
