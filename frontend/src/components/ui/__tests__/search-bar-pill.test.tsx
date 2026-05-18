import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SearchBarPill } from '../search-bar-pill';

describe('SearchBarPill', () => {
  const baseSegments = [
    { key: 'store', label: 'CỬA HÀNG', placeholder: 'Tìm cửa hàng...' },
    { key: 'category', label: 'DANH MỤC', placeholder: 'Chọn danh mục...' },
    { key: 'reward', label: 'HẠT GẠO', placeholder: 'Số hạt gạo...' },
  ];

  const baseProps = {
    segments: baseSegments,
    onSearch: vi.fn(),
  };

  describe('expanded (desktop) mode', () => {
    it('renders all segment labels', () => {
      render(<SearchBarPill {...baseProps} />);
      expect(screen.getByText('CỬA HÀNG')).toBeInTheDocument();
      expect(screen.getByText('DANH MỤC')).toBeInTheDocument();
      expect(screen.getByText('HẠT GẠO')).toBeInTheDocument();
    });

    it('renders input placeholders', () => {
      render(<SearchBarPill {...baseProps} />);
      expect(screen.getByPlaceholderText('Tìm cửa hàng...')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Chọn danh mục...')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Số hạt gạo...')).toBeInTheDocument();
    });

    it('renders search orb button', () => {
      render(<SearchBarPill {...baseProps} />);
      // Both container and orb share the aria-label; use getAllBy and find the button
      const elements = screen.getAllByLabelText('Tìm kiếm trên Vun Vén');
      const orb = elements.find((el) => el.tagName === 'BUTTON');
      expect(orb).toBeInTheDocument();
    });

    it('search orb has 48×48 size (h-12 w-12) and rounded-full bg-vv-orange', () => {
      render(<SearchBarPill {...baseProps} />);
      // The search orb is the button with aria-label
      const buttons = screen.getAllByLabelText('Tìm kiếm trên Vun Vén');
      // In expanded mode, the search orb button
      const orb = buttons.find((btn) => btn.tagName === 'BUTTON' && btn.className.includes('h-12'));
      expect(orb?.className).toContain('h-12');
      expect(orb?.className).toContain('w-12');
      expect(orb?.className).toContain('rounded-full');
      expect(orb?.className).toContain('bg-vv-orange');
    });

    it('calls onSearch when search orb clicked', () => {
      const onSearch = vi.fn();
      render(<SearchBarPill {...baseProps} onSearch={onSearch} />);
      const buttons = screen.getAllByLabelText('Tìm kiếm trên Vun Vén');
      const orb = buttons.find((btn) => btn.className.includes('bg-vv-orange'));
      fireEvent.click(orb!);
      expect(onSearch).toHaveBeenCalled();
    });

    it('calls onSearch when Enter pressed in segment input', () => {
      const onSearch = vi.fn();
      render(<SearchBarPill {...baseProps} onSearch={onSearch} />);
      const input = screen.getByPlaceholderText('Tìm cửa hàng...');
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalled();
    });

    it('calls segment onChange when typing', () => {
      const onChange = vi.fn();
      const segments = [
        { key: 'store', label: 'CỬA HÀNG', placeholder: 'Tìm...', onChange },
      ];
      render(<SearchBarPill segments={segments} onSearch={vi.fn()} />);
      const input = screen.getByPlaceholderText('Tìm...');
      fireEvent.change(input, { target: { value: 'Shopee' } });
      expect(onChange).toHaveBeenCalledWith('Shopee');
    });
  });

  describe('collapsed (mobile) mode', () => {
    it('renders single tappable button when collapsed=true', () => {
      render(<SearchBarPill {...baseProps} collapsed={true} />);
      const btn = screen.getByRole('button');
      expect(btn).toBeInTheDocument();
    });

    it('shows collapsed placeholder text', () => {
      render(<SearchBarPill {...baseProps} collapsed={true} />);
      expect(screen.getByText('Tìm kiếm cửa hàng...')).toBeInTheDocument();
    });

    it('shows custom collapsed placeholder', () => {
      render(
        <SearchBarPill
          {...baseProps}
          collapsed={true}
          collapsedPlaceholder="Bạn muốn tìm gì?"
        />,
      );
      expect(screen.getByText('Bạn muốn tìm gì?')).toBeInTheDocument();
    });

    it('calls onSearch when collapsed pill clicked', () => {
      const onSearch = vi.fn();
      render(<SearchBarPill {...baseProps} collapsed={true} onSearch={onSearch} />);
      fireEvent.click(screen.getByRole('button'));
      expect(onSearch).toHaveBeenCalled();
    });

    it('collapsed button has rounded-full h-14 shadow-card', () => {
      render(<SearchBarPill {...baseProps} collapsed={true} />);
      const btn = screen.getByRole('button');
      expect(btn.className).toContain('rounded-full');
      expect(btn.className).toContain('h-14');
      expect(btn.className).toContain('shadow-card');
    });

    it('does not render segment inputs when collapsed', () => {
      render(<SearchBarPill {...baseProps} collapsed={true} />);
      expect(screen.queryByPlaceholderText('Tìm cửa hàng...')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('expanded container has role="search"', () => {
      render(<SearchBarPill {...baseProps} />);
      expect(screen.getByRole('search')).toBeInTheDocument();
    });

    it('has aria-label on container', () => {
      render(<SearchBarPill {...baseProps} ariaLabel="Tìm kiếm merchant" />);
      // Both container div and orb button share the aria-label
      const elements = screen.getAllByLabelText('Tìm kiếm merchant');
      expect(elements.length).toBeGreaterThanOrEqual(1);
      const container = elements.find((el) => el.getAttribute('role') === 'search');
      expect(container).toBeInTheDocument();
    });

    it('collapsed button has aria-label', () => {
      render(<SearchBarPill {...baseProps} collapsed={true} ariaLabel="Tìm kiếm" />);
      expect(screen.getByLabelText('Tìm kiếm')).toBeInTheDocument();
    });

    it('search orb has focus-visible ring classes', () => {
      render(<SearchBarPill {...baseProps} />);
      const buttons = screen.getAllByLabelText('Tìm kiếm trên Vun Vén');
      const orb = buttons.find((btn) => btn.className.includes('bg-vv-orange'));
      expect(orb?.className).toContain('focus-visible:ring-2');
      expect(orb?.className).toContain('focus-visible:ring-ink');
    });
  });

  describe('styling', () => {
    it('expanded container has rounded-full bg-canvas h-16 shadow-card', () => {
      render(<SearchBarPill {...baseProps} />);
      const container = screen.getByRole('search');
      expect(container.className).toContain('rounded-full');
      expect(container.className).toContain('bg-canvas');
      expect(container.className).toContain('h-16');
      expect(container.className).toContain('shadow-card');
    });

    it('segments are separated by hairline dividers', () => {
      const { container } = render(<SearchBarPill {...baseProps} />);
      const dividers = container.querySelectorAll('[class*="bg-hairline"]');
      // 3 segments → 2 dividers
      expect(dividers.length).toBe(2);
    });
  });
});
