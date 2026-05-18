import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { IconButton } from '../icon-button';

describe('IconButton', () => {
  // --- Variants ---
  describe('variants', () => {
    it('renders variant="circle" with surface-strong background', () => {
      render(
        <IconButton variant="circle" aria-label="Back">
          ←
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Back' });
      expect(btn.className).toContain('bg-surface-strong');
    });

    it('renders variant="outline" with canvas bg and hairline border', () => {
      render(
        <IconButton variant="outline" aria-label="Menu">
          ☰
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Menu' });
      expect(btn.className).toContain('bg-canvas');
      expect(btn.className).toContain('border-hairline');
    });

    it('defaults to variant="circle" when no variant specified', () => {
      render(
        <IconButton aria-label="Default">
          ★
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Default' });
      expect(btn.className).toContain('bg-surface-strong');
    });
  });

  // --- Sizes ---
  describe('sizes', () => {
    it('size="sm" applies h-8 w-8 (32px)', () => {
      render(
        <IconButton size="sm" aria-label="Small">
          ♥
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Small' });
      expect(btn.className).toContain('h-8');
      expect(btn.className).toContain('w-8');
    });

    it('size="md" applies h-10 w-10 (40px)', () => {
      render(
        <IconButton size="md" aria-label="Medium">
          ♥
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Medium' });
      expect(btn.className).toContain('h-10');
      expect(btn.className).toContain('w-10');
    });

    it('defaults to size="md" when no size specified', () => {
      render(
        <IconButton aria-label="Default Size">
          ★
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Default Size' });
      expect(btn.className).toContain('h-10');
      expect(btn.className).toContain('w-10');
    });
  });

  // --- Active state ---
  describe('active state', () => {
    it('active=true applies orange background (cam fill for heart save)', () => {
      render(
        <IconButton active={true} aria-label="Saved">
          ♥
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Saved' });
      expect(btn.className).toContain('bg-vv-orange');
      expect(btn.className).toContain('text-on-primary');
    });

    it('active=false does not apply orange background', () => {
      render(
        <IconButton active={false} aria-label="Not Saved">
          ♡
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Not Saved' });
      expect(btn.className).not.toContain('bg-vv-orange');
    });
  });

  // --- Focus state ---
  describe('focus state', () => {
    it('has focus-visible ring-2 ring-ink classes', () => {
      render(
        <IconButton aria-label="Focus Test">
          ★
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Focus Test' });
      expect(btn.className).toContain('focus-visible:ring-2');
      expect(btn.className).toContain('focus-visible:ring-ink');
      expect(btn.className).toContain('focus-visible:ring-offset-0');
    });
  });

  // --- Rounded ---
  describe('shape', () => {
    it('always renders rounded-full (circular)', () => {
      render(
        <IconButton aria-label="Circle">
          ●
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Circle' });
      expect(btn.className).toContain('rounded-full');
    });
  });

  // --- Accessibility ---
  describe('accessibility', () => {
    it('requires aria-label prop', () => {
      render(
        <IconButton aria-label="Save item">
          ♥
        </IconButton>,
      );
      const btn = screen.getByRole('button', { name: 'Save item' });
      expect(btn).toHaveAttribute('aria-label', 'Save item');
    });
  });
});
