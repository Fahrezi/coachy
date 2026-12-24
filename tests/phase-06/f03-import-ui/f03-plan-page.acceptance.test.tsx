/**
 * @vitest-environment jsdom
 *
 * F03 — the `/plan` page contract (REQ-F03-8; AC-F03-11).
 *
 * Contract under test:
 * - `PlanPage` mounts `<ImportPanel />` and keeps its page contract: exactly one `<h1>`
 *   with the text `Plan`, **no** `<a>` element in the idle shell (the `tests/f03` `allHrefs` pin
 *   stays valid: there is no new route and no new nav entry, DR-75 item 10).
 * - The route is the composition root (DR-74 §C): it supplies the real browser services
 *   itself, so the page is driven bare here — an ambient provider must not be needed for
 *   `/plan` to render its import panel. That also means the *save* path cannot be driven
 *   through the page in jsdom (no `Worker`, no IndexedDB); the panel's own suite covers it
 *   with injected services and the worker chunk is covered by `pnpm build`.
 * - DR-118 closure — the delivered Phase 09 F04 `PlanPage` is pinned in its idle/loading shape
 *   (2 `<p>`: the `LoadingLine` `p[role="status"]` and the panel hint, plus the
 *   `Import an activity` `<h2>`), its ready state with a real stored plan (`PlanView` weeks,
 *   session dates/titles/targets and derived status words), its no-plan empty state and its
 *   error state. The removed Phase 06 placeholders ("later phase", the `MatchSummary` empty
 *   state) are asserted absent.
 */
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PlanPage from '../../../apps/web/src/routes/PlanPage';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  FUTURE_DATE,
  PAST_DATE,
  makeActivityOn,
  makePlanFromSessions,
  sessionId,
  ulid,
} from '../f04-manual-entry-matching/f04-fixtures';
import { createFakeActivityStore } from '../f04-manual-entry-matching/f04-fakes';

import { fileInput } from './f03-dom';

/** The fake `ImportServices` the page accepts in its `services` seam (DR-74 §C). */
function servicesWith(store: ReturnType<typeof createFakeActivityStore>) {
  return {
    store,
    // No file is uploaded in these arms: a parse call would be a defect.
    parseFile: () => Promise.reject(new Error('this test uploads no file')),
    now: () => FIXED_NOW,
    timeZone: FIXED_TIME_ZONE,
  };
}

/**
 * A real two-week plan covering three derived statuses: done (10 km matched on a past date),
 * missed (past date with no activity) and planned (`pending`, a future date), with target
 * paces on the done session. The statuses are derived on read by `matchActivities`.
 */
function readyPlan() {
  const base = makePlanFromSessions([
    {
      id: 'A1',
      weekNo: 1,
      date: PAST_DATE,
      plannedDistanceM: 10_000,
      title: 'Synthetic done run',
    },
    {
      id: 'A2',
      weekNo: 1,
      date: '2026-11-24',
      plannedDistanceM: 10_000,
      title: 'Synthetic missed run',
    },
    {
      id: 'A3',
      weekNo: 2,
      date: FUTURE_DATE,
      plannedDistanceM: 8_000,
      title: 'Synthetic planned run',
    },
  ]);

  return {
    ...base,
    weeks: base.weeks.map((week) => ({
      ...week,
      sessions: week.sessions.map((session) =>
        session.id === sessionId('A1')
          ? {
              ...session,
              targets: [
                { label: 'easy', paceSecPerKm: 420 },
                { label: 'tempo', paceSecPerKm: 360 },
              ],
            }
          : session,
      ),
    })),
  };
}

describe('AC-F03-11 — /plan keeps its shell contract', () => {
  it('renders exactly one h1 "Plan", mounts the upload control and adds no link', () => {
    const view = render(<PlanPage />);

    expect(
      [...view.container.querySelectorAll('h1')].map((heading) => heading.textContent),
    ).toEqual(['Plan']);
    expect(view.container.querySelectorAll('a')).toHaveLength(0);
    expect(fileInput(view.container)).toBeDefined();
  });

  it('renders the delivered idle shape bare, then the ready plan, empty and error states', async () => {
    // Rendered bare: the route owns its services (REQ-F03-3 / DR-74 §C), so no outer
    // provider may be required for the page to work.
    const idle = render(<PlanPage />);

    expect(idle.container.querySelectorAll('h1')).toHaveLength(1);
    expect(idle.container.querySelectorAll('a')).toHaveLength(0);
    // The shell owns <main>; the page must not add a second one.
    expect(idle.container.querySelectorAll('main')).toHaveLength(0);

    // DR-118: the delivered F04 `/plan` idle/loading shape is exactly 2 paragraphs — the
    // `LoadingLine` status line and the ImportPanel hint ("FIT, GPX or TCX"). The Phase 06
    // placeholder paragraph and the `MatchSummary` empty state are gone.
    const paragraphs = [...idle.container.querySelectorAll('p')];
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.getAttribute('role')).toBe('status');
    expect(paragraphs[0]?.textContent).toBe(UI_TRANSLATION_EN.states.loading);
    expect(paragraphs[1]?.textContent ?? '').toMatch(/FIT, GPX or TCX/);

    expect(
      [...idle.container.querySelectorAll('h2')].map((heading) => heading.textContent),
    ).toEqual(['Import an activity', 'Add a run manually']);

    const idleText = idle.container.textContent ?? '';
    expect(idleText).not.toMatch(/later phase/i);
    expect(idleText).not.toMatch(/no planned sessions to match yet/i);

    const buttons = [...idle.container.querySelectorAll('button')];
    expect(buttons).toHaveLength(1);
    // The one button is the manual-entry reveal — still a button, never a link (no new route).
    expect((buttons[0]?.textContent ?? '').trim()).toBe('Enter a run manually');

    // The panel is really mounted (REQ-F03-8): the file control and its label are on the page.
    expect(fileInput(idle.container)).toBeDefined();
    expect(idle.container.querySelector('label[for="import-file"]')?.textContent).toBe(
      'Activity file',
    );

    idle.unmount();

    // Ready state — a real stored plan drives the delivered `PlanView` (weeks, session
    // dates/titles/targets and the derived status words from the real `matchActivities`).
    const readyStore = createFakeActivityStore({
      plans: [readyPlan()],
      activities: [makeActivityOn(PAST_DATE, 10_000, { id: ulid('B1'), plannedSessionId: null })],
    });
    const ready = render(<PlanPage services={servicesWith(readyStore)} />);

    await waitFor(() => {
      if (!(ready.container.textContent ?? '').includes('Weeks')) {
        throw new Error(
          `the ready plan did not render; page says: ${ready.container.textContent ?? ''}`,
        );
      }
    });

    expect(
      [...ready.container.querySelectorAll('h1')].map((heading) => heading.textContent),
    ).toEqual(['Plan']);
    expect(ready.container.querySelectorAll('main')).toHaveLength(0);
    expect(
      [...ready.container.querySelectorAll('h2')].map((heading) => heading.textContent),
    ).toEqual(['Weeks', 'Import an activity', 'Add a run manually']);
    expect(
      [...ready.container.querySelectorAll('h3')].map((heading) => heading.textContent),
    ).toEqual(['Week 1', 'Week 2']);

    expect(
      [...ready.container.querySelectorAll('p')]
        .map((paragraph) => paragraph.textContent ?? '')
        .filter((text) => text.startsWith('Phase: ')),
    ).toEqual([
      'Phase: Base · Planned: 20 km · Normal week',
      'Phase: Base · Planned: 8 km · Normal week',
    ]);

    expect(
      [...ready.container.querySelectorAll('span[data-status]')].map((span) => span.textContent),
    ).toEqual(['✕ Missed', '✓ Done', '○ Planned']);

    const rowForTitle = (title: string): HTMLElement => {
      const rows = [...ready.container.querySelectorAll('li')].filter((row) =>
        (row.textContent ?? '').includes(title),
      );

      if (rows.length !== 1) {
        throw new Error(
          `expected exactly one session row for "${title}", found ${String(rows.length)}`,
        );
      }

      return rows[0] as HTMLElement;
    };

    const doneRow = rowForTitle('Synthetic done run');
    const missedRow = rowForTitle('Synthetic missed run');
    const plannedRow = rowForTitle('Synthetic planned run');

    for (const [row, expected] of [
      [doneRow, { date: PAST_DATE, distance: '10 km', status: '✓ Done' }],
      [missedRow, { date: '2026-11-24', distance: '10 km', status: '✕ Missed' }],
      [plannedRow, { date: FUTURE_DATE, distance: '8 km', status: '○ Planned' }],
    ] as const) {
      const rowText = row.textContent ?? '';
      expect(rowText, 'the session date').toContain(expected.date);
      expect(rowText, 'the planned distance').toContain(expected.distance);
      expect(rowText, 'the derived status word').toContain(expected.status);
    }

    // Opening the done session shows its target paces on the delivered session detail.
    const sessionButton = doneRow.querySelector('button');
    expect(sessionButton).not.toBeNull();
    fireEvent.click(sessionButton as HTMLButtonElement);

    const detailText = ready.container.textContent ?? '';
    expect(detailText).toContain(`Date: ${PAST_DATE}`);
    expect(detailText).toContain('Distance: 10 km');
    expect(detailText).toContain('Target paces');
    expect(detailText).toContain('easy: 7:00 /km');
    expect(detailText).toContain('tempo: 6:00 /km');

    // Reading the plan never writes it.
    expect(readyStore.calls).toContain('listActivities');
    expect(readyStore.calls).toContain('listPlans');
    expect(readyStore.calls).not.toContain('saveActivity');

    ready.unmount();

    // Empty state — an honest no-plan state with the onboarding link, no error and no status.
    const emptyStore = createFakeActivityStore();
    const empty = render(<PlanPage services={servicesWith(emptyStore)} />);

    await waitFor(() => {
      if (!(empty.container.textContent ?? '').includes(UI_TRANSLATION_EN.plan.empty)) {
        throw new Error(
          `the no-plan empty state did not render; page says: ${empty.container.textContent ?? ''}`,
        );
      }
    });

    expect(empty.container.querySelectorAll('h1')).toHaveLength(1);
    expect(empty.container.querySelector('p[role="status"]')).toBeNull();
    expect(empty.container.querySelector('p[role="alert"]')).toBeNull();
    expect(
      [...empty.container.querySelectorAll('p')].map((paragraph) => paragraph.textContent),
    ).toContain(UI_TRANSLATION_EN.plan.empty);
    expect(
      [...empty.container.querySelectorAll('h2')].map((heading) => heading.textContent),
    ).toEqual(['Import an activity', 'Add a run manually']);
    const onboardingLinks = [...empty.container.querySelectorAll('a')];
    expect(onboardingLinks).toHaveLength(1);
    expect(onboardingLinks[0]?.getAttribute('href')).toBe('/onboarding');
    expect((onboardingLinks[0]?.textContent ?? '').trim()).toBe(
      UI_TRANSLATION_EN.plan.onboardingLink,
    );
    expect(fileInput(empty.container)).toBeDefined();
    expect(empty.container.querySelector('label[for="import-file"]')?.textContent).toBe(
      'Activity file',
    );

    empty.unmount();

    // Error state — a store read failure renders `ErrorLine` (`p[role="alert"]` + Retry),
    // while the ImportPanel stays mounted and the loading line is gone.
    const errorStore = createFakeActivityStore();
    errorStore.failNextList(new Error('storage unavailable'));
    const failed = render(<PlanPage services={servicesWith(errorStore)} />);

    await waitFor(() => {
      if (failed.container.querySelector('p[role="alert"]') === null) {
        throw new Error('the error state did not render');
      }
    });

    const alerts = [...failed.container.querySelectorAll('p[role="alert"]')];
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.textContent).toBe(UI_TRANSLATION_EN.states.error);
    expect(failed.container.querySelector('p[role="status"]')).toBeNull();
    expect(
      [...failed.container.querySelectorAll('button')].map((button) =>
        (button.textContent ?? '').trim(),
      ),
    ).toEqual(['Retry', 'Enter a run manually']);
    expect(fileInput(failed.container)).toBeDefined();

    // Retry re-reads the store and recovers to the honest empty state.
    const retryButton = failed.container.querySelector('button');
    expect(retryButton).not.toBeNull();
    fireEvent.click(retryButton as HTMLButtonElement);

    await waitFor(() => {
      if (
        failed.container.querySelector('p[role="alert"]') !== null ||
        !(failed.container.textContent ?? '').includes(UI_TRANSLATION_EN.plan.empty)
      ) {
        throw new Error('Retry did not recover to the no-plan empty state');
      }
    });
  });
});
