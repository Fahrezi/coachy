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

    // REQ-F03-10's exact page pin: the kept placeholder plus the panel's hint = 2 paragraphs,
    // and the idle panel offers no button.
    const paragraphs = [...view.container.querySelectorAll('p')];
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.textContent ?? '').toMatch(/later phase/);
    expect(paragraphs[1]?.textContent ?? '').toMatch(/FIT, GPX or TCX/);
    expect(view.container.querySelectorAll('button')).toHaveLength(0);

    // The panel is really mounted (REQ-F03-8): the file control and its label are on the page.
    expect(fileInput(view.container)).toBeDefined();
    expect(view.container.querySelector('label[for="import-file"]')?.textContent).toBe(
      'Activity file',
    );
  });
});
