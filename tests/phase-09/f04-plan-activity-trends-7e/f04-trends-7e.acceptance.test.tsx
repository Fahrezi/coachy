/**
 * F04 — Review 7E displays on Trends: felt-strength/RPE chart, pain map grouped by
 * area and side with a per-area timeline, challenge frequency (6 weeks), per-exercise
 * strength progress and readiness history (AC-F04-6; REQ-F04-6).
 *
 * Pain levels, pain labels and readiness reasons come from the shared/engine oracles.
 * Challenge labels and felt-strength words come from `REVIEW_TRANSLATION_EN`.
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_TRANSLATION_EN, type PainEntry } from '@coach/shared';

import { exerciseName } from '../../../apps/web/src/reviews/strength/templates';

import {
  NOW,
  PAIN_KNEE_LEFT_5,
  createMemoryAdapter,
  makePainRunReview,
  makeRunReview,
  makeStrengthReview,
  makeTestServices,
  oracleReadiness,
  reasonShown,
  seedOwnerRecords,
} from './f04-fixtures';
import {
  clean,
  figures,
  figureText,
  hasAncestorWithSvg,
  mainEl,
  mainText,
  nearCount,
  nestedContainerWith,
  numberPattern,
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

describe('AC-F04-6 — felt-strength/RPE chart, pain map and challenge frequency', () => {
  it('draws a felt-strength and RPE chart from runReviews and strengthReviews with accessible text', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    seedOwnerRecords(adapter);
    adapter.seed('runReviews', makeRunReview(1, '2026-12-01', { feltStrength: 4, rpe: 6 }));
    adapter.seed('runReviews', makeRunReview(2, '2026-12-08', { feltStrength: 2, rpe: 9 }));
    adapter.seed(
      'strengthReviews',
      makeStrengthReview(3, '2026-12-05', { template: 'A', strengthFeel: 5, rpe: 4 }),
    );
    const services = makeTestServices(adapter.adapter, NOW);

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    await waitForCondition(
      () =>
        figures().some((figure) => /felt|strength/i.test(figureText(figure))) &&
        /rpe|effort/i.test(mainText()),
      'the felt-strength/RPE chart did not load',
    );

    const feltFigures = figures().filter((figure) => /felt|strength/i.test(figureText(figure)));
    expect(feltFigures.length).toBeGreaterThan(0);
    const joined = feltFigures.map((figure) => figureText(figure)).join(' ');
    expect(joined).toMatch(/rpe|effort/i);
    expect(joined).not.toMatch(/NaN|undefined|Infinity/);

    for (const figure of feltFigures) {
      const svg = figure.querySelector('svg');
      expect(svg).not.toBeNull();
      if (svg !== null) {
        expect(svgAccessibleName(svg).length).toBeGreaterThan(0);
      }
      const caption = clean(figure.querySelector('figcaption')?.textContent);
      expect(caption.length).toBeGreaterThan(0);
      expect(figureText(figure).length).toBeGreaterThan(caption.length);
    }

    const text = mainText();
    expect(text).toMatch(/strength/i);
    const feelTokens = [
      REVIEW_TRANSLATION_EN.feltStrength.strong,
      REVIEW_TRANSLATION_EN.feltStrength.weak,
      REVIEW_TRANSLATION_EN.feltStrength.very_strong,
      '2026-12-01',
      '2026-12-05',
      '2026-12-08',
    ];
    expect(
      feelTokens.some((token) => text.includes(token)),
      'the reviews appear in the chart text',
    ).toBe(true);
    expect(adapter.writes).toHaveLength(0);
  });

  it('groups pain entries by area and side, lists every field and draws a per-area timeline', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    seedOwnerRecords(adapter);
    const painEntries: PainEntry[] = [
      { area: 'knee', side: 'left', severity: 7, effect: 'none' },
      { area: 'knee', side: 'right', severity: 8, effect: 'none' },
      { area: 'hamstring', side: 'left', severity: 9, effect: 'none' },
    ];
    adapter.seed('runReviews', makePainRunReview(1, '2026-12-04', painEntries));
    adapter.seed(
      'runReviews',
      makePainRunReview(2, '2026-12-12', [
        { area: 'knee', side: 'left', severity: 3, effect: 'none' },
      ]),
    );
    const services = makeTestServices(adapter.adapter, NOW);

    const knee = REVIEW_TRANSLATION_EN.bodyAreas.knee;
    const hamstring = REVIEW_TRANSLATION_EN.bodyAreas.hamstring;
    const left = REVIEW_TRANSLATION_EN.painSides.left;
    const right = REVIEW_TRANSLATION_EN.painSides.right;

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    await waitForCondition(
      () => mainText().includes(knee) && mainText().includes('2026-12-12'),
      'the pain map did not load',
    );

    const text = mainText();
    expect(text).toContain(knee);
    expect(text).toContain(hamstring);
    expect(text).toContain(left);
    expect(text).toContain(right);
    expect(text).toContain('2026-12-04');
    expect(text).toContain('2026-12-12');

    for (const severity of [7, 8, 9, 3]) {
      expect(numberPattern(severity).test(text), `pain severity ${severity}`).toBe(true);
    }
    expect(text).toMatch(/pain/i);
    expect(text).toMatch(/niggle/i);

    expect(
      nestedContainerWith([knee, left, right]),
      'the knee group holds both left and right entries',
    ).not.toBeNull();
    expect(
      nestedContainerWith([hamstring, left]),
      'the hamstring group carries its side',
    ).not.toBeNull();

    const kneeTimeline = nestedContainerWith([knee, '2026-12-04', '2026-12-12']);
    expect(kneeTimeline, 'the knee timeline holds both dates').not.toBeNull();
    expect(numberPattern(7).test(clean(kneeTimeline?.textContent)), 'a knee severity point').toBe(
      true,
    );
    expect(
      nestedContainerWith([hamstring, '2026-12-04']),
      'the hamstring timeline holds its date',
    ).not.toBeNull();
    expect(adapter.writes).toHaveLength(0);
  });

  it('counts challenge frequency for the last 6 weeks only, with the shared translation labels', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    seedOwnerRecords(adapter);
    adapter.seed(
      'runReviews',
      makeRunReview(1, '2026-11-20', { challenges: ['legs_heavy', 'mental'] }),
    );
    adapter.seed('runReviews', makeRunReview(2, '2026-12-05', { challenges: ['legs_heavy'] }));
    adapter.seed(
      'runReviews',
      makeRunReview(3, '2026-12-12', { challenges: ['legs_heavy', 'breathing'] }),
    );
    // 2026-09-01 is outside the 6-week window and must not count.
    adapter.seed('runReviews', makeRunReview(4, '2026-09-01', { challenges: ['stomach'] }));
    const services = makeTestServices(adapter.adapter, NOW);

    const legs = REVIEW_TRANSLATION_EN.challenges.legs_heavy.label;
    const mental = REVIEW_TRANSLATION_EN.challenges.mental.label;
    const breathing = REVIEW_TRANSLATION_EN.challenges.breathing.label;
    const stomach = REVIEW_TRANSLATION_EN.challenges.stomach.label;

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    await waitForCondition(
      () => /challenge/i.test(mainText()) && mainText().includes(legs),
      'the challenge frequency display did not load',
    );

    const text = mainText();
    expect(nearCount(text, legs, 3), 'legs_heavy count 3').toBe(true);
    expect(nearCount(text, mental, 1), 'mental count 1').toBe(true);
    expect(nearCount(text, breathing, 1), 'breathing count 1').toBe(true);
    expect(
      nearCount(text, stomach, 1),
      'a challenge recorded 104 days ago must not be counted in the last 6 weeks',
    ).toBe(false);
    expect(adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-6 — per-exercise strength progress and readiness history', () => {
  it('shows weight, reps and repsInReserve progress per exercise and reuses the ExerciseChart pattern', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    seedOwnerRecords(adapter);
    adapter.seed(
      'strengthReviews',
      makeStrengthReview(1, '2026-12-01', {
        template: 'A',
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
            repsInReserve: 3,
          },
          {
            exerciseId: 'romanian-deadlift',
            skipped: false,
            sets: [
              {
                setNo: 1,
                plannedReps: 8,
                plannedWeightKg: 30,
                reps: 8,
                weightKg: 30,
                done: true,
              },
            ],
            repsInReserve: 2,
          },
        ],
      }),
    );
    adapter.seed(
      'strengthReviews',
      makeStrengthReview(2, '2026-12-08', {
        template: 'A',
        exercises: [
          {
            exerciseId: 'squat-or-leg-press',
            skipped: false,
            sets: [
              {
                setNo: 1,
                plannedReps: 8,
                plannedWeightKg: 45,
                reps: 8,
                weightKg: 45,
                done: true,
              },
            ],
            repsInReserve: 2,
          },
        ],
      }),
    );
    const services = makeTestServices(adapter.adapter, NOW);

    const squat = exerciseName('squat-or-leg-press');
    const deadlift = exerciseName('romanian-deadlift');

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    await waitForCondition(
      () => mainText().includes(squat) && mainText().includes(deadlift),
      'the per-exercise strength progress display did not load',
    );

    const text = mainText();
    expect(text).toContain(squat);
    expect(text).toContain(deadlift);
    expect(text).toMatch(/weight/i);
    expect(text).toMatch(/reps/i);
    expect(text).toMatch(/reps in reserve|rir/i);

    expect(
      nestedContainerWith([squat, '40', '45']),
      'the squat progress shows both weights',
    ).not.toBeNull();
    expect(
      nestedContainerWith([deadlift, '30']),
      'the Romanian deadlift progress shows its weight',
    ).not.toBeNull();
    expect(hasAncestorWithSvg(squat), 'the per-exercise progress chart uses the SVG pattern').toBe(
      true,
    );
    expect(numberPattern(3).test(text), 'repsInReserve 3').toBe(true);
    expect(numberPattern(2).test(text), 'repsInReserve 2').toBe(true);
    expect(adapter.writes).toHaveLength(0);
  });

  it('shows readiness history over time with green/amber/red, counts and the reason words', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const owner = seedOwnerRecords(adapter);

    const greenReview = makeRunReview(1, '2026-11-15', { feltStrength: 5, rpe: 5 });
    const amberReview = makeRunReview(2, '2026-12-05', { feltStrength: 2, rpe: 6 });
    const redReview = makePainRunReview(3, '2026-12-13', [PAIN_KNEE_LEFT_5], {
      feltStrength: 3,
      rpe: 7,
    });
    for (const review of [greenReview, amberReview, redReview]) {
      adapter.seed('runReviews', review);
    }
    const services = makeTestServices(adapter.adapter, NOW);
    const oracle = oracleReadiness({
      profile: owner.profile,
      goal: owner.goal,
      plan: owner.plan,
      runReviews: [greenReview, amberReview, redReview],
      now: NOW,
    });
    expect(oracle.status).toBe('red');

    renderAppAt('/trends', services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    await waitForCondition(
      () => /readiness/i.test(mainText()) && /\bred\b/i.test(mainText()),
      'the readiness history display did not load',
    );

    const text = mainText();
    expect(text).toMatch(/\bgreen\b/i);
    expect(text).toMatch(/\bamber\b/i);
    expect(text).toMatch(/\bred\b/i);

    const dates = ['2026-11-15', '2026-12-05', '2026-12-13'];
    expect(
      dates.filter((date) => text.includes(date)).length,
      'the readiness history shows dated points',
    ).toBeGreaterThanOrEqual(2);

    const countPattern =
      /(?:\bgreen\b|\bamber\b|\bred\b)[^0-9]{0,16}\d|\d[^a-zA-Z]{0,8}(?:\bgreen\b|\bamber\b|\bred\b)/i;
    expect(countPattern.test(text), 'readiness status counts').toBe(true);
    for (const reason of oracle.reasons) {
      expect(reasonShown(text, reason), `readiness reason ${reason.code}`).toBe(true);
    }
    expect(adapter.writes).toHaveLength(0);
  });
});
