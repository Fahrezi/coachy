import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from './button';

afterEach(() => {
  cleanup();
});

describe('shadcn Button', () => {
  it('renders a native 44 px button with type="button" and the primary token classes', () => {
    render(<Button onClick={vi.fn()}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('min-w-11');
    expect(button.className).toContain('bg-[var(--primary)]');
    expect(button.className).toContain('focus-visible:outline-2');
  });

  it('supports secondary, outline, ghost, destructive and link variants with token classes', () => {
    render(
      <>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button variant="link">Link</Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Secondary' }).className).toContain(
      'border-[var(--input)]',
    );
    expect(screen.getByRole('button', { name: 'Outline' }).className).toContain('bg-transparent');
    expect(screen.getByRole('button', { name: 'Ghost' }).className).toContain('bg-transparent');
    expect(screen.getByRole('button', { name: 'Delete' }).className).toContain(
      'bg-[var(--destructive)]',
    );
    expect(screen.getByRole('button', { name: 'Link' }).className).toContain(
      'text-[var(--primary-strong)]',
    );
  });

  it('renders a 44 px icon-size button and a form submit type when requested', () => {
    render(
      <>
        <Button size="icon" aria-label="Open guide">
          <span aria-hidden="true">i</span>
        </Button>
        <Button type="submit">Submit</Button>
      </>,
    );

    const icon = screen.getByRole('button', { name: 'Open guide' });
    expect(icon.className).toContain('min-h-11');
    expect(icon.className).toContain('min-w-11');
    expect(screen.getByRole('button', { name: 'Submit' }).getAttribute('type')).toBe('submit');
  });

  it('renders an anchor through asChild while keeping the button styles', () => {
    render(
      <Button asChild>
        <a href="/plan">Open plan</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Open plan' });
    expect(link.getAttribute('href')).toBe('/plan');
    expect(link.className).toContain('min-h-11');
    expect(link.className).toContain('bg-[var(--primary)]');
  });

  it('calls onClick and ignores clicks while disabled', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);

    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders hostile label text as text', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const { container } = render(<Button>{payload}</Button>);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('button', { name: payload })).toBeTruthy();
  });
});
