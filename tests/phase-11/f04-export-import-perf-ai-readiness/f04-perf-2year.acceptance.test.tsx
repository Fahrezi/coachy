/**
 * Phase 11 F04 — 2-year render budget (AC-F04-2; REQ-F04-3; DR-133 B4; DR-113).
 *
 * The only fixture is `generateDemoData({ seed: DEMO_SEED, startDate, weeks: 104 })` (F01). The
 * dataset is seeded into a real `LocalAdapter` over `fake-indexeddb`; each screen is rendered in
 * jsdom three times with `performance.now()` around the render + its data settle, and the median
 * is asserted **≤ 1000 ms** with the **≤ 250 ms headroom target** reported beside it. DOM node
 * count, dataset record counts and the generator's JSON size are printed as evidence (DR-113:
 * jsdom is a proxy, never a phone claim).
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { demoDatasetCounts } from '@coach/shared';
import type { AppServices } from '../../../apps/web/src/app/services';
import { matchActivities } from '../../../apps/web/src/import/match';
import { AdviceScreen } from '../../../apps/web/src/dashboard/AdviceScreen';
import { HomeDashboard } from '../../../apps/web/src/dashboard/HomeDashboard';
import { PlanView } from '../../../apps/web/src/dashboard/PlanView';
import { loadPlanRecords } from '../../../apps/web/src/dashboard/records';
import { TrendsScreen } from '../../../apps/web/src/dashboard/TrendsScreen';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  DEMO_NOW,
  DEMO_TODAY,
  TIME_ZONE,
  createLocalHarness,
  demoCollectionRecords,
  demoData104,
  demoJsonBytes,
  seedAdapter,
  totalRecords,
  type LocalHarness,
} from './f04-fixtures';

const TEXT = UI_TRANSLATION_EN;
const BUDGET_MS = 1000;
const HEADROOM_MS = 250;
const RUNS = 3;

interface FetchDouble {
  readonly urls: () => readonly string[];
  readonly nonHealthUrls: () => readonly string[];
  restore(): void;
}

function stubFetch(): FetchDouble {
  const calls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) => {
    const url = typeof input === 'string' ? input : String(input);
    calls.push(url);
    if (url.includes('/api/health')) {
      return { ok: true, status: 200, json: async () => ({ status: 'ok', service: 'coach-api' }) };
    }
    throw new Error(`network is forbidden in the F04 perf suite: ${url}`);
  }) as unknown as typeof fetch;

  return {
    urls: () => calls,
    nonHealthUrls: () => calls.filter((url) => !url.includes('/api/health')),
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

let fetchDouble: FetchDouble | null = null;
let harness: LocalHarness | null = null;

afterEach(async () => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  if (harness !== null) {
    await harness.close();
    harness = null;
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const data = demoData104();
const records = demoCollectionRecords(data, null);

/** Fresh seeded LocalAdapter services per screen; returns the services and seed duration. */
async function seededServices(): Promise<{ services: AppServices; seedMs: number }> {
  const started = performance.now();
  harness = createLocalHarness('f04-perf', DEMO_NOW);
  await seedAdapter(harness.adapter, records);
  const seedMs = performance.now() - started;
  return {
    services: { adapter: harness.adapter, now: () => DEMO_NOW, timeZone: TIME_ZONE },
    seedMs,
  };
}

interface ScreenReport {
  readonly screen: string;
  readonly runsMs: number[];
  readonly medianMs: number;
  readonly minMs: number;
  readonly maxMs: number;
  readonly domNodes: number;
  readonly seedMs: number;
  readonly headroomTargetMs: number;
  readonly headroomMet: boolean;
  readonly budgetMs: number;
}

function finishReport(
  screen: string,
  runsMs: number[],
  domNodes: number,
  seedMs: number,
): ScreenReport {
  const rounded = runsMs.map((value) => Number(value.toFixed(1)));
  const sorted = [...runsMs].sort((left, right) => left - right);
  const median = sorted[Math.floor(sorted.length / 2)] ?? Number.POSITIVE_INFINITY;
  return {
    screen,
    runsMs: rounded,
    medianMs: Number(median.toFixed(1)),
    minMs: Number((sorted[0] ?? Number.POSITIVE_INFINITY).toFixed(1)),
    maxMs: Number((sorted[sorted.length - 1] ?? Number.POSITIVE_INFINITY).toFixed(1)),
    domNodes,
    seedMs: Number(seedMs.toFixed(1)),
    headroomTargetMs: HEADROOM_MS,
    headroomMet: median <= HEADROOM_MS,
    budgetMs: BUDGET_MS,
  };
}

/** The evidence object every perf test logs (the QA report carries it verbatim). */
function logReport(report: ScreenReport, extra: Record<string, unknown> = {}): void {
  console.log(`[F04 perf] ${JSON.stringify({ ...report, ...extra })}`);
}

function expectHealthyText(text: string, screen: string): void {
  expect(text, `${screen} rendered text`).not.toMatch(/NaN|undefined|Infinity/);
  expect(text, `${screen} not loading`).not.toContain(TEXT.states.loading);
  expect(text, `${screen} not an error`).not.toContain(TEXT.states.error);
}

/* -------------------------------------------------------------------------- */
/* Fixture evidence                                                           */
/* -------------------------------------------------------------------------- */

describe('AC-F04-2 — the 2-year generator fixture is complete (report evidence)', () => {
  it('reports the 104-week dataset record counts and JSON size from generateDemoData', () => {
    const counts = demoDatasetCounts(data);
    expect(data.plan.weeks).toHaveLength(104);
    expect(counts).toStrictEqual({
      activities: 204,
      laps: 623,
      strengthSessions: 312,
      runReviews: 206,
      strengthReviews: 312,
      followUps: 312,
      weeklyReviews: 104,
      planWeeks: 104,
    });
    expect(data).not.toHaveProperty('advice');
    expect(data).not.toHaveProperty('adjustments');
    expect(data).not.toHaveProperty('drafts');

    const jsonBytes = demoJsonBytes(data);
    const collectionCounts = Object.fromEntries(
      Object.entries(records).map(([name, rows]) => [name, rows.length]),
    );
    const total = totalRecords(records);
    expect(jsonBytes).toBe(1_815_134);
    expect(total).toBe(2077);
    logReport(
      {
        screen: 'fixture',
        runsMs: [],
        medianMs: 0,
        minMs: 0,
        maxMs: 0,
        domNodes: 0,
        seedMs: 0,
        headroomTargetMs: HEADROOM_MS,
        headroomMet: true,
        budgetMs: BUDGET_MS,
      },
      {
        generator: { seed: 'DEMO_SEED', startDate: '2024-12-09', weeks: 104 },
        datasetCounts: counts,
        collectionCounts,
        totalRecords: total,
        generatorJsonBytes: jsonBytes,
      },
    );
  });
});

/* -------------------------------------------------------------------------- */
/* Screen budgets                                                             */
/* -------------------------------------------------------------------------- */

describe('AC-F04-2 — TrendsScreen 2-year render budget', () => {
  it('renders the base displays and five 7E displays with median <= 1000 ms (3 runs) and reports DOM nodes', async () => {
    fetchDouble = stubFetch();
    const { services, seedMs } = await seededServices();
    const durations: number[] = [];
    let domNodes = 0;

    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const view = render(<TrendsScreen services={services} />);
      const texts: string[] = [];
      await waitFor(
        () => {
          const text = view.container.textContent ?? '';
          if (!text.includes(TEXT.trends.volumeTitle) || !text.includes('104 weeks compared')) {
            throw new Error(`Trends training tab not ready: ${text.slice(0, 200)}`);
          }
        },
        { timeout: 20_000, interval: 1 },
      );
      texts.push(view.container.textContent ?? '');
      let figureCount = view.container.querySelectorAll('figure').length;
      const fitnessTab = view.getByRole('tab', { name: TEXT.trends.tabs.fitness });
      fireEvent.mouseDown(fitnessTab, { button: 0 });
      fireEvent.click(fitnessTab);
      await waitFor(
        () => {
          if (!(view.container.textContent ?? '').includes(TEXT.trends.easyPaceTitle)) {
            throw new Error('Trends fitness tab not ready');
          }
        },
        { timeout: 20_000, interval: 1 },
      );
      texts.push(view.container.textContent ?? '');
      figureCount += view.container.querySelectorAll('figure').length;
      const recoveryTab = view.getByRole('tab', { name: TEXT.trends.tabs.recovery });
      fireEvent.mouseDown(recoveryTab, { button: 0 });
      fireEvent.click(recoveryTab);
      await waitFor(
        () => {
          const text = view.container.textContent ?? '';
          if (
            !text.includes(TEXT.trends.readinessHistoryTitle) ||
            !text.includes(TEXT.trends.exerciseHeading) ||
            !text.includes(TEXT.trends.painMapTitle)
          ) {
            throw new Error(`Trends recovery tab not ready: ${text.slice(0, 200)}`);
          }
        },
        { timeout: 20_000, interval: 1 },
      );
      texts.push(view.container.textContent ?? '');
      durations.push(performance.now() - started);
      const text = texts.join('\n');
      expectHealthyText(text, 'Trends');
      expect(text).not.toContain(TEXT.trends.volumeEmpty);
      expect(text).not.toContain(TEXT.trends.readinessHistoryEmpty);
      expect(text).not.toContain(TEXT.trends.exerciseEmpty);
      figureCount += view.container.querySelectorAll('figure').length;
      expect(figureCount).toBeGreaterThanOrEqual(8);
      expect(text).toContain('104 weeks compared');
      domNodes = view.container.querySelectorAll('*').length;
      cleanup();
    }

    const report = finishReport('TrendsScreen', durations, domNodes, seedMs);
    logReport(report, {
      totalRecords: totalRecords(records),
      generatorJsonBytes: demoJsonBytes(data),
    });
    expect(domNodes).toBeGreaterThan(1000);
    expect(
      report.medianMs,
      `Trends median <= ${BUDGET_MS} ms: ${JSON.stringify(report)}`,
    ).toBeLessThanOrEqual(BUDGET_MS);
    expect(fetchDouble.nonHealthUrls()).toStrictEqual([]);
  }, 120_000);
});

describe('AC-F04-2 — HomeDashboard 2-year render budget', () => {
  it('renders Today, last activity, advice and adjustments with median <= 1000 ms (3 runs) and reports DOM nodes', async () => {
    fetchDouble = stubFetch();
    const { services, seedMs } = await seededServices();
    const durations: number[] = [];
    let domNodes = 0;
    let adviceShown = 0;

    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const view = render(<HomeDashboard services={services} />);
      await waitFor(
        () => {
          const text = view.container.textContent ?? '';
          if (
            !text.includes(TEXT.dashboard.todayHeading) ||
            !text.includes(TEXT.dashboard.adjustmentsHeading) ||
            !text.includes(TEXT.dashboard.lastActivityHeading)
          ) {
            throw new Error(`Home not ready: ${text.slice(0, 200)}`);
          }
        },
        { timeout: 30_000, interval: 1 },
      );
      durations.push(performance.now() - started);
      const text = view.container.textContent ?? '';
      expectHealthyText(text, 'Home');
      expect(text).not.toContain(TEXT.dashboard.todayEmpty);
      expect(text).not.toContain(TEXT.dashboard.lastActivityEmpty);

      // The fixture must render real data, never a stub/empty state: today's planned session,
      // the last activity link, and at least one stored advice line from this dataset.
      const todaySessions = data.plan.weeks
        .flatMap((week) => week.sessions)
        .filter((session) => session.date === DEMO_TODAY);
      expect(todaySessions.length, 'planned sessions on the fixture today').toBeGreaterThan(0);
      expect(text).toContain(todaySessions[0]?.title as string);
      expect(
        Array.from(view.container.querySelectorAll('a')).some((anchor) =>
          (anchor.getAttribute('href') ?? '').startsWith('/activity/'),
        ),
      ).toBe(true);

      const storedAdvice = (await harness?.adapter.list('advice')) ?? [];
      expect(storedAdvice.length, 'engine produced advice on the 2-year dataset').toBeGreaterThan(
        0,
      );
      const messages = storedAdvice
        .map((row) => (row as unknown as { message?: string }).message ?? '')
        .filter((message) => message.length > 0);
      expect(messages.some((message) => text.includes(message))).toBe(true);
      adviceShown = storedAdvice.length;

      domNodes = view.container.querySelectorAll('*').length;
      cleanup();
    }

    const report = finishReport('HomeDashboard', durations, domNodes, seedMs);
    logReport(report, {
      adviceRows: adviceShown,
      totalRecords: totalRecords(records),
      generatorJsonBytes: demoJsonBytes(data),
    });
    expect(domNodes).toBeGreaterThan(10);
    expect(
      report.medianMs,
      `Home median <= ${BUDGET_MS} ms: ${JSON.stringify(report)}`,
    ).toBeLessThanOrEqual(BUDGET_MS);
    expect(fetchDouble.nonHealthUrls()).toStrictEqual([]);
  }, 120_000);
});

describe('AC-F04-2 — PlanView 2-year render budget', () => {
  it('loads and renders all 104 plan weeks with median <= 1000 ms (3 runs) and reports DOM nodes', async () => {
    fetchDouble = stubFetch();
    const { services, seedMs } = await seededServices();
    const durations: number[] = [];
    let domNodes = 0;

    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const loaded = await loadPlanRecords(services);
      const matches = matchActivities({
        plan: loaded.plan,
        activities: loaded.activities,
        today: DEMO_TODAY,
      });
      const view = render(
        <PlanView
          plan={loaded.plan}
          matches={matches}
          activities={loaded.activities}
          runReviews={loaded.runReviews}
          strengthReviews={loaded.strengthReviews}
          skipped={loaded.skipped}
        />,
      );
      await waitFor(
        () => {
          const text = view.container.textContent ?? '';
          if (!text.includes(TEXT.plan.weeksHeading) || !text.includes('Week 104')) {
            throw new Error(`Plan not ready: ${text.slice(0, 200)}`);
          }
        },
        { timeout: 20_000, interval: 1 },
      );
      durations.push(performance.now() - started);
      const text = view.container.textContent ?? '';
      expectHealthyText(text, 'Plan');
      expect(text).not.toContain(TEXT.plan.empty);
      expect(text).toContain('Week 1');
      expect(text).toContain('Week 104');
      expect(loaded.skipped).toBe(0);
      domNodes = view.container.querySelectorAll('*').length;
      cleanup();
    }

    const report = finishReport('PlanView', durations, domNodes, seedMs);
    logReport(report, {
      planWeeks: data.plan.weeks.length,
      totalRecords: totalRecords(records),
      generatorJsonBytes: demoJsonBytes(data),
    });
    expect(domNodes).toBeGreaterThan(1000);
    expect(
      report.medianMs,
      `Plan median <= ${BUDGET_MS} ms: ${JSON.stringify(report)}`,
    ).toBeLessThanOrEqual(BUDGET_MS);
    expect(fetchDouble.nonHealthUrls()).toStrictEqual([]);
  }, 120_000);
});

describe('AC-F04-2 — AdviceScreen 2-year render budget', () => {
  it('renders every stored advice line with median <= 1000 ms (3 runs) and reports DOM nodes', async () => {
    fetchDouble = stubFetch();
    const { services, seedMs } = await seededServices();
    const durations: number[] = [];
    let domNodes = 0;
    let adviceRows = 0;

    for (let run = 0; run < RUNS; run += 1) {
      const started = performance.now();
      const view = render(<AdviceScreen services={services} />);
      await waitFor(
        () => {
          const text = view.container.textContent ?? '';
          if (
            !text.includes(TEXT.advice.listHeading) ||
            !text.includes(TEXT.advice.adjustmentsHeading)
          ) {
            throw new Error(`Advice not ready: ${text.slice(0, 200)}`);
          }
        },
        { timeout: 30_000, interval: 1 },
      );
      durations.push(performance.now() - started);
      const text = view.container.textContent ?? '';
      expectHealthyText(text, 'Advice');
      expect(text).not.toContain(TEXT.advice.engineError);

      const storedAdvice = (await harness?.adapter.list('advice')) ?? [];
      expect(storedAdvice.length, 'stored advice rows on the 2-year dataset').toBeGreaterThan(0);
      const messages = storedAdvice
        .map((row) => (row as unknown as { message?: string }).message ?? '')
        .filter((message) => message.length > 0);
      expect(messages.every((message) => text.includes(message))).toBe(true);
      adviceRows = storedAdvice.length;

      domNodes = view.container.querySelectorAll('*').length;
      cleanup();
    }

    const report = finishReport('AdviceScreen', durations, domNodes, seedMs);
    logReport(report, {
      adviceRows,
      totalRecords: totalRecords(records),
      generatorJsonBytes: demoJsonBytes(data),
    });
    expect(domNodes).toBeGreaterThan(10);
    expect(
      report.medianMs,
      `Advice median <= ${BUDGET_MS} ms: ${JSON.stringify(report)}`,
    ).toBeLessThanOrEqual(BUDGET_MS);
    expect(fetchDouble.nonHealthUrls()).toStrictEqual([]);
  }, 120_000);
});
