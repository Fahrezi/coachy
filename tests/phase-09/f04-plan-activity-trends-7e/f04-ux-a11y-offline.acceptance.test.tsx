/**
 * F04 — UX, accessibility, offline, loading/error/empty states, malformed rows,
 * and free-text security across Plan, Activity detail, Strength and Trends
 * (AC-F04-11, AC-F04-12; REQ-F04-11, REQ-F04-12; DR-110 A/E/F; Review §4).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SyncableRecord } from '@coach/storage';
import { formatPace } from '@coach/shared';

import { FLAGS } from '../../../apps/web/src/config/flags';

import {
  NOW,
  PAIN_KNEE_LEFT_5,
  SEED_TIME,
  SESSION_W1_LONG,
  SESSION_W1_STRENGTH,
  SUNDAY_NOW,
  XSS_IMG,
  XSS_PAYLOAD,
  createMemoryAdapter,
  makeActivity,
  makePainRunReview,
  makeStrengthReview,
  makeSyntheticPlan,
  makeTestServices,
  renameSession,
  seedOwnerRecords,
  ulid,
  type MemoryAdapterDouble,
  type TestServices,
} from './f04-fixtures';
import {
  alertsIn,
  buttonName,
  buttonsIn,
  buttonsMatching,
  click,
  expectViewportHygiene,
  flush,
  h1s,
  linkHrefs,
  mainEl,
  mainText,
  openSession,
  renderAppAt,
  stubFetch,
  svgAccessibleName,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

const ACTIVITY_DATE = '2026-11-30';
const ACTIVITY_NOTE = 'Felt steady on the flat.';

interface UiCase {
  readonly adapter: MemoryAdapterDouble;
  readonly services: TestServices;
  readonly activityId: string;
}

function seedUiCase(nowIso = NOW): UiCase {
  const adapter = createMemoryAdapter();
  seedOwnerRecords(adapter);
  const activity = makeActivity(2_100, ACTIVITY_DATE, {
    source: 'fit',
    distanceM: 10_000,
    movingTimeS: 3_000,
    avgHr: 148,
    maxHr: 172,
    cadence: 180,
    elevationGainM: 125,
    rpe: 7,
    painFlag: true,
    note: ACTIVITY_NOTE,
    plannedSessionId: SESSION_W1_LONG.id,
    laps: [
      { index: 1, distanceM: 1_000, durationS: 305, avgHr: 142 },
      { index: 2, distanceM: 1_000, durationS: 298, avgHr: 146 },
    ],
  });
  adapter.seed('activities', activity);
  adapter.seed(
    'runReviews',
    makePainRunReview(2_101, ACTIVITY_DATE, [PAIN_KNEE_LEFT_5], {
      plannedSessionId: SESSION_W1_LONG.id,
      activityId: activity.id,
      feltStrength: 4,
      rpe: 7,
      challenges: ['legs_heavy', 'mental'],
    }),
  );
  adapter.seed(
    'strengthReviews',
    makeStrengthReview(2_102, '2026-12-01', {
      plannedSessionId: SESSION_W1_STRENGTH.id,
      template: 'A',
      strengthFeel: 4,
      rpe: 6,
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          skipped: false,
          sets: [
            {
              setNo: 1,
              plannedReps: 8,
              plannedWeightKg: 40,
              reps: 8,
              weightKg: 40,
              done: true,
            },
          ],
          repsInReserve: 2,
        },
      ],
    }),
  );

  return { adapter, services: makeTestServices(adapter.adapter, nowIso), activityId: activity.id };
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-12 — 375 px, 44 px targets and dark/light classes on every F04 screen', () => {
  it('keeps Plan, Activity, Strength, Trends and the Home weekly card inside 375 px with 44 px targets and dark:', async () => {
    installFetch();

    const cases: {
      path: (seed: UiCase) => string;
      ready: () => boolean;
      sunday?: boolean;
    }[] = [
      {
        path: () => '/plan',
        ready: () => mainText().includes(SESSION_W1_LONG.title),
      },
      {
        path: (seed) => `/activity/${seed.activityId}`,
        ready: () => mainText().includes(ACTIVITY_NOTE),
      },
      {
        path: () => '/strength',
        ready: () => mainText().includes('Squat or leg press'),
      },
      {
        path: () => '/trends',
        ready: () => /volume/i.test(mainText()),
      },
      {
        path: () => '/',
        ready: () => /energy/i.test(mainText()) && buttonsMatching(/save/i).length > 0,
        sunday: true,
      },
    ];

    for (const entry of cases) {
      const seed = seedUiCase(entry.sunday === true ? SUNDAY_NOW : NOW);
      const path = entry.path(seed);
      const view = renderAppAt(path, seed.services);
      await waitForCondition(entry.ready, `screen ${path} did not render its data`);
      expectViewportHygiene(view.container);
      expect(view.container.innerHTML, 'semantic token surfaces').toContain('var(--');
      expect(view.container.innerHTML, 'no dark utility pairs').not.toMatch(/\bdark:[a-z-]/);
      cleanup();
    }
  });
});

describe('AC-F04-12 — keyboard, one h1, one main, accessible charts and text meaning', () => {
  it('keeps every control keyboard reachable with an accessible name and charts labelled', async () => {
    installFetch();
    const routes: { path: (seed: UiCase) => string; ready: () => boolean }[] = [
      { path: () => '/plan', ready: () => mainText().includes(SESSION_W1_LONG.title) },
      {
        path: (seed) => `/activity/${seed.activityId}`,
        ready: () => mainText().includes(ACTIVITY_NOTE),
      },
      { path: () => '/strength', ready: () => mainText().includes('Squat or leg press') },
      { path: () => '/trends', ready: () => /volume/i.test(mainText()) },
    ];

    for (const entry of routes) {
      const seed = seedUiCase();
      const view = renderAppAt(entry.path(seed), seed.services);
      await waitForCondition(entry.ready, `screen ${entry.path(seed)} did not load`);
      expect(h1s(), 'one h1 per page').toHaveLength(1);
      expect(document.querySelectorAll('main'), 'one main landmark').toHaveLength(1);

      for (const button of buttonsIn()) {
        expect(buttonName(button).length, 'every button has an accessible name').toBeGreaterThan(0);
        if (button.closest('[role="radiogroup"], [role="tablist"]') !== null) continue;
        expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      }
      for (const element of Array.from(
        mainEl().querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
      )) {
        if (element.closest('[role="radiogroup"], [role="tablist"]') !== null) continue;
        expect(element.getAttribute('tabindex'), 'nothing removes keyboard focus').not.toBe('-1');
      }
      expect(mainEl().querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);

      const focusable = mainEl().querySelector<HTMLElement>('button, a, input, select, textarea');
      if (focusable !== null) {
        focusable.focus();
        expect(document.activeElement).toBe(focusable);
      } else {
        // Only the read-only Trends screen has nothing to operate; every other screen offers a
        // keyboard-focusable control and none may carry tabindex="-1" (checked above).
        expect(
          entry.path(seed),
          'a screen with no focusable control must be the read-only Trends screen',
        ).toBe('/trends');
      }

      for (const svg of Array.from(mainEl().querySelectorAll('svg[role="img"]'))) {
        expect(
          svgAccessibleName(svg).length,
          `accessible name on chart in ${entry.path(seed)}`,
        ).toBeGreaterThan(0);
      }
      expect(view.container.innerHTML).not.toMatch(/NaN|undefined/);
      cleanup();
    }
  });
});

describe('AC-F04-11 — loading, error with Retry, and empty states on every screen', () => {
  it('shows a loading line, then an error line with Retry that recovers, on Plan, Activity, Strength and Trends', async () => {
    installFetch();
    const screens: {
      name: string;
      path: (seed: UiCase) => string;
      ready: () => boolean;
    }[] = [
      {
        name: 'Plan',
        path: () => '/plan',
        ready: () => mainText().includes(SESSION_W1_LONG.title),
      },
      {
        name: 'Activity',
        path: (seed) => `/activity/${seed.activityId}`,
        ready: () => mainText().includes(ACTIVITY_NOTE),
      },
      {
        name: 'Strength',
        path: () => '/strength',
        ready: () => mainText().includes('Squat or leg press'),
      },
      {
        name: 'Trends',
        path: () => '/trends',
        ready: () => /volume/i.test(mainText()),
      },
    ];

    for (const screen of screens) {
      const seed = seedUiCase();

      seed.adapter.setLoadGate(new Promise<void>(() => undefined));
      renderAppAt(screen.path(seed), seed.services);
      await waitForCondition(
        () => /loading/i.test(mainText()),
        `${screen.name} did not show a loading line while the read was pending`,
      );
      cleanup();

      seed.adapter.setLoadGate(Promise.resolve(), true);
      renderAppAt(screen.path(seed), seed.services);
      await waitForCondition(
        () => buttonsMatching(/retry/i).length > 0,
        `${screen.name} did not show an error line with Retry`,
      );
      expect(alertsIn().length, `${screen.name} error line is an alert`).toBeGreaterThan(0);
      expect(mainText()).not.toMatch(/storage offline|failed to fetch/i);
      expect(h1s()).toHaveLength(1);

      seed.adapter.setLoadGate(null);
      for (const retry of buttonsMatching(/retry/i)) {
        click(retry);
      }
      await waitForCondition(screen.ready, `${screen.name} did not recover after Retry`);
      cleanup();
    }
  });

  it('renders honest empty states on Trends and Strength and writes nothing', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, NOW);

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the empty Trends screen did not settle',
    );
    expect(mainText()).toMatch(
      /no .*(?:data|yet|recorded|history|session|plan)|nothing|appear|empty/i,
    );
    expect(adapter.writes).toHaveLength(0);
    cleanup();

    renderAppAt('/strength', services);
    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the empty Strength screen did not settle',
    );
    expect(mainText()).toMatch(
      /no .*(?:strength|session|plan|recent)|nothing|not recorded|none yet/i,
    );
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.deletes).toHaveLength(0);
  });

  it('skips malformed stored rows with the honest “some records could not be read” line', async () => {
    installFetch();
    const seed = seedUiCase();
    const malformedActivity = {
      id: ulid(9_501),
      schemaVersion: 1,
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
      deletedAt: null,
      localDate: '2026-12-01',
      distanceM: 'bad',
    } as unknown as SyncableRecord;
    const malformedRunReview = {
      id: ulid(9_502),
      schemaVersion: 1,
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
      deletedAt: null,
      sessionDate: '2026-12-01',
      feltStrength: 'bad',
    } as unknown as SyncableRecord;
    const malformedStrengthReview = {
      id: ulid(9_503),
      schemaVersion: 1,
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
      deletedAt: null,
      date: '2026-12-01',
      strengthFeel: 'bad',
    } as unknown as SyncableRecord;
    seed.adapter.seed('activities', malformedActivity);
    seed.adapter.seed('runReviews', malformedRunReview);
    seed.adapter.seed('strengthReviews', malformedStrengthReview);

    renderAppAt('/plan', seed.services);
    await waitForMainText(SESSION_W1_LONG.title, 'Plan did not render its valid rows');
    expect(mainText()).toMatch(/some records could not be read/i);
    expect(seed.adapter.writes).toHaveLength(0);
    cleanup();

    renderAppAt('/trends', seed.services);
    await waitForCondition(
      () => /volume/i.test(mainText()) && /actual\s*10\s*km/i.test(mainText()),
      'Trends did not render its valid rows',
    );
    const trendsText = mainText();
    expect(trendsText).toMatch(/some records could not be read/i);
    expect(trendsText, 'the valid 10 km activity is still counted').toMatch(/actual\s*10\s*km/i);
    expect(trendsText, 'the malformed activity is skipped, never counted').not.toMatch(
      /actual\s*1[12]\s*km/i,
    );
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-11/AC-F04-12 — offline, no console output, no AI and free text as text', () => {
  it('makes no network call and logs nothing on the F04 screens and Home', async () => {
    const double = installFetch();
    expect(FLAGS.ai_coach).toBe(false);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    const seed = seedUiCase();
    const routes = [
      { path: '/plan', ready: SESSION_W1_LONG.title },
      { path: `/activity/${seed.activityId}`, ready: ACTIVITY_NOTE },
      { path: '/strength', ready: 'Squat or leg press' },
    ];
    for (const route of routes) {
      renderAppAt(route.path, seed.services);
      await waitForMainText(route.ready, `${route.path} did not render`);
      expect(double.nonHealthUrls(), 'no network call escaped').toEqual([]);
      expect(double.calls.length, `${route.path} makes no fetch at all`).toBe(0);
      const surface = mainText();
      expect(surface).not.toMatch(/\bai coach\b|\bcoach tab\b|gateway|openai|api[ _-]?key/i);
      expect(linkHrefs()).toEqual(expect.not.arrayContaining(['/coach', '/ai']));
      cleanup();
    }

    renderAppAt('/trends', seed.services);
    await waitForCondition(() => /volume/i.test(mainText()), 'Trends did not render');
    expect(double.nonHealthUrls()).toEqual([]);
    expect(double.calls.length).toBe(0);
    cleanup();

    const sundaySeed = seedUiCase(SUNDAY_NOW);
    renderAppAt('/', sundaySeed.services);
    await waitForCondition(
      () => /energy/i.test(mainText()) && /Today/i.test(mainText()),
      'Home and the weekly card did not render',
    );
    expect(double.nonHealthUrls()).toEqual([]);
    expect(double.calls.length).toBe(0);
    expect(mainText()).not.toMatch(/\bai coach\b|\bcoach tab\b|gateway|openai|api[ _-]?key/i);
    expect(mainEl().querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('renders markup in a session title, activity note and review text as plain text, never as markup', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const plan = renameSession(makeSyntheticPlan(), SESSION_W1_LONG.id, `${XSS_PAYLOAD} long run`);
    seedOwnerRecords(adapter, { plan });
    const activity = makeActivity(2_500, ACTIVITY_DATE, {
      note: `${XSS_IMG} note`,
      plannedSessionId: SESSION_W1_LONG.id,
    });
    adapter.seed('activities', activity);
    adapter.seed(
      'runReviews',
      makePainRunReview(2_501, ACTIVITY_DATE, [PAIN_KNEE_LEFT_5], {
        plannedSessionId: SESSION_W1_LONG.id,
        activityId: activity.id,
        feltStrength: 4,
        rpe: 7,
        challenges: ['legs_heavy', 'mental'],
        note: `${XSS_PAYLOAD} review`,
      }),
    );
    const services = makeTestServices(adapter.adapter, NOW);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);

    const planView = renderAppAt('/plan', services);
    await waitForCondition(
      () => mainText().includes(`${XSS_PAYLOAD} long run`),
      'the markup session title did not render as text on Plan',
    );
    expect(planView.container.querySelectorAll('script')).toHaveLength(0);
    expect(planView.container.querySelector('img[src="x"]')).toBeNull();
    expect(planView.container.querySelector('[onerror]')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();

    openSession(`${XSS_PAYLOAD} long run`);
    await waitForCondition(
      () => mainText().includes(formatPace(420)),
      'the session detail did not open',
    );
    expect(planView.container.querySelectorAll('script')).toHaveLength(0);
    expect(planView.container.querySelector('[onerror]')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();
    cleanup();

    const activityView = renderAppAt(`/activity/${activity.id}`, services);
    await waitForCondition(
      () => mainText().includes(`${XSS_IMG} note`),
      'the markup activity note did not render as text',
    );
    expect(activityView.container.querySelectorAll('script')).toHaveLength(0);
    expect(activityView.container.querySelector('img[src="x"]')).toBeNull();
    expect(activityView.container.querySelector('[onerror]')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();
    cleanup();

    renderAppAt('/trends', services);
    await waitForCondition(
      () => /volume/i.test(mainText()) && !/loading/i.test(mainText()),
      'Trends did not load for the free-text security check',
    );
    await flush();
    expect(mainEl().querySelectorAll('script, img[src="x"], [onerror]')).toHaveLength(0);
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
