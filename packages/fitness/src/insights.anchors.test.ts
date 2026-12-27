import { describe, expect, it } from 'vitest';

import { equivalentTime } from './equivalent-time';
import { vdotFromResult } from './vdot';
import {
  estimateRaceTimes,
  summarizeActuals,
  type ActualSummary,
  type InsightActivity,
  type InsightPlan,
  type InsightRaceResult,
  type SessionActual,
} from './insights';

const BASE_VDOT = 30;
const TODAY = '2026-12-27';

function dayOffset(delta: number): string {
  const ms = Date.parse(`${TODAY}T00:00:00.000Z`) + delta * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function sessionWithVdot(id: string, date: string, vdot: number): SessionActual {
  let bestTime = 1500;
  let bestError = Number.POSITIVE_INFINITY;
  for (let time = 500; time <= 4000; time += 1) {
    const error = Math.abs(vdotFromResult(5000, time) - vdot);
    if (error < bestError) {
      bestError = error;
      bestTime = time;
    }
  }

  return {
    sessionId: id,
    weekNo: 1,
    date,
    title: 'Run',
    kind: 'quality',
    plannedDistanceM: 5000,
    actualDistanceM: 5000,
    actualDurationS: bestTime,
    actualPaceSecPerKm: bestTime / 5,
    plannedPaceSecPerKm: 300,
    paceDeltaSecPerKm: 0,
    distanceDeltaM: 0,
    status: 'on_target',
  };
}

function summaryOf(...sessions: SessionActual[]): ActualSummary {
  return { sessions, weeks: [], planAvg: null };
}

describe('estimateRaceTimes — race/time-trial anchors', () => {
  it('a recent all-out race overrides rolling session adjustments', () => {
    const race: InsightRaceResult = {
      distance_m: 10000,
      time_s: 3000,
      date: dayOffset(-5),
      allOut: true,
    };
    const raceVdot = vdotFromResult(race.distance_m, race.time_s);
    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [race],
      actualSummaries: summaryOf(sessionWithVdot('a', dayOffset(-1), 40), sessionWithVdot('b', dayOffset(-2), 40)),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.vdotEstimate).toBeCloseTo(raceVdot, 8);
    expect(estimate.confidence).toBe('high');
    expect(estimate.reasons).toEqual(['recent_race_anchor']);
    expect(estimate.times[0]?.timeS).toBe(equivalentTime(raceVdot, 5000));
  });

  it('with no sessions, an anchor still supplies the estimate and high confidence', () => {
    const race: InsightRaceResult = {
      distance_m: 5000,
      time_s: 1500,
      date: dayOffset(-1),
      allOut: true,
    };
    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [race],
      actualSummaries: summaryOf(),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.vdotEstimate).toBeCloseTo(vdotFromResult(5000, 1500), 8);
    expect(estimate.reasons).toEqual(['recent_race_anchor']);
    expect(estimate.confidence).toBe('high');
  });

  it('ignores stale, future, non-all-out and invalid results', () => {
    const stale: InsightRaceResult = {
      distance_m: 5000,
      time_s: 1200,
      date: dayOffset(-57),
      allOut: true,
    };
    const future: InsightRaceResult = {
      distance_m: 5000,
      time_s: 1200,
      date: dayOffset(1),
      allOut: true,
    };
    const nonAllOut: InsightRaceResult = {
      distance_m: 5000,
      time_s: 1200,
      date: dayOffset(-1),
      allOut: false,
    };
    const invalid: InsightRaceResult = {
      distance_m: -1,
      time_s: 0,
      date: dayOffset(-1),
      allOut: true,
    };

    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [stale, future, nonAllOut, invalid],
      actualSummaries: summaryOf(sessionWithVdot('a', dayOffset(-1), 34)),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.reasons).not.toContain('recent_race_anchor');
    expect(estimate.vdotEstimate).not.toBeCloseTo(vdotFromResult(5000, 1200), 3);
    expect(estimate.vdotEstimate).toBeGreaterThan(BASE_VDOT);
  });

  it('picks the latest recent all-out anchor when several exist', () => {
    const older: InsightRaceResult = {
      distance_m: 10000,
      time_s: 3600,
      date: dayOffset(-30),
      allOut: true,
    };
    const newer: InsightRaceResult = {
      distance_m: 5000,
      time_s: 1450,
      date: dayOffset(-4),
      allOut: true,
    };
    const estimate = estimateRaceTimes({
      currentVdot: BASE_VDOT,
      results: [older, newer],
      actualSummaries: summaryOf(),
      runReviews: [],
      strengthReviews: [],
      nowLocalDate: TODAY,
    });

    expect(estimate.vdotEstimate).toBeCloseTo(vdotFromResult(5000, 1450), 8);
  });
});

describe('summarizeActuals + estimateRaceTimes — seeded invariants', () => {
  it('holds 10,000 seeded random cases with no NaN or Infinity and sane outputs', () => {
    let state = 0x1234abcd;
    const next = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x1_0000_0000;
    };
    const between = (min: number, max: number): number => min + next() * (max - min);
    const intBetween = (min: number, max: number): number => Math.floor(between(min, max + 1));

    for (let caseNo = 0; caseNo < 10_000; caseNo += 1) {
      const plan: InsightPlan = {
        weeks: [
          {
            weekNo: 1,
            startDate: dayOffset(-20),
            sessions: Array.from({ length: 5 }, (_, index) => ({
              id: `s${caseNo}-${index}`,
              weekNo: 1,
              date: dayOffset(-intBetween(0, 60) + index),
              slot: index === 4 ? 'strength' : ['easy', 'quality', 'long', 'easy'][index] ?? 'easy',
              kind: ['easy', 'quality', 'long', 'easy', 'strength'][index] ?? 'easy',
              title: 'Session',
              plannedDistanceM: intBetween(0, 20000),
              targets:
                index % 2 === 0
                  ? [{ label: 'pace', paceSecPerKm: intBetween(240, 480) }]
                  : [{ label: 'effort', paceSecPerKm: null }],
            })),
          },
        ],
      };
      const activities: InsightActivity[] = Array.from({ length: 6 }, (_, index) => ({
        id: `a${caseNo}-${index}`,
        localDate: dayOffset(-intBetween(0, 60)),
        distanceM: between(500, 25000),
        movingTimeS: between(120, 9000),
        plannedSessionId: index < 3 ? `s${caseNo}-${index}` : null,
        deletedAt: index === 5 ? '2026-12-01T00:00:00.000Z' : null,
      }));
      const actualSummaries = summarizeActuals({
        plan,
        activities,
        runReviews: [],
        nowLocalDate: TODAY,
      });
      const results: InsightRaceResult[] = Array.from({ length: intBetween(0, 2) }, () => ({
        distance_m: between(1000, 50000),
        time_s: between(180, 20000),
        date: dayOffset(-intBetween(0, 120)),
        allOut: next() > 0.4,
      }));
      const vdot = between(15, 70);
      const estimate = estimateRaceTimes({
        currentVdot: vdot,
        results,
        actualSummaries,
        runReviews: Array.from({ length: intBetween(0, 2) }, () => ({
          plannedSessionId: next() > 0.5 ? 's0' : null,
          sessionDate: dayOffset(-intBetween(0, 60)),
          rpe: next() > 0.5 ? intBetween(1, 10) : null,
          feltStrength: next() > 0.5 ? intBetween(1, 5) : null,
          deletedAt: next() > 0.8 ? '2026-12-20T00:00:00.000Z' : null,
        })),
        strengthReviews: Array.from({ length: intBetween(0, 1) }, () => ({
          date: dayOffset(-intBetween(0, 60)),
          rpe: intBetween(1, 10),
          strengthFeel: intBetween(1, 5),
          deletedAt: null,
        })),
        nowLocalDate: TODAY,
      });

      // summarizeActuals invariants. Plain throws keep the 10,000-case loop fast under load.
      for (const session of actualSummaries.sessions) {
        for (const value of [
          session.actualDistanceM,
          session.actualDurationS,
          session.actualPaceSecPerKm,
          session.distanceDeltaM,
        ]) {
          if (!Number.isFinite(value)) {
            throw new Error(`case ${caseNo}: non-finite session value ${value}`);
          }
        }
        if (
          session.actualDistanceM <= 0 ||
          session.actualDurationS <= 0 ||
          session.actualPaceSecPerKm <= 0
        ) {
          throw new Error(`case ${caseNo}: non-positive session actual`);
        }
      }
      for (const week of actualSummaries.weeks) {
        if (
          !Number.isFinite(week.actualAvgPaceSecPerKm ?? 0) ||
          !Number.isFinite(week.avgDistanceDeltaM)
        ) {
          throw new Error(`case ${caseNo}: non-finite week aggregate`);
        }
      }

      // estimateRaceTimes invariants.
      if (!Number.isFinite(estimate.vdotEstimate) || estimate.vdotEstimate <= 0) {
        throw new Error(`case ${caseNo}: invalid vdotEstimate ${estimate.vdotEstimate}`);
      }
      if (!['low', 'medium', 'high'].includes(estimate.confidence)) {
        throw new Error(`case ${caseNo}: invalid confidence ${estimate.confidence}`);
      }
      if (estimate.reasons.length === 0) {
        throw new Error(`case ${caseNo}: empty reasons`);
      }
      if (estimate.times.length !== 4) {
        throw new Error(`case ${caseNo}: expected 4 times`);
      }
      const expectedDistances = [5000, 10000, 21097.5, 42195];
      for (let index = 0; index < estimate.times.length; index += 1) {
        const item = estimate.times[index]!;
        if (item.distanceM !== expectedDistances[index]) {
          throw new Error(`case ${caseNo}: unexpected distance ${item.distanceM}`);
        }
        if (!Number.isInteger(item.timeS) || !Number.isFinite(item.timeS) || item.timeS <= 0) {
          throw new Error(`case ${caseNo}: invalid time ${item.timeS}`);
        }
        if (index > 0 && estimate.times[index - 1]!.timeS >= item.timeS) {
          throw new Error(`case ${caseNo}: times not increasing`);
        }
      }
    }
  }, 60_000);
});
