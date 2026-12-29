/**
 * F04 — Chart contract and boundary datasets (AC-F04-9; REQ-F04-9):
 * every chart is drawn through ChartFrame with a title, accessible name and text
 * summary, no animation and no colour-only encoding; empty and single-point
 * datasets render clear states without error (2-year renders in f04-perf-2year).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  PAIN_KNEE_LEFT_5,
  TODAY,
  createMemoryAdapter,
  makeActivity,
  makePainRunReview,
  makeRunReview,
  makeStrengthReview,
  makeTestServices,
  nowOn,
  seedCoreOwner,
  seedOwnerRecords,
} from './f04-fixtures';
import {
  clean,
  figures,
  figureText,
  h1s,
  mainEl,
  mainText,
  renderAppAt,
  selectTrendsTab,
  stubFetch,
  svgAccessibleName,
  waitForCondition,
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

describe('AC-F04-9 — every chart has a title, an accessible summary, no animation and no colour-only meaning', () => {
  it('renders all populated Trends charts through ChartFrame with textual series labels', async () => {
    installFetch();
    const seed = seedCoreOwner();
    seed.adapter.seed(
      'runReviews',
      makePainRunReview(1, '2026-12-04', [PAIN_KNEE_LEFT_5], {
        feltStrength: 4,
        rpe: 7,
        challenges: ['legs_heavy', 'mental'],
      }),
    );
    seed.adapter.seed('runReviews', makeRunReview(2, '2026-12-10', { feltStrength: 2, rpe: 8 }));
    seed.adapter.seed(
      'strengthReviews',
      makeStrengthReview(3, '2026-12-05', {
        template: 'A',
        strengthFeel: 5,
        rpe: 4,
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

    renderAppAt('/trends', seed.services);
    await waitForCondition(
      () => figures().length > 0 && !/loading/i.test(mainText()) && /volume/i.test(mainText()),
      'the populated Trends charts did not load',
    );

    const tabTexts: string[] = [];
    let figureCount = 0;
    for (const tab of ['Training', 'Fitness', 'Recovery'] as const) {
      if (tab !== 'Training') {
        selectTrendsTab(tab);
      }
      await waitForCondition(
        () => figures().length > 0 && !/loading/i.test(mainText()),
        `the ${tab} Trends charts did not load`,
      );
      const tabFigures = figures();
      figureCount += tabFigures.length;

      for (const figure of tabFigures) {
        const caption = clean(figure.querySelector('figcaption')?.textContent);
        expect(caption.length, 'each chart carries a visible title').toBeGreaterThan(0);

        const svg = figure.querySelector('svg');
        expect(svg, 'ChartFrame SVG').not.toBeNull();
        if (svg !== null) {
          expect(svgAccessibleName(svg).length, `accessible name of "${caption}"`).toBeGreaterThan(
            0,
          );
        }
        expect(figureText(figure).length, `the text summary of "${caption}"`).toBeGreaterThan(
          caption.length,
        );
        expect(figureText(figure)).not.toMatch(/NaN|undefined|Infinity/);
      }

      const html = mainEl().innerHTML;
      expect(html).not.toMatch(/<animate\b|<animateTransform\b|<animateMotion\b|@keyframes/);
      expect(html).not.toMatch(/\banimate-/);
      expect(mainEl().querySelectorAll('canvas')).toHaveLength(0);
      tabTexts.push(mainText());
    }
    expect(figureCount).toBeGreaterThanOrEqual(5);

    const text = tabTexts.join(' ');
    for (const label of [
      /planned/i,
      /actual/i,
      /easy/i,
      /vdot/i,
      /readiness/i,
      /rpe/i,
      /felt|strength/i,
      /challenge/i,
      /pain/i,
    ]) {
      expect(text, `textual series/title label ${String(label)}`).toMatch(label);
    }
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-9 — empty and single-point datasets', () => {
  it('renders clear empty states with no error or fake values and writes nothing', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, nowOn(TODAY));
    renderAppAt('/trends', services);

    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the empty Trends screen did not settle',
    );

    expect(h1s()).toHaveLength(1);
    const text = mainText();
    expect(text).toMatch(/no .*(?:data|yet|recorded|history|session|plan)|nothing|appear|empty/i);
    expect(mainEl().innerHTML).not.toMatch(/NaN|undefined|Infinity/);
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.rows('weeklyReviews')).toHaveLength(0);
  });

  it('renders charts with a single activity and a single review of each kind without error', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    seedOwnerRecords(adapter);
    adapter.seed('activities', makeActivity(1, '2026-12-10', { distanceM: 6_000 }));
    adapter.seed('runReviews', makeRunReview(2, '2026-12-10', { feltStrength: 3, rpe: 6 }));
    adapter.seed(
      'strengthReviews',
      makeStrengthReview(3, '2026-12-11', { strengthFeel: 4, rpe: 5 }),
    );
    const services = makeTestServices(adapter.adapter, nowOn(TODAY));

    renderAppAt('/trends', services);
    await waitForCondition(
      () =>
        mainText().length > 0 &&
        !/loading/i.test(mainText()) &&
        !/something went wrong/i.test(mainText()),
      'the single-point Trends screen did not settle',
    );

    expect(h1s()).toHaveLength(1);
    expect(mainEl().innerHTML).not.toMatch(/NaN|undefined|Infinity/);
    expect(mainText()).not.toMatch(/storage offline|failed to fetch/i);
    for (const figure of figures()) {
      expect(figureText(figure)).not.toMatch(/NaN|undefined|Infinity/);
    }
    expect(adapter.writes).toHaveLength(0);
  });
});
