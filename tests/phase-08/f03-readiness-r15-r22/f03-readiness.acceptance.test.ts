/**
 * Phase 08 F03 — `computeReadiness` acceptance, Review §6.1 (REQ-F03-1; AC-F03-1;
 * DR-97 item 7).
 *
 * Matrix under test (all dates relative to `now` = 2026-12-07, the written local date):
 * - red: derived `pain` in a review of the last 7 days (inclusive 11-30 … 12-07); or
 *   `feltStrength <= 2` with RPE at least 2 above the expected RPE of the session kind in
 *   2 of the last 3 run sessions; or next-day `legSoreness === 3` on 2 consecutive
 *   follow-ups.
 * - amber (when not red): a `niggle` in the last 7 days; or `feltStrength <= 2` on any one
 *   of the last 2 reviews (runs or strength); or next-day soreness >= 2 after strength;
 *   or load ratio > 1.3; or `tank === 'empty'` on an easy run (last 7 days).
 * - green: otherwise. Every status carries its triggering reasons (`code` + plain text).
 *
 * Expected RPE (DR-97 item 7): easy 5, long 7, quality 8, race/test 9, unmatched 6.
 * Load ratio = last 7 days running km ÷ average weekly km over the prior 28 days; zero
 * chronic load disables that arm. Fixtures with acute running carry 80 km of background
 * runs in the prior 28 days so the load arm stays quiet unless a test targets it.
 */
import type { Activity, PlannedSession, RunReview } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { computeReadiness } from '../../../packages/coach-engine/src/readiness';
import { expectReadinessShape } from './f03-assertions';
import {
  chronicBackgroundRuns,
  fid,
  followUp,
  makeContext,
  niggleRunReview,
  painEntry,
  painRunReview,
  run,
  runReview,
  schedulePlan,
  strengthContext,
  strengthReview,
} from './f03-fixtures';

interface RunSessionSpec {
  readonly date: string;
  /** Default `easy`. */
  readonly kind?: 'easy' | 'quality' | 'long';
  readonly feltStrength?: number;
  readonly rpe?: number;
}

/**
 * A context of matched run sessions (one planned session + activity + run review each,
 * sorted by date), plus the 80 km chronic background runs. Easy and quality sessions use
 * the `slot: 'quality'` slot the plan template has (no `easy` slot exists), with the
 * `kind` deciding the session class.
 */
function runSessions(specs: readonly RunSessionSpec[]): EvaluateContext {
  const ordered = [...specs].sort((left, right) => left.date.localeCompare(right.date));
  const plannedSpecs = ordered.map((spec, position) => ({
    id: 11 + position,
    date: spec.date,
    slot: (spec.kind === 'long' ? 'long' : 'quality') as PlannedSession['slot'],
    kind: spec.kind ?? 'easy',
    phase: 'build' as const,
    plannedDistanceM: 8000,
    targets: [{ label: 'target', paceSecPerKm: 300 }],
  }));

  const activities: Activity[] = [];
  const runReviews: RunReview[] = [];
  ordered.forEach((spec, position) => {
    const plannedSessionId = fid(11 + position);
    activities.push(run(71 + position, spec.date, 8000, 360, { plannedSessionId }));
    runReviews.push(
      runReview(81 + position, {
        sessionDate: spec.date,
        plannedSessionId,
        activityId: fid(71 + position),
        feltStrength: spec.feltStrength ?? 3,
        rpe: spec.rpe ?? 6,
      }),
    );
  });

  return makeContext({
    plan: schedulePlan(plannedSpecs),
    activities: [...chronicBackgroundRuns(), ...activities],
    runReviews,
  });
}

/** A matched run with `tank`, to exercise the easy-run `tank === 'empty'` amber arm. */
function tankContext(
  kind: 'easy' | 'quality',
  tank: 'empty' | 'little' | 'plenty',
): EvaluateContext {
  return makeContext({
    plan: schedulePlan([
      {
        id: 11,
        date: '2026-12-05',
        slot: 'quality',
        kind,
        phase: 'build',
        plannedDistanceM: 8000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      },
    ]),
    activities: [
      ...chronicBackgroundRuns(),
      run(71, '2026-12-05', 8000, 360, { plannedSessionId: fid(11) }),
    ],
    runReviews: [
      runReview(81, {
        sessionDate: '2026-12-05',
        plannedSessionId: fid(11),
        activityId: fid(71),
        feltStrength: 3,
        rpe: 6,
        tank,
      }),
    ],
  });
}

const CHRONIC_DATES = ['2026-11-10', '2026-11-16', '2026-11-22', '2026-11-28'] as const;

/** Four background runs of `meters` each in 2026-11-10 … 11-28 (prior 28 days). */
function backgroundRuns(meters: number): Activity[] {
  return CHRONIC_DATES.map((date, index) => run(101 + index, date, meters, 360));
}

describe('computeReadiness — green', () => {
  it('returns green with the contracted shape on the default context', () => {
    const result = computeReadiness(makeContext());

    expectReadinessShape(result);
    expect(result.status).toBe('green');
  });
});

describe('computeReadiness — red (§6.1)', () => {
  it('returns red for a derived pain review in the last 7 days, run or strength, with reasons', () => {
    const runPain = computeReadiness(
      makeContext({ runReviews: [painRunReview(81, '2026-12-05', 'achilles', 6)] }),
    );
    expectReadinessShape(runPain);
    expect(runPain.status).toBe('red');
    expect(runPain.reasons.length).toBeGreaterThanOrEqual(1);

    const strengthPain = computeReadiness(
      makeContext({
        strength: strengthContext(
          [],
          [
            strengthReview(61, {
              date: '2026-12-04',
              painLabel: 'pain',
              pain: [painEntry('lower_back', 5)],
              painLevel: 'pain',
            }),
          ],
          [],
        ),
      }),
    );
    expectReadinessShape(strengthPain);
    expect(strengthPain.status).toBe('red');
    expect(strengthPain.reasons.length).toBeGreaterThanOrEqual(1);
  });

  it('edge: a pain review exactly 7 days ago is red, 8 days ago and future-dated are green', () => {
    const exactlySevenDays = makeContext({
      runReviews: [painRunReview(81, '2026-11-30', 'knee', 6)],
    });
    expect(computeReadiness(exactlySevenDays).status).toBe('red');

    const eightDays = makeContext({
      runReviews: [painRunReview(82, '2026-11-29', 'knee', 6)],
    });
    expect(computeReadiness(eightDays).status).toBe('green');

    const future = makeContext({
      runReviews: [painRunReview(83, '2026-12-09', 'knee', 6)],
    });
    expect(computeReadiness(future).status).toBe('green');
  });

  it('returns red for feltStrength <= 2 with RPE >= expected + 2 in 2 of the last 3 runs; 1 of 3 stays green', () => {
    const twoOfThree = runSessions([
      { date: '2026-12-01', feltStrength: 2, rpe: 8 },
      { date: '2026-12-03', feltStrength: 1, rpe: 7 },
      { date: '2026-12-05', feltStrength: 3, rpe: 5 },
    ]);
    expect(computeReadiness(twoOfThree).status).toBe('red');

    const oneOfThree = runSessions([
      { date: '2026-12-01', feltStrength: 2, rpe: 8 },
      { date: '2026-12-03', feltStrength: 3, rpe: 6 },
      { date: '2026-12-05', feltStrength: 3, rpe: 6 },
    ]);
    expect(computeReadiness(oneOfThree).status).toBe('green');
  });

  it('uses the expected RPE by session kind: quality (8) makes RPE 9 only +1, unmatched runs use the default 6', () => {
    // Quality runs: expected 8, RPE 9 is +1, so the red arm does not fire; the low feel
    // in the last 2 reviews is amber.
    const quality = runSessions([
      { date: '2026-12-01', kind: 'quality', feltStrength: 2, rpe: 9 },
      { date: '2026-12-03', kind: 'quality', feltStrength: 2, rpe: 9 },
      { date: '2026-12-05', kind: 'quality', feltStrength: 2, rpe: 9 },
    ]);
    expect(computeReadiness(quality).status).toBe('amber');

    // Unmatched runs: expected default 6, RPE 8 is +2 in 2 of the last 3 → red.
    const unmatched = makeContext({
      activities: [
        ...chronicBackgroundRuns(),
        run(71, '2026-12-01', 8000, 360),
        run(72, '2026-12-03', 8000, 360),
        run(73, '2026-12-05', 8000, 360),
      ],
      runReviews: [
        runReview(81, { sessionDate: '2026-12-01', activityId: fid(71), feltStrength: 2, rpe: 8 }),
        runReview(82, { sessionDate: '2026-12-03', activityId: fid(72), feltStrength: 2, rpe: 8 }),
        runReview(83, { sessionDate: '2026-12-05', activityId: fid(73), feltStrength: 3, rpe: 6 }),
      ],
    });
    expect(computeReadiness(unmatched).status).toBe('red');
  });

  it('returns red for leg soreness 3 on 2 consecutive follow-ups; 3-1-3 is amber not red', () => {
    const consecutive = makeContext({
      strength: strengthContext(
        [],
        [strengthReview(61, { date: '2026-12-02' }), strengthReview(62, { date: '2026-12-06' })],
        [followUp(71, fid(61), '2026-12-03', 3), followUp(72, fid(62), '2026-12-07', 3)],
      ),
    });
    const consecutiveResult = computeReadiness(consecutive);
    expectReadinessShape(consecutiveResult);
    expect(consecutiveResult.status).toBe('red');

    const gapped = makeContext({
      strength: strengthContext(
        [],
        [
          strengthReview(61, { date: '2026-12-01' }),
          strengthReview(62, { date: '2026-12-03' }),
          strengthReview(63, { date: '2026-12-06' }),
        ],
        [
          followUp(71, fid(61), '2026-12-02', 3),
          followUp(72, fid(62), '2026-12-04', 1),
          followUp(73, fid(63), '2026-12-07', 3),
        ],
      ),
    });
    expect(computeReadiness(gapped).status).toBe('amber');
  });
});

describe('computeReadiness — amber (§6.1)', () => {
  it('returns amber for a niggle in the last 7 days, green for one 8 days ago', () => {
    const recent = makeContext({ runReviews: [niggleRunReview(81, '2026-12-05', 'calf', 2)] });
    expect(computeReadiness(recent).status).toBe('amber');

    const old = makeContext({ runReviews: [niggleRunReview(82, '2026-11-29', 'calf', 2)] });
    expect(computeReadiness(old).status).toBe('green');
  });

  it('returns amber for feltStrength <= 2 on any one of the last 2 reviews (runs or strength)', () => {
    const recentRun = runSessions([
      { date: '2026-11-29', feltStrength: 3, rpe: 6 },
      { date: '2026-12-03', feltStrength: 2, rpe: 7 },
    ]);
    expect(computeReadiness(recentRun).status).toBe('amber');

    const olderLowFeel = runSessions([
      { date: '2026-11-29', feltStrength: 2, rpe: 7 },
      { date: '2026-12-01', feltStrength: 4, rpe: 6 },
      { date: '2026-12-05', feltStrength: 4, rpe: 6 },
    ]);
    expect(computeReadiness(olderLowFeel).status).toBe('green');

    const recentStrength = makeContext({
      runReviews: [runReview(81, { sessionDate: '2026-12-02', feltStrength: 3, rpe: 6 })],
      strength: strengthContext(
        [],
        [strengthReview(61, { date: '2026-12-05', strengthFeel: 2 })],
        [],
      ),
    });
    expect(computeReadiness(recentStrength).status).toBe('amber');
  });

  it('returns amber for next-day soreness >= 2 after strength; soreness 1 stays green', () => {
    const sore = makeContext({
      strength: strengthContext(
        [],
        [strengthReview(61, { date: '2026-12-05' })],
        [followUp(71, fid(61), '2026-12-06', 2)],
      ),
    });
    expect(computeReadiness(sore).status).toBe('amber');

    const mild = makeContext({
      strength: strengthContext(
        [],
        [strengthReview(61, { date: '2026-12-05' })],
        [followUp(71, fid(61), '2026-12-06', 1)],
      ),
    });
    expect(computeReadiness(mild).status).toBe('green');
  });

  it('returns amber for tank empty on an easy run, but not on a quality run or tank little', () => {
    expect(computeReadiness(tankContext('easy', 'empty')).status).toBe('amber');
    expect(computeReadiness(tankContext('quality', 'empty')).status).toBe('green');
    expect(computeReadiness(tankContext('easy', 'little')).status).toBe('green');
  });

  it('applies the load-ratio arm: above 1.3 is amber, exactly 1.3 stays green, zero chronic load disables it', () => {
    // 80 km in the last 7 days against 40 km over the prior 28 days (10 km weekly average).
    const above = makeContext({
      activities: [
        ...backgroundRuns(10000),
        run(71, '2026-12-02', 40000, 360),
        run(72, '2026-12-05', 40000, 360),
      ],
    });
    const aboveResult = computeReadiness(above);
    expectReadinessShape(aboveResult);
    expect(aboveResult.status).toBe('amber');

    // 26 km in the last 7 days against 80 km over the prior 28 days → ratio exactly 1.3.
    const exactlyAtTheLimit = makeContext({
      activities: [
        ...backgroundRuns(20000),
        run(71, '2026-12-02', 13000, 360),
        run(72, '2026-12-05', 13000, 360),
      ],
    });
    expect(computeReadiness(exactlyAtTheLimit).status).toBe('green');

    // Zero chronic load: the load-ratio arm does not fire however much was run this week.
    const noChronicHistory = makeContext({
      activities: [run(71, '2026-12-02', 7500, 360), run(72, '2026-12-05', 7500, 360)],
    });
    expect(computeReadiness(noChronicHistory).status).toBe('green');
  });
});

describe('computeReadiness — reasons and determinism (REQ-F03-1)', () => {
  it('carries one plain reason per trigger in a deterministic order and ignores input array order', () => {
    const context = makeContext({
      runReviews: [niggleRunReview(81, '2026-12-05', 'calf', 2, { feltStrength: 2, rpe: 6 })],
      strength: strengthContext(
        [],
        [strengthReview(61, { date: '2026-12-04' })],
        [followUp(71, fid(61), '2026-12-05', 2)],
      ),
    });

    const result = computeReadiness(context);
    expectReadinessShape(result);
    expect(result.status).toBe('amber');
    // Niggle, low feel in the last 2 reviews and next-day soreness are three separate arms.
    expect(result.reasons.length).toBeGreaterThanOrEqual(2);

    const repeated = computeReadiness(context);
    expect(repeated).toEqual(result);
    expect(JSON.stringify(repeated.reasons)).toBe(JSON.stringify(result.reasons));

    const reversed = makeContext({
      ...context,
      runReviews: [...context.runReviews].reverse(),
      strength: {
        ...context.strength,
        reviews: [...context.strength.reviews].reverse(),
        followUps: [...context.strength.followUps].reverse(),
      },
    });
    expect(computeReadiness(reversed)).toEqual(result);
  });
});
