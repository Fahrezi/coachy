import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Badge } from './badge';

afterEach(() => {
  cleanup();
});

describe('shadcn Badge', () => {
  it('renders text with token variants and no fixed width', () => {
    const { container } = render(
      <>
        <Badge>Default</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="outline">Outline</Badge>
        <Badge variant="destructive">Alert</Badge>
      </>,
    );

    expect(screen.getByText('Default')).toBeTruthy();
    const badges = [...container.querySelectorAll('[data-slot="badge"]')];
    expect(badges).toHaveLength(4);
    expect(badges[0]?.className).toContain('bg-[var(--primary)]');
    expect(badges[1]?.className).toContain('bg-[var(--secondary)]');
    expect(badges[2]?.className).toContain('bg-[var(--card)]');
    expect(badges[3]?.className).toContain('bg-[var(--destructive)]');
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d+px\]/);
  });

  it('renders hostile text as text', () => {
    const payload = '<script>alert(1)</script>';
    const { container } = render(<Badge>{payload}</Badge>);

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText(payload)).toBeTruthy();
  });
});
