import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { AppShell } from './AppShell';

function renderShell(path = '/'): HTMLElement {
  const { container } = render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell>
        <p>content</p>
      </AppShell>
    </MemoryRouter>,
  );
  return container;
}

const classes = (element: Element | null): string[] => element?.className.split(/\s+/) ?? [];

afterEach(() => {
  cleanup();
});

describe('AppShell mobile shell (375 px)', () => {
  it('fixes the five-slot dock to the bottom with a centered max-width row', () => {
    renderShell();

    const nav = screen.getByRole('navigation', {
      name: UI_TRANSLATION_EN.nav.primaryLabel,
    });
    expect(classes(nav)).toEqual(
      expect.arrayContaining(['fixed', 'inset-x-0', 'bottom-0', 'z-20']),
    );
    expect(within(nav).getByRole('list').className).toContain('max-w-md');
    expect(within(nav).getByRole('list').className).toContain('justify-between');
  });

  it('renders one navigation landmark, one main and exactly five slots', () => {
    renderShell();

    const nav = screen.getByRole('navigation');
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(within(nav).getAllByRole('listitem')).toHaveLength(5);
  });

  it('reserves space above the fixed dock so page content can scroll clear of it', () => {
    renderShell();

    expect(classes(screen.getByRole('main'))).toEqual(
      expect.arrayContaining(['pb-[calc(6rem+var(--safe-area-bottom))]']),
    );
  });

  it('pads the header, dock and main with the safe-area insets', () => {
    renderShell();

    const header = screen.getByRole('banner').className;
    const nav = screen.getByRole('navigation').className;
    const main = screen.getByRole('main').className;
    expect(header).toContain('var(--safe-area-top)');
    expect(header).toContain('var(--safe-area-left)');
    expect(header).toContain('var(--safe-area-right)');
    expect(nav).toContain('var(--safe-area-bottom)');
    expect(nav).toContain('var(--safe-area-left)');
    expect(nav).toContain('var(--safe-area-right)');
    expect(main).toContain('var(--safe-area-left)');
    expect(main).toContain('var(--safe-area-right)');
  });

  it('uses the white/orange token background with a dark counterpart and no external origin', () => {
    const container = renderShell();

    expect(classes(container.querySelector('div'))).toEqual(
      expect.arrayContaining([
        'min-h-dvh',
        'bg-[var(--background)]',
        'text-[var(--foreground)]',
        'dark:bg-[var(--background)]',
      ]),
    );
    const withoutSvgNamespace = container.innerHTML.replace(
      /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g,
      '',
    );
    expect(withoutSvgNamespace).not.toMatch(/https?:|url\(|="\/\//i);
  });

  it('keeps every slot label short enough to fit a 375 px dock', () => {
    renderShell();

    for (const slot of within(screen.getByRole('navigation')).getAllByRole('listitem')) {
      const label = slot.querySelector('span')?.textContent ?? '';
      expect(label.length).toBeLessThanOrEqual(8);
    }
  });
});
