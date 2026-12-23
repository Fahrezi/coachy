import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { Activity, FitnessProfile, Goal, PlannedSession } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R12 } from './r12-easy-trend';

const NOW = '2026-12-14T08:00:00.000Z';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const sid = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;
const PROFILE: FitnessProfile = {
  ...ENV,
  id: sid(90),
  results: [],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['sat'],
  experienceMonths: 24,
  injuryHistory: 'none',
};
const GOAL: Goal = {
  ...ENV,
  id: sid(91),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-03-01',
};
const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};
const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
};

function easyRun(
  n: number,
  localDate: string,
  paceSecPerKm: number,
  avgHr: number | null = null,
): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM: 10000,
    movingTimeS: paceSecPerKm * 10,
    avgHr,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function makeContext(activities: Activity[], sessions: PlannedSession[] = []): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: {
      ...ENV,
      id: sid(92),
      templateId: 't',
      version: 1,
      inputHash: 'h',
      weeks:
        sessions.length === 0
          ? []
          : [
              {
                weekNo: 1,
                phase: 'build',
                startDate: '2026-11-09',
                plannedKm: 40,
                isRecovery: false,
                sessions,
              },
            ],
    },
    activities,
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

/**
 * A matched easy session in the built-in template shape: the easy/strides run carries
 * `slot: 'quality'` with `kind: 'easy'`, so the kind must decide the class.
 */
function easyStridesSession(n: number, date: string): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'thu',
    date,
    slot: 'quality',
    kind: 'easy',
    title: 'Easy + strides',
    plannedDistanceM: 10000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

describe('R12 easy_trend', () => {
  it('emits a weekly info advice comparing the recent 14 days with the prior 14 days', () => {
    const context = makeContext([
      easyRun(1, '2026-11-25', 360, 155),
      easyRun(2, '2026-12-10', 330, 145),
    ]);
    const before = JSON.stringify(context);
    const result = R12.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].message).toContain('faster');
    expect(result.advice[0].message).toContain('HR 145 bpm');
    expect(result.advice[0].why).toBe(R12.why);
    expect(result.adjustments).toEqual([]);
    expect(R12.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not emit advice without data in both 14-day windows', () => {
    expect(R12.evaluate(makeContext([]), null)).toEqual({ advice: [], adjustments: [] });
    expect(R12.evaluate(makeContext([easyRun(1, '2026-12-10', 330)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(R12.evaluate(makeContext([easyRun(1, '2026-11-25', 360)]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('ignores data older than 4 weeks and reports a steady trend without HR when HR is absent', () => {
    const old = makeContext([
      easyRun(1, '2026-11-10', 300),
      easyRun(2, '2026-11-25', 360),
      easyRun(3, '2026-12-10', 360),
    ]);
    const steady = R12.evaluate(old, null);
    expect(steady.advice).toHaveLength(1);
    expect(steady.advice[0].message).toContain('steady');
    expect(steady.advice[0].message).not.toContain('HR');
  });

  it('counts matched kind-easy sessions in the quality slot as easy runs', () => {
    const context = makeContext(
      [easyRun(1, '2026-11-25', 360, 155), easyRun(2, '2026-12-10', 330, 145)],
      [easyStridesSession(20, '2026-11-25'), easyStridesSession(21, '2026-12-10')],
    );
    const result = R12.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].message).toContain('faster');

    // The same runs matched to kind-quality sessions give no easy data at all.
    const quality = makeContext(
      [easyRun(1, '2026-11-25', 360, 155), easyRun(2, '2026-12-10', 330, 145)],
      [
        { ...easyStridesSession(20, '2026-11-25'), kind: 'quality' },
        { ...easyStridesSession(21, '2026-12-10'), kind: 'quality' },
      ],
    );
    expect(R12.evaluate(quality, null)).toEqual({ advice: [], adjustments: [] });
  });
});
