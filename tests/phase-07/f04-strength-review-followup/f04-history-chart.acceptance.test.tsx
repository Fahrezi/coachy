/**
 * F04 — previous values per exercise and the per-exercise progress chart (AC-F04-5, AC-F04-6;
 * REQ-F04-5, REQ-F04-6; Review §7C).
 *
 * Contract under test:
 * - `<ExerciseHistory reviews exerciseId />` shows the **last two attempts** of the same
 *   `exerciseId` (reps × weight per set, `repsInReserve`, `extraSetsPossible`, form) and a
 *   "no history yet" state on a first-ever exercise — another exercise's numbers never leak in;
 * - `<ExerciseChart sessions exerciseId />` is a hand-written inline `<svg>` (no chart library)
 *   plotting weight (kg) and reps over sessions, **ascending by date** regardless of input
 *   order, with an accessible text summary (`<title>`/`<desc>`, an aria label or a
 *   visually-hidden table) that names both series, an empty state, no fixed width above 320 px,
 *   and it survives malformed history without a `NaN` or a crash.
 *
 * Everything is injected (DR-86); no store, no clock, no network. jsdom, not a browser (DR-85).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';

import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import {
  ATTEMPT_MIDDLE_ID,
  ATTEMPT_OLDEST_ID,
  ATTEMPT_RECENT_ID,
  EXERCISE_ID,
  OTHER_EXERCISE_ID,
  attempt,
  attemptReview,
  chartSession,
  createF04Harness,
  setRow,
} from './f04-fixtures';
import {
  EMPTY_HISTORY_PATTERN,
  appConsoleCalls,
  emptyHistoryCopy,
  installTripwires,
  renderChart,
  renderHistory,
  svgFacts,
  visibleText,
  type SvgFacts,
} from './f04-dom';

/** A number as a token, tolerant of "45 kg" and "45kg" alike (but never matching 045 or 145). */
function numberPattern(value: number): RegExp {
  return new RegExp(`(^|\\D)${String(value)}(\\D|$)`);
}

/** REQ-F04-6: the chart must fit 375 px — no fixed pixel width above 320 px. */
function expectFluidChart(facts: SvgFacts): void {
  if (facts.svg === null) {
    return;
  }

  const width = facts.svg.getAttribute('width');

  if (width !== null) {
    const numeric = Number.parseFloat(width);

    if (Number.isFinite(numeric)) {
      expect(numeric, 'REQ-F04-6: the chart has no fixed width above 320 px').toBeLessThanOrEqual(
        320,
      );
    }
  }
}

describe('AC-F04-5 — ExerciseHistory shows the last two attempts of the same exercise', () => {
  it('shows the two newest attempts (sets, repsInReserve, extraSetsPossible, form) and never the oldest or another exercise', () => {
    const harness = createF04Harness();
    const oldest = attemptReview(ATTEMPT_OLDEST_ID, '2026-12-01', [
      attempt(EXERCISE_ID, [setRow(6, 33)], {
        repsInReserve: 3,
        extraSetsPossible: 2,
        form: 'breaking_down',
      }),
    ]);
    const middle = attemptReview(ATTEMPT_MIDDLE_ID, '2026-12-04', [
      attempt(EXERCISE_ID, [setRow(8, 40, 1), setRow(8, 42, 2)], {
        repsInReserve: 1,
        extraSetsPossible: 0,
        form: 'ok',
      }),
      attempt(OTHER_EXERCISE_ID, [setRow(8, 55)]),
    ]);
    const recent = attemptReview(ATTEMPT_RECENT_ID, '2026-12-06', [
      attempt(EXERCISE_ID, [setRow(8, 45)], {
        repsInReserve: 2,
        extraSetsPossible: 1,
        form: 'clean',
      }),
      attempt(OTHER_EXERCISE_ID, [setRow(8, 56)]),
    ]);

    const { container } = renderHistory(harness.services, [recent, middle, oldest], EXERCISE_ID);
    const text = visibleText(container);

    // The two newest attempts of this exercise: both weights of the middle attempt, the newest.
    expect(text, 'the newest attempt weight is shown').toMatch(numberPattern(45));
    expect(text, 'the second-newest attempt sets are shown').toMatch(numberPattern(40));
    expect(text, 'every set of an attempt is shown').toMatch(numberPattern(42));

    // The oldest attempt is outside the last two, and another exercise is never shown.
    expect(text, 'only the last two attempts are shown (33 kg is the third-oldest)').not.toMatch(
      numberPattern(33),
    );
    expect(text, 'the third-oldest attempt form is not shown').not.toContain(
      REVIEW_TRANSLATION_EN.strengthForm.breaking_down,
    );
    expect(text, 'another exercise of the same review is ignored').not.toMatch(numberPattern(55));
    expect(text).not.toMatch(numberPattern(56));

    // The effort answers of the shown attempts.
    expect(text, 'repsInReserve of the newest attempt').toMatch(numberPattern(2));
    expect(text, 'the recent attempt forms are named as words').toContain(
      REVIEW_TRANSLATION_EN.strengthForm.clean,
    );
    expect(text).toContain(REVIEW_TRANSLATION_EN.strengthForm.ok);
  });

  it('renders the "no history yet" state for a first-ever exercise', () => {
    const harness = createF04Harness();
    const copy = emptyHistoryCopy();

    expect(copy.length, 'REVIEW_UI_EN carries the "no history yet" copy').toBeGreaterThan(0);

    const empty = renderHistory(harness.services, [], EXERCISE_ID);
    const emptyText = visibleText(empty.container);

    expect(emptyText, 'a first session says there is no history yet').toMatch(
      EMPTY_HISTORY_PATTERN,
    );
    expect(emptyText).not.toMatch(numberPattern(45));

    // Reviews that only logged a different exercise are no history for this one either.
    const otherOnly = attemptReview(ATTEMPT_RECENT_ID, '2026-12-06', [
      attempt(OTHER_EXERCISE_ID, [setRow(8, 45)]),
    ]);
    const other = renderHistory(harness.services, [otherOnly], EXERCISE_ID);

    expect(visibleText(other.container), 'another exercise is not this exercise’s history').toMatch(
      EMPTY_HISTORY_PATTERN,
    );
  });
});

describe('AC-F04-6 — the progress chart: inline SVG, both series, accessible summary', () => {
  it('renders an empty state with no plotted marks for zero sessions', () => {
    const harness = createF04Harness();
    const { container } = renderChart(harness.services, [], EXERCISE_ID);
    const facts = svgFacts(container);

    expect(facts.svg === null || facts.markCount === 0, 'an empty chart plots no marks').toBe(true);

    const text = visibleText(container);

    expect(text.length, 'an empty chart states its empty state').toBeGreaterThan(0);
    expect(/[A-Za-z]{2,}/.test(text), 'the empty state is words, not a bare empty svg').toBe(true);
    expect(container.innerHTML, 'no NaN leaks into an empty chart').not.toMatch(/NaN/);
  });

  it('plots one session with weight and reps both encoded and named in an accessible summary', () => {
    const harness = createF04Harness();
    const { container } = renderChart(
      harness.services,
      [chartSession('2026-12-06', 8, 45)],
      EXERCISE_ID,
    );
    const facts = svgFacts(container);

    expect(facts.svg, 'REQ-F04-6: the chart is an inline <svg>').not.toBeNull();
    expect(facts.markCount, 'weight and reps are both plotted').toBeGreaterThanOrEqual(2);
    expect(
      facts.hasAccessibleSummary,
      'REQ-F04-6: an accessible text summary (<title>/<desc>, aria label or hidden table)',
    ).toBe(true);

    const summary = facts.summary;

    expect(summary).toContain('2026-12-06');
    expect(summary, 'the weight value is in the summary').toMatch(numberPattern(45));
    expect(summary, 'the reps value is in the summary').toMatch(numberPattern(8));
    expect(summary, 'weight is named (kg)').toMatch(/kg|weight/i);
    expect(summary, 'reps are named').toMatch(/rep/i);
    expect(container.innerHTML).not.toMatch(/NaN/);
    expectFluidChart(facts);
  });

  it('plots three sessions ascending by date regardless of input order, with both series named', () => {
    const harness = createF04Harness();
    const oldest = chartSession('2026-12-01', 6, 30);
    const middle = chartSession('2026-12-05', 8, 40);
    const newest = chartSession('2026-12-09', 10, 50);

    // Shuffled input: the chart must still be ascending by date.
    const shuffled = renderChart(harness.services, [newest, oldest, middle], EXERCISE_ID);
    const ascending = renderChart(harness.services, [oldest, middle, newest], EXERCISE_ID);
    const facts = svgFacts(shuffled.container);
    const ordered = svgFacts(ascending.container);

    expect(facts.svg, 'an inline <svg> renders three sessions').not.toBeNull();
    expect(facts.markCount, 'the chart plots marks').toBeGreaterThan(0);
    expect(facts.hasAccessibleSummary, 'an accessible summary is present').toBe(true);

    const summary = facts.summary;
    const first = summary.indexOf('2026-12-01');
    const second = summary.indexOf('2026-12-05');
    const third = summary.indexOf('2026-12-09');

    expect(first, 'the oldest date is in the summary').toBeGreaterThanOrEqual(0);
    expect(second, 'dates ascend in the summary (oldest before middle)').toBeGreaterThan(first);
    expect(third, 'dates ascend in the summary (middle before newest)').toBeGreaterThan(second);

    for (const value of [30, 40, 50]) {
      expect(summary, `weight ${String(value)} is in the summary`).toMatch(numberPattern(value));
    }

    expect(summary, 'weight is named (kg)').toMatch(/kg|weight/i);
    expect(summary, 'reps are named').toMatch(/rep/i);

    // Input order cannot change what is rendered: same summary, same plotted x positions.
    expect(facts.summary, 'sessions are ordered by date, not by input order').toBe(ordered.summary);
    expect([...facts.xs].sort((left, right) => left - right)).toEqual(
      [...ordered.xs].sort((left, right) => left - right),
    );

    if (facts.xs.length > 0) {
      expect(
        new Set(facts.xs.map((value) => Math.round(value))).size,
        'each session is plotted at its own x position',
      ).toBeGreaterThanOrEqual(3);
    }

    expect(shuffled.container.innerHTML).not.toMatch(/NaN/);
    expectFluidChart(facts);
  });

  it('renders malformed history without throwing, without NaN and without a log or a network call', () => {
    const tripwires = installTripwires();
    const harness = createF04Harness();
    const malformed = [
      { date: 'not-a-date', sets: [] },
      {
        date: '2026-12-06',
        sets: [
          {
            setNo: 1,
            plannedReps: 8,
            plannedWeightKg: null,
            reps: Number.NaN,
            weightKg: Number.NaN,
            done: true,
          },
        ],
      },
      { date: '2026-12-07', sets: [] },
    ];

    let container: HTMLElement | null = null;
    let thrown: unknown;

    try {
      container = renderChart(harness.services, malformed, EXERCISE_ID).container;
    } catch (error) {
      thrown = error;
    }

    expect(thrown, `malformed history must not crash the chart, threw: ${String(thrown)}`).toBe(
      undefined,
    );
    expect(container, 'something rendered for malformed history').not.toBeNull();

    const rendered = container as HTMLElement;

    expect(rendered.innerHTML, 'no NaN coordinate reaches the markup').not.toMatch(/NaN/);
    expect(rendered.innerHTML, 'no Infinity coordinate reaches the markup').not.toMatch(/Infinity/);

    const facts = svgFacts(rendered);

    for (const value of facts.xs) {
      expect(Number.isFinite(value), `every plotted x is finite (got ${String(value)})`).toBe(true);
    }

    expect(appConsoleCalls(tripwires.consoleCalls), 'nothing is logged').toEqual([]);
    expect(tripwires.networkCalls, 'the chart calls no network').toEqual([]);

    tripwires.restore();
  });
});
