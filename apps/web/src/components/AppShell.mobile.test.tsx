import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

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
  it('docks the nav to the bottom on phones and returns it to the top from sm up', () => {
    renderShell();

    expect(classes(screen.getByRole('navigation'))).toEqual(
      expect.arrayContaining([
        'glass-panel',
        'sticky',
        'bottom-0',
        'order-last',
        'sm:static',
        'sm:order-none',
      ]),
    );
  });

  it('lays the seven links out four to a row in one nav, with one <main>', () => {
    renderShell();

    const nav = screen.getByRole('navigation');
    expect(within(nav).getAllByRole('link')).toHaveLength(7);
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    for (const item of within(nav).getAllByRole('listitem')) {
      expect(classes(item)).toEqual(
        expect.arrayContaining(['grow', 'basis-[22%]', 'sm:grow-0', 'sm:basis-auto']),
      );
    }
  });

  it('keeps 44 px targets and a visible keyboard focus outline on every link', () => {
    renderShell();

    for (const link of screen.getAllByRole('link')) {
      expect(classes(link)).toEqual(
        expect.arrayContaining([
          'min-h-11',
          'focus-visible:outline-2',
          'focus-visible:outline-current',
        ]),
      );
    }
  });

  it('marks only the current link with the orange indicator', () => {
    renderShell('/plan');

    for (const link of screen.getAllByRole('link')) {
      expect(link.className.includes('shadow-[inset_0_-3px_0_var(--glass-primary)]')).toBe(
        link.textContent === 'Plan',
      );
    }
  });

  it('pads the header, nav and main with the safe-area insets', () => {
    renderShell();

    const header = screen.getByRole('banner').className;
    const nav = screen.getByRole('navigation').className;
    const main = screen.getByRole('main').className;
    expect(header).toContain('var(--safe-area-top)');
    expect(nav).toContain('var(--safe-area-bottom)');
    for (const className of [header, nav, main]) {
      expect(className).toContain('var(--safe-area-left)');
      expect(className).toContain('var(--safe-area-right)');
    }
  });

  it('uses the orange/white page background with a dark counterpart', () => {
    const container = renderShell();

    expect(classes(container.querySelector('div'))).toEqual(
      expect.arrayContaining(['min-h-dvh', 'bg-orange-50', 'dark:bg-stone-900']),
    );
  });

  it('references no external origin', () => {
    expect(renderShell().innerHTML).not.toMatch(/https?:|url\(|="\/\//i);
  });
});
