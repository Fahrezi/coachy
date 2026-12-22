/**
 * @vitest-environment jsdom
 *
 * F03 — the `/plan` page contract (REQ-F03-8; AC-F03-11).
 *
 * Contract under test:
 * - `PlanPage` mounts `<ImportPanel />` and keeps its page contract: exactly one `<h1>`
 *   with the text `Plan`, **no** `<a>` element (the `tests/f03` `allHrefs` pin stays
 *   valid: there is no new route and no new nav entry, DR-75 item 10).
 * - The route is the composition root (DR-74 §C): it supplies the real browser services
 *   itself, so the page is driven bare here — an ambient provider must not be needed for
 *   `/plan` to render its import panel. That also means the *save* path cannot be driven
 *   through the page in jsdom (no `Worker`, no IndexedDB); the panel's own suite covers it
 *   with injected services and the worker chunk is covered by `pnpm build`.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PlanPage from '../../../apps/web/src/routes/PlanPage';
import { fileInput } from './f03-dom';

describe('AC-F03-11 — /plan keeps its shell contract', () => {
  it('renders exactly one h1 "Plan", mounts the upload control and adds no link', () => {
    const view = render(<PlanPage />);

    expect(
      [...view.container.querySelectorAll('h1')].map((heading) => heading.textContent),
    ).toEqual(['Plan']);
    expect(view.container.querySelectorAll('a')).toHaveLength(0);
    expect(fileInput(view.container)).toBeDefined();
  });

  it('renders the import panel in the pinned idle shape without an ambient provider', () => {
    // Rendered bare: the route owns its services (REQ-F03-3 / DR-74 §C), so no outer
    // provider may be required for the page to work.
    const view = render(<PlanPage />);

    expect(view.container.querySelectorAll('h1')).toHaveLength(1);
    expect(view.container.querySelectorAll('a')).toHaveLength(0);
    // The shell owns <main>; the page must not add a second one.
    expect(view.container.querySelectorAll('main')).toHaveLength(0);

    // The page's idle shape, re-pinned for F04 (DR-76 item 3: the feature's own QA updates the
    // pins its feature breaks; this file is not in the card's byte-identical list). F03 pinned
    // 2 paragraphs / 0 buttons; F04 adds the derived `MatchSummary` empty state and the
    // manual-entry reveal, so the exact shape is now 3 paragraphs / 1 button:
    //   0. the kept placeholder ("later phase"), 1. the panel hint ("FIT, GPX or TCX"),
    //   2. the empty match summary, and the single button is "Enter a run manually".
    // `tests/phase-06/f04-manual-entry-matching/f04-plan-page` and `pages.test.tsx` cover the
    // rest of the F04 page contract.
    const paragraphs = [...view.container.querySelectorAll('p')];
    expect(paragraphs).toHaveLength(3);
    expect(paragraphs[0]?.textContent ?? '').toMatch(/later phase/);
    expect(paragraphs[1]?.textContent ?? '').toMatch(/FIT, GPX or TCX/);
    expect(paragraphs[2]?.textContent ?? '').toMatch(/no planned sessions to match yet/i);
    const buttons = [...view.container.querySelectorAll('button')];
    expect(buttons).toHaveLength(1);
    // The one button is the manual-entry reveal — still a button, never a link (no new route).
    expect((buttons[0]?.textContent ?? '').trim()).toBe('Enter a run manually');

    // The panel is really mounted (REQ-F03-8): the file control and its label are on the page.
    expect(fileInput(view.container)).toBeDefined();
    expect(view.container.querySelector('label[for="import-file"]')?.textContent).toBe(
      'Activity file',
    );
  });
});
