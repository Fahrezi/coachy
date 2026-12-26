import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GlassButton } from './GlassButton';

afterEach(() => {
  cleanup();
});

describe('GlassButton', () => {
  it('is a native 44 px button that defaults to type="button" and the primary variant', () => {
    render(<GlassButton onClick={vi.fn()}>Save</GlassButton>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(button.className).toContain('bg-[var(--glass-primary)]');
  });

  it('supports secondary and ghost variants and keeps the focus ring', () => {
    render(
      <>
        <GlassButton variant="secondary">Secondary</GlassButton>
        <GlassButton variant="ghost">Ghost</GlassButton>
      </>,
    );

    const secondary = screen.getByRole('button', { name: 'Secondary' });
    const ghost = screen.getByRole('button', { name: 'Ghost' });
    expect(secondary.className).toContain('border-[var(--glass-border)]');
    expect(ghost.className).toContain('bg-transparent');
    for (const button of [secondary, ghost]) {
      expect(button.className).toContain('focus-visible:outline-2');
      expect(button.className).toContain('min-h-11');
    }
  });

  it('calls onClick when clicked and ignores clicks while disabled', () => {
    const onClick = vi.fn();
    const { rerender } = render(<GlassButton onClick={onClick}>Go</GlassButton>);

    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <GlassButton onClick={onClick} disabled>
        Go
      </GlassButton>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('forwards submit type when used in a form', () => {
    render(<GlassButton type="submit">Submit</GlassButton>);

    expect(screen.getByRole('button', { name: 'Submit' }).getAttribute('type')).toBe('submit');
  });

  it('renders hostile label text as text', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const { container } = render(<GlassButton>{payload}</GlassButton>);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('button', { name: payload })).toBeTruthy();
  });
});
