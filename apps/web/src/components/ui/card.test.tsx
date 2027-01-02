import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

afterEach(() => {
  cleanup();
});

describe('shadcn Card', () => {
  it('renders token-backed header, title, description, content and footer', () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Today</CardTitle>
          <CardDescription>Your schedule for the day.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Body</p>
        </CardContent>
        <CardFooter>
          <span>Footer</span>
        </CardFooter>
      </Card>,
    );

    expect(screen.getByRole('heading', { level: 3, name: 'Today' })).toBeTruthy();
    expect(screen.getByText('Your schedule for the day.')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
    const card = container.querySelector('[data-slot="card"]');
    expect(card?.className).toContain('bg-[var(--card)]');
    expect(card?.className).toContain('rounded-[var(--radius-card)]');
    expect(card?.className).toContain('shadow-[var(--shadow-card-soft)]');
    expect(card?.className).not.toContain('border');
  });

  it('supports asChild so a section keeps its semantics', () => {
    render(
      <Card asChild className="extra">
        <section aria-label="Summary">
          <p>Inside</p>
        </section>
      </Card>,
    );

    const section = screen.getByRole('region', { name: 'Summary' });
    expect(section.tagName).toBe('SECTION');
    expect(section.className).toContain('extra');
    expect(section.className).toContain('bg-[var(--card)]');
  });
});
