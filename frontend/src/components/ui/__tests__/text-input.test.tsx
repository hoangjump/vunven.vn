import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { TextInput } from '../text-input';

describe('TextInput', () => {
  // --- Label rendering ---
  describe('label', () => {
    it('renders label when provided', () => {
      render(<TextInput label="Email" />);
      expect(screen.getByLabelText('Email')).toBeInTheDocument();
    });

    it('does not render label element when label prop is omitted', () => {
      const { container } = render(<TextInput placeholder="Type..." />);
      expect(container.querySelector('label')).toBeNull();
    });

    it('label has text-caption text-vv-textMuted classes', () => {
      render(<TextInput label="Name" />);
      const label = screen.getByText('Name');
      expect(label.className).toContain('text-caption');
      expect(label.className).toContain('text-vv-textMuted');
    });
  });

  // --- Error rendering ---
  describe('error state', () => {
    it('renders error message when error prop is provided', () => {
      render(<TextInput label="Email" error="Email is required" />);
      expect(screen.getByText('Email is required')).toBeInTheDocument();
    });

    it('error message has text-vv-error class', () => {
      render(<TextInput error="Invalid" />);
      const msg = screen.getByText('Invalid');
      expect(msg.className).toContain('text-vv-error');
    });

    it('input has border-vv-error class when error is present', () => {
      render(<TextInput label="Field" error="Required" />);
      const input = screen.getByLabelText('Field');
      expect(input.className).toContain('border-vv-error');
    });

    it('sets aria-invalid=true when error is present', () => {
      render(<TextInput label="Field" error="Bad" />);
      const input = screen.getByLabelText('Field');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not set aria-invalid when no error', () => {
      render(<TextInput label="Field" />);
      const input = screen.getByLabelText('Field');
      expect(input).not.toHaveAttribute('aria-invalid');
    });
  });

  // --- Helper rendering ---
  describe('helper text', () => {
    it('renders helper message when helper prop is provided', () => {
      render(<TextInput helper="Enter your full name" />);
      expect(screen.getByText('Enter your full name')).toBeInTheDocument();
    });

    it('helper message has text-vv-textMuted class (not error)', () => {
      render(<TextInput helper="Hint" />);
      const msg = screen.getByText('Hint');
      expect(msg.className).toContain('text-vv-textMuted');
      expect(msg.className).not.toContain('text-vv-error');
    });

    it('error takes precedence over helper when both provided', () => {
      render(<TextInput error="Error msg" helper="Helper msg" />);
      expect(screen.getByText('Error msg')).toBeInTheDocument();
      expect(screen.queryByText('Helper msg')).not.toBeInTheDocument();
    });
  });

  // --- Focus border ---
  describe('focus border', () => {
    it('has focus:border-2 focus:border-ink classes for 2px ink border on focus', () => {
      render(<TextInput label="Name" />);
      const input = screen.getByLabelText('Name');
      expect(input.className).toContain('focus:border-2');
      expect(input.className).toContain('focus:border-ink');
    });

    it('has focus:outline-none (no glow)', () => {
      render(<TextInput label="Name" />);
      const input = screen.getByLabelText('Name');
      expect(input.className).toContain('focus:outline-none');
    });
  });

  // --- Error border ---
  describe('error border', () => {
    it('applies border-vv-error when error prop is set', () => {
      render(<TextInput label="Email" error="Invalid email" />);
      const input = screen.getByLabelText('Email');
      expect(input.className).toContain('border-vv-error');
    });

    it('applies border-hairline when no error', () => {
      render(<TextInput label="Email" />);
      const input = screen.getByLabelText('Email');
      expect(input.className).toContain('border-hairline');
    });
  });

  // --- Default styling ---
  describe('default styling', () => {
    it('has h-14 class (56px height)', () => {
      render(<TextInput label="Input" />);
      const input = screen.getByLabelText('Input');
      expect(input.className).toContain('h-14');
    });

    it('has rounded-sm class (8px radius)', () => {
      render(<TextInput label="Input" />);
      const input = screen.getByLabelText('Input');
      expect(input.className).toContain('rounded-sm');
    });

    it('has bg-canvas class', () => {
      render(<TextInput label="Input" />);
      const input = screen.getByLabelText('Input');
      expect(input.className).toContain('bg-canvas');
    });
  });

  // --- Accessibility ---
  describe('accessibility', () => {
    it('links label to input via htmlFor/id', () => {
      render(<TextInput label="Username" id="username" />);
      const input = screen.getByLabelText('Username');
      expect(input).toHaveAttribute('id', 'username');
    });

    it('links error message via aria-describedby', () => {
      render(<TextInput label="Email" id="email" error="Required" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby', 'email-msg');
    });
  });
});
