/**
 * F04 — the 7E 2-year render measurement (AC-F04-10; REQ-F04-10; DR-113).
 *
 * Deterministic 2-year fixture: 104 plan weeks (~312 planned sessions), 200 activities,
 * 200 run reviews and 100 strength reviews. `performance.now()` wraps the Trends render
 * plus its data settle, three runs, and the **median** is asserted <= 1000 ms in this QA
 * jsdom environment. The test prints the measured runs, the median, the DOM node count
 * and the row counts so the test report carries the honest numbers (DR-113: jsdom is
 * not a phone; no claim beyond this environment is made).
 */
/** @vitest-environment jsdom */
import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  NOW,
  TWO_YEAR_ACTIVITIES,
  TWO_YEAR_RUN_REVIEWS,
  TWO_YEAR_STRENGTH_REVIEWS,
  TWO_YEAR_WEEKS,
  buildTwoYearFixture,
  makeTestServices,
} from './f04-fixtures';
import {
  mainEl,
  mainText,
  renderAppAt,
  selectTrendsTab,
  stubFetch,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-10 — deterministic 2-year reference data renders Trends within 1000 ms', () => {
  it('reports median render ms and DOM node count for 104 weeks / 200 activities / 200 run reviews / 100 strength reviews', async () => {
    installFetch();
    const fixture = buildTwoYearFixture();
    const rowCounts = {
      weeks: fixture.plan.weeks.length,
      activities: fixture.activities.length,
      runReviews: fixture.runReviews.length,
      strengthReviews: fixture.strengthReviews.length,
    };
    expect(rowCounts).toEqual({
      weeks: TWO_YEAR_WEEKS,
      activities: TWO_YEAR_ACTIVITIES,
      runReviews: TWO_YEAR_RUN_REVIEWS,
      strengthReviews: TWO_YEAR_STRENGTH_REVIEWS,
    });

    const runs: number[] = [];
    let nodeCount = 0;

    for (let run = 0; run < 3; run += 1) {
      const services = makeTestServices(fixture.adapter.adapter, NOW);
      const started = performance.now();
      const view = renderAppAt('/trends', services);

      await waitFor(
        () => {
          const text = mainText();
          if (text.length === 0 || text.includes(UI_TRANSLATION_EN.states.loading)) {
            throw new Error('Trends is still loading');
          }
          if (mainEl().querySelectorAll('figure').length < 2) {
            throw new Error('Trends charts are not rendered yet');
          }
        },
        { timeout: 15_000, interval: 1 },
      );
      selectTrendsTab('Fitness');
      selectTrendsTab('Recovery');
      await waitFor(
        () => {
          if (mainEl().querySelectorAll('figure').length < 3) {
            throw new Error('Trends recovery charts are not rendered yet');
          }
        },
        { timeout: 15_000, interval: 1 },
      );

      runs.push(performance.now() - started);
      nodeCount = view.container.querySelectorAll('*').length;
      expect(mainText()).not.toMatch(/NaN|undefined|Infinity/);
      cleanup();
    }

    const sorted = [...runs].sort((left, right) => left - right);
    const median = sorted[1] ?? Number.POSITIVE_INFINITY;
    const report = {
      rows: rowCounts,
      domNodes: nodeCount,
      runsMs: runs.map((value) => Number(value.toFixed(1))),
      medianMs: Number(median.toFixed(1)),
      budgetMs: 1000,
    };
    // The report line is the evidence carried by the QA test output (DR-113).
    console.log(`[F04 perf] ${JSON.stringify(report)}`);

    expect(nodeCount, 'the report carries a DOM node count').toBeGreaterThan(0);
    expect(
      median,
      `Trends median of three runs must be <= 1000 ms in the QA environment; ${JSON.stringify(report)}`,
    ).toBeLessThanOrEqual(1000);
  }, 30_000);
});
