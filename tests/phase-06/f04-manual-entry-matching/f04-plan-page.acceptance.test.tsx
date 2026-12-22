/**
 * @vitest-environment jsdom
 *
 * F04 — the `/plan` page contract (REQ-F04-8, REQ-F04-9, REQ-F04-10; AC-F04-8, AC-F04-11,
 * AC-F04-12).
 *
 * The card keeps the manual-entry and match UI on the existing `/plan` route: no new route, no
 * new nav entry, no new `<a>`, `h1` stays `Plan` (DR-75 item 10). F03's page-pin assertions are
 * not repeated here — the point of this suite is that after F04 the page still owns that shell
 * *and* now offers the manual path next to the file upload, with every control labelled and at
 * least 44 px tall.
 *
 * The page is rendered bare first, because the route is the composition root (DR-74 §C) and no
 * ambient provider may be required for `/plan` to render. The derived read (REQ-F04-8) is then
 * driven through the page's own `services` seam with the in-memory store double: jsdom has no
 * IndexedDB, so the browser wiring cannot be used, but the page's *logic* — read the store,
 * derive `today` from the injected clock, re-read after a save, never write a plan — is exactly
 * what the owner's app-open behaviour is.
 */
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PlanPage from '../../../apps/web/src/routes/PlanPage';

import {
  clickSave,
  fieldByLabel,
  fillStart,
  openManualEntry,
  setValue,
  tapTargetViolations,
  unlabelledControls,
} from './f04-dom';
import { createFakeActivityStore } from './f04-fakes';
import {
  FIELD_LABELS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  PAST_DATE,
  makePlanFromSessions,
  sessionId,
} from './f04-fixtures';

describe('AC-F04-11 — /plan keeps its shell contract', () => {
  it('renders exactly one h1 "Plan", adds no link and no second main', () => {
    const view = render(<PlanPage />);

    expect(
      [...view.container.querySelectorAll('h1')].map((heading) => heading.textContent),
    ).toEqual(['Plan']);
    expect(view.container.querySelectorAll('a')).toHaveLength(0);
    // The shell owns <main>; the page must not add a second one.
    expect(view.container.querySelectorAll('main')).toHaveLength(0);
  });
});

describe('AC-F04-1 — the manual path lives on /plan next to the upload', () => {
  it('offers the manual entry fields as well as the file upload', async () => {
    const view = render(<PlanPage />);

    expect(
      view.container.querySelectorAll('input[type="file"]'),
      'the F03 upload control must stay on the page',
    ).toHaveLength(1);

    await openManualEntry(view.container);

    // The required manual fields are reachable without leaving `/plan`.
    expect(fieldByLabel(view.container, FIELD_LABELS.distance)).toBeDefined();
    expect(fieldByLabel(view.container, FIELD_LABELS.duration)).toBeDefined();
  });
});

describe('AC-F04-10/12 — 375 px and labelled controls on /plan', () => {
  it('labels every control and gives every control a ≥ 44 px tap target', async () => {
    const view = render(<PlanPage />);
    await openManualEntry(view.container);

    expect(unlabelledControls(view.container), 'every field on /plan needs a label').toEqual([]);

    const tooSmall = tapTargetViolations(view.container);
    expect(tooSmall, `tap targets below 44 px: ${tooSmall.join(', ')}`).toEqual([]);
  });
});

describe('AC-F04-8 — /plan derives the statuses on read and re-reads after a save', () => {
  it('shows Missed on open, Done after the manual save, and never writes the plan', async () => {
    const plan = makePlanFromSessions([{ id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 }]);
    const planSnapshot = JSON.stringify(plan);
    const store = createFakeActivityStore({ plans: [plan] });

    const view = render(
      <PlanPage
        services={{
          store,
          // No file is uploaded in this test: a parse call would be a defect.
          parseFile: () => Promise.reject(new Error('this test uploads no file')),
          now: () => FIXED_NOW,
          timeZone: FIXED_TIME_ZONE,
        }}
      />,
    );

    // REQ-F04-8: "missed on app open" — derived on read, from the store, with `today` taken from
    // the injected clock (2026-12-06 in Asia/Jakarta) and the injected zone.
    await waitFor(() => {
      const text = view.container.textContent ?? '';
      if (!text.includes('Missed')) {
        throw new Error(`the past session with no activity must read Missed, page says: ${text}`);
      }
    });
    expect(store.calls).toContain('listActivities');
    expect(store.calls).toContain('listPlans');

    // Type a 10 km run on the planned local date (14:05 in Asia/Jakarta is 07:05Z) and save it.
    await openManualEntry(view.container);
    fillStart(view.container, `${PAST_DATE}T14:05`);
    setValue(fieldByLabel(view.container, FIELD_LABELS.distance), '10');
    setValue(fieldByLabel(view.container, FIELD_LABELS.duration), '50:00');
    clickSave(view.container);

    // The save re-reads and recomputes (REQ-F04-8): the row flips without any status being stored.
    await waitFor(() => {
      const text = view.container.textContent ?? '';
      if (!text.includes('Done')) {
        throw new Error(`the saved run must flip the session to Done, page says: ${text}`);
      }
    });

    expect(store.records).toHaveLength(1);
    expect(store.records[0]?.source).toBe('manual');
    expect(store.records[0]?.localDate).toBe(PAST_DATE);
    expect(store.records[0]?.plannedSessionId).toBe(sessionId('A1'));

    // One write in total, and it is the save the test asked for; reading wrote nothing.
    expect(store.calls.filter((call) => call === 'saveActivity')).toHaveLength(1);
    // The plan record is byte-identical: no status was persisted (REQ-F04-8 / DR-75 item 4).
    expect(JSON.stringify(plan)).toBe(planSnapshot);
    expect(JSON.stringify(store.plans)).toBe(`[${planSnapshot}]`);
  });
});
