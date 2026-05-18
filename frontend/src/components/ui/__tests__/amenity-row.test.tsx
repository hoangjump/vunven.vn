import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AmenityRow, AmenityList } from '../amenity-row';

describe('AmenityRow', () => {
  describe('rendering', () => {
    it('renders label text', () => {
      render(<AmenityRow label="Wifi miễn phí" />);
      expect(screen.getByText('Wifi miễn phí')).toBeInTheDocument();
    });

    it('renders description when provided', () => {
      render(<AmenityRow label="Giao hàng" description="Miễn phí từ 200k" />);
      expect(screen.getByText('Giao hàng')).toBeInTheDocument();
      expect(screen.getByText('Miễn phí từ 200k')).toBeInTheDocument();
    });

    it('does not render description when not provided', () => {
      const { container } = render(<AmenityRow label="Wifi" />);
      const descEl = container.querySelector('.text-vv-textMuted');
      expect(descEl).toBeNull();
    });

    it('renders icon when provided', () => {
      render(
        <AmenityRow
          label="Bảo hành"
          icon={<span data-testid="icon">🛡️</span>}
        />,
      );
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('icon container has aria-hidden', () => {
      const { container } = render(
        <AmenityRow
          label="Test"
          icon={<span>📦</span>}
        />,
      );
      const iconWrapper = container.querySelector('[aria-hidden]');
      expect(iconWrapper).not.toBeNull();
    });
  });

  describe('styling', () => {
    it('label uses text-body-md text-ink', () => {
      render(<AmenityRow label="Test label" />);
      const label = screen.getByText('Test label');
      expect(label.className).toContain('text-body-md');
      expect(label.className).toContain('text-ink');
    });

    it('description uses text-body-sm text-vv-textMuted', () => {
      render(<AmenityRow label="Test" description="Desc" />);
      const desc = screen.getByText('Desc');
      expect(desc.className).toContain('text-body-sm');
      expect(desc.className).toContain('text-vv-textMuted');
    });

    it('row has py-3 padding', () => {
      const { container } = render(<AmenityRow label="Test" />);
      const row = container.firstElementChild;
      expect(row?.className).toContain('py-3');
    });
  });
});

describe('AmenityList', () => {
  it('renders children', () => {
    render(
      <AmenityList>
        <AmenityRow label="Item 1" />
        <AmenityRow label="Item 2" />
      </AmenityList>,
    );
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('has border-y border-hairline for section boundaries', () => {
    const { container } = render(
      <AmenityList>
        <AmenityRow label="Item" />
      </AmenityList>,
    );
    const list = container.firstElementChild;
    expect(list?.className).toContain('border-y');
    expect(list?.className).toContain('border-hairline');
  });

  it('has divide-y divide-hairline-soft for row dividers', () => {
    const { container } = render(
      <AmenityList>
        <AmenityRow label="Item" />
      </AmenityList>,
    );
    const list = container.firstElementChild;
    expect(list?.className).toContain('divide-y');
    expect(list?.className).toContain('divide-hairline-soft');
  });
});
