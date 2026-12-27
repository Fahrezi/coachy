import { describe, expect, it } from 'vitest';

import { equivalentTime } from './equivalent-time';
import { vdotFromResult } from './vdot';
import {
  estimateRaceTimes,
  type ActualSummary,
  type InsightRaceResult,
  type InsightRunReview,
  type InsightStrengthReview,
  type SessionActual,
} from './insights';

const BASE_VDOT = 30;
const TODAY = '2026-12-27';

function makeActual(overrides: Partial<SessionActual> = {}): SessionActual {
  return {
    sessionId: 's1',
    weekNo: 1,
    date: TODAY,
    title: 'Run',
    kind: 'quality',
    plannedDistanceM: 5000,
    actualDistanceM: 5000,
    actualDurationS: 1500,
    actualPaceSecPerKm: 300,
    plannedPaceSecPerKm: 300,
    paceDeltaSecPerKm: 0,
    distanceDeltaM: 0,
    status: 'on_target',
    ...overrides,
  };
}

function summaryOf(...sessions: SessionActual[]): ActualSummary {
  return { sessions, weeks: [], planAvg: null };
}

function prediction(estimate: ReturnType<typeof estimateRaceTimes>, distance: number): number {
  return estimate.times.find((item) => item.distanceM === distance)?.timeS ?? -1;
}

function fasterSessionDate(offsetDays: number, vdot: number, id: string): SessionActual {
  // Pick a distance/time whose VDOT is the requested one by searching whole seconds in 5K.
  let bestTime = 1500;
  let bestError = Number.POSITIVE_INFINITY;
  for (let time = 600; time <= 3600; time += 1) {
    const error = Math.abs(vdotFromResult(5000, time) - vdot);
    if (error < bestError) {
      bestError = error;
      bestTime = time;
    }
  }

  return makeActual({
    sessionId: id,
    date: dayOffset(TODAY, -offsetDays),
    kind: 'quality',
    actualDistanceM: 5000,
    actualDurationS: bestTime,
    actualPaceSecPerKm: bestTime / 5,
  });
}

function dayOffset(date: string, delta: number): string {
  const ms = Date.parse(`${date}T00:00:00.000Z`) + delta * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

describe('estimateRaceTimes — baseline and rolling', () => {
  it('returns baseline predictions for no sessions, with low confidence and a no_sessions reason', () => {
    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.vdotEstimate).toBe(BASE_VDOT);
    expect(estimate.confidence).toBe('low');
    expect(estimate.reasons).toEqual(['no_sessions']);
    expect(estimate.times.map((item) => item.distanceM)).toEqual([5000, 10000, 21097.5, 42195]);
    for (const item of estimate.times) {
      expect(item.timeS).toBe(equivalentTime(BASE_VDOT, item.distanceM));
    }
  });

  it('moves expected times faster for faster actual sessions and slower for slower sessions', () => {
    const faster = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(fasterSessionDate(1, 34, 'f1'), fasterSessionDate(2, 34, 'f2')),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    const slower = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(fasterSessionDate(1, 26, 's1'), fasterSessionDate(2, 26, 's2')),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    const baseline = equivalentTime(BASE_VDOT, 5000);

    expect(faster.vdotEstimate).toBeGreaterThan(BASE_VDOT);
    expect(faster.reasons).toContain('faster_sessions');
    expect(prediction(faster, 5000)).toBeLessThan(baseline);

    expect(slower.vdotEstimate).toBeLessThan(BASE_VDOT);
    expect(slower.reasons).toContain('slower_sessions');
    expect(prediction(slower, 5000)).toBeGreaterThan(baseline);
  });

  it('reports steady sessions when actual performance matches the baseline', () => {
    const baselineTime = equivalentTime(BASE_VDOT, 5000);
    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(makeActual({ actualDurationS: baselineTime })),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.reasons).toContain('steady_sessions');
    expect(estimate.vdotEstimate).toBeCloseTo(BASE_VDOT, 0);
    expect(estimate.reasons).not.toContain('no_sessions');
  });

  it('raises confidence with the count of sessions in the rolling window', () => {
    const session = (id: string, offset: number) => fasterSessionDate(offset, 33, id);

    const one = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(session('a', 1)),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(one.confidence).toBe('low');
    expect(one.reasons).toContain('limited_history');

    const three = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(session('a', 1), session('b', 2), session('c', 3)),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(three.confidence).toBe('medium');
    expect(three.reasons).not.toContain('limited_history');

    const six = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(
        session('a', 1),
        session('b', 2),
        session('c', 3),
        session('d', 4),
        session('e', 5),
        session('f', 6),
      ),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(six.confidence).toBe('high');
  });

  it('drops sessions older than the rolling window and ignores future-dated sessions', () => {
    const recent = fasterSessionDate(10, 34, 'recent');
    const old = fasterSessionDate(80, 34, 'old');
    const future = makeActual({
      sessionId: 'future',
      date: dayOffset(TODAY, 3),
      actualDurationS: 1200,
    });

    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(old, future, recent),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.reasons).toContain('limited_history');
    expect(estimate.confidence).toBe('low');

    const oldOnly = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(old),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(oldOnly.vdotEstimate).toBe(BASE_VDOT);
    expect(oldOnly.reasons).toEqual(['no_sessions']);
  });

  it('is deterministic and does not mutate its inputs', () => {
    const input = {
      currentVdot: BASE_VDOT,
      results: [] as readonly InsightRaceResult[],
      actualSummaries: summaryOf(fasterSessionDate(1, 34, 'a'), fasterSessionDate(2, 34, 'b')),
      runReviews: [] as readonly InsightRunReview[],
      strengthReviews: [] as readonly InsightStrengthReview[],
      nowLocalDate: TODAY,
    };
    const snapshot = JSON.stringify(input);

    const first = estimateRaceTimes(input);
    const second = estimateRaceTimes(input);

    expect(second).toEqual(first);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('rejects invalid VDOT inputs', () => {
    const input = {
      currentVdot: 0,
      results: [],
      actualSummaries: summaryOf(),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    };

    expect(() => estimateRaceTimes(input)).toThrow(RangeError);
    expect(() => estimateRaceTimes({ ...input, currentVdot: Number.NaN })).toThrow(RangeError);
  });
});

describe('estimateRaceTimes — fatigue damping', () => {
  it('dampens faster sessions when the run review reports high RPE or low felt strength', () => {
    const sessions = summaryOf(fasterSessionDate(1, 35, 'a'), fasterSessionDate(2, 35, 'b'));
    const withoutFatigue = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    const withFatigue = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [
        { plannedSessionId: 'a', sessionDate: dayOffset(TODAY, -1), rpe: 9, feltStrength: 4, deletedAt: null },
        { plannedSessionId: 'b', sessionDate: dayOffset(TODAY, -2), rpe: 5, feltStrength: 1, deletedAt: null },
      ],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(withoutFatigue.vdotEstimate).toBeGreaterThan(withFatigue.vdotEstimate);
    expect(withFatigue.vdotEstimate).toBeGreaterThan(BASE_VDOT);
    expect(withFatigue.reasons).toContain('fatigue_damped');
    expect(withoutFatigue.reasons).not.toContain('fatigue_damped');
  });

  it('does not dampen slower sessions, and ignores deleted or too-easy reviews', () => {
    const sessions = summaryOf(fasterSessionDate(1, 35, 'a'));

    const slower = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: summaryOf(fasterSessionDate(1, 25, 'a')),
      runReviews: [
        { plannedSessionId: 'a', sessionDate: dayOffset(TODAY, -1), rpe: 10, feltStrength: 1, deletedAt: null },
      ],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(slower.reasons).not.toContain('fatigue_damped');

    const deleted = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [
        { plannedSessionId: 'a', sessionDate: dayOffset(TODAY, -1), rpe: 10, feltStrength: 1, deletedAt: '2026-12-27T00:00:00.000Z' },
      ],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    const calm = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [
        { plannedSessionId: 'a', sessionDate: dayOffset(TODAY, -1), rpe: 5, feltStrength: 4, deletedAt: null },
      ],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    expect(deleted).toEqual(calm);
  });

  it('dampens a positive rolling adjustment when a recent strength review shows heavy effort', () => {
    const sessions = summaryOf(fasterSessionDate(1, 35, 'a'), fasterSessionDate(2, 35, 'b'));
    const without = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });
    const withHeavyStrength = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [],
      strengthReviews: [
        { date: dayOffset(TODAY, -1), rpe: 9, strengthFeel: 3, deletedAt: null },
      ],
      nowLocalDate: TODAY,
    });
    const withOldStrength = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [],
      actualSummaries: sessions,
      runReviews: [],
      strengthReviews: [
        { date: dayOffset(TODAY, -90), rpe: 9, strengthFeel: 1, deletedAt: null },
      ],
      nowLocalDate: TODAY,
    });

    expect(withHeavyStrength.vdotEstimate).toBeLessThan(without.vdotEstimate);
    expect(withHeavyStrength.reasons).toContain('strength_fatigue_damped');
    expect(withOldStrength).toEqual(without);
  });
});
