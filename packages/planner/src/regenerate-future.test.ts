import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { Plan, Template } from '@coach/shared';

import { generatePlan, type VdotInfo } from './generate-plan';
import { movePlannedSession, updatePlannedSession } from './edit-plan';
import { parseTemplate } from './parse-template';
import {
  nextPlanWeekStart,
  regenerateFutureWeeks,
  type RegenerateFutureInput,
} from './regenerate-future';

const template: Template = parseTemplate(
  readFileSync(new URL('../../../templates/marathon-2day-v1.json', import.meta.url), 'utf8'),
);

const TODAY = '2026-12-06';

const profile = {
  results: [{ distance_m: 21_097.5, time_s: 8_542, date: '2026-08-23', allOut: true }],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none' as const,
};

const goal = { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' };

const vdotInfo: VdotInfo = { currentVdot: 29.72, confidence: 'measured' };

function existingPlan(): Plan {
  return generatePlan(template, profile, goal, vdotInfo, '2026-09-07').plan;
}

function input(overrides: Partial<RegenerateFutureInput> = {}): RegenerateFutureInput {
  return {
    existingPlan: existingPlan(),
    template,
    profile,
    goal,
    vdotInfo,
    today: TODAY,
    ...overrides,
  };
}

describe('nextPlanWeekStart', () => {
  it('returns the Monday of the first week strictly after today', () => {
    expect(nextPlanWeekStart('2026-12-06')).toBe('2026-12-07');
    expect(nextPlanWeekStart('2026-12-07')).toBe('2026-12-14');
    expect(nextPlanWeekStart('2026-12-08')).toBe('2026-12-14');
  });

  it('rejects an invalid local date', () => {
    expect(() => nextPlanWeekStart('2026-02-30')).toThrow(RangeError);
    expect(() => nextPlanWeekStart('')).toThrow(RangeError);
  });
});

describe('regenerateFutureWeeks', () => {
  it('keeps every week starting on or before today byte-identical and regenerates the rest', () => {
    const existing = existingPlan();
    const frozen = existing.weeks.filter((week) => week.startDate <= TODAY);
    const future = existing.weeks.filter((week) => week.startDate > TODAY);
    expect(frozen.length).toBeGreaterThan(0);
    expect(future.length).toBeGreaterThan(0);

    const fasterGoal = { ...goal, time_s: 13_500 };
    const result = regenerateFutureWeeks(
      input({
        existingPlan: existing,
        goal: fasterGoal,
        vdotInfo: { currentVdot: 31.2, confidence: 'measured' },
      }),
    );

    expect(result.plan.version).toBe(existing.version + 1);
    expect(result.plan.id).toBe(existing.id);
    expect(result.plan.createdAt).toBe(existing.createdAt);
    expect(result.plan.updatedAt).toBe(`${TODAY}T00:00:00.000Z`);

    for (const week of frozen) {
      const kept = result.plan.weeks.find((candidate) => candidate.weekNo === week.weekNo);
      expect(kept).toStrictEqual(week);
    }

    const newFuture = result.plan.weeks.filter((week) => week.startDate > TODAY);
    expect(newFuture.length).toBeGreaterThan(0);
    expect(JSON.stringify(newFuture)).not.toBe(JSON.stringify(future));

    const weekNumbers = result.plan.weeks.map((week) => week.weekNo);
    expect(weekNumbers).toStrictEqual(
      Array.from({ length: result.plan.weeks.length }, (_, index) => index + 1),
    );
    for (const week of result.plan.weeks) {
      for (const session of week.sessions) {
        expect(session.weekNo).toBe(week.weekNo);
      }
    }

    expect(result.diff.identical).toBe(false);
    expect(result.diff.changedWeeks.every((week) => week.weekNo > frozen.length)).toBe(true);
    expect(result.diff.changedWeeks.length).toBeGreaterThan(0);
  });

  it('is deterministic and does not mutate the existing plan', () => {
    const existing = existingPlan();
    const snapshot = JSON.stringify(existing);
    const first = regenerateFutureWeeks(
      input({ existingPlan: existing, goal: { ...goal, time_s: 13_500 } }),
    );
    const second = regenerateFutureWeeks(
      input({ existingPlan: existing, goal: { ...goal, time_s: 13_500 } }),
    );

    expect(first).toStrictEqual(second);
    expect(JSON.stringify(existing)).toBe(snapshot);
  });

  it('removes future weeks when the new race date falls before the next future Monday', () => {
    const existing = existingPlan();
    const today = '2026-12-07';
    const frozen = existing.weeks.filter((week) => week.startDate <= today);
    expect(frozen.length).toBeGreaterThan(0);

    const result = regenerateFutureWeeks(
      input({
        existingPlan: existing,
        today,
        goal: { ...goal, raceDate: '2026-12-10' },
      }),
    );

    expect(result.plan.weeks).toStrictEqual(frozen);
    expect(result.plan.weeks.every((week) => week.startDate <= today)).toBe(true);
    expect(result.diff.changedWeeks.every((week) => week.change === 'removed')).toBe(true);
  });

  it('fails closed on invalid inputs and when no week can remain', () => {
    const existing = existingPlan();

    expect(() => regenerateFutureWeeks(input({ today: 'not-a-date' }))).toThrow(RangeError);
    expect(() =>
      regenerateFutureWeeks(input({ goal: { ...goal, raceDate: 'not-a-date' } })),
    ).toThrow(RangeError);
    expect(() =>
      regenerateFutureWeeks(input({ existingPlan: { ...existing, weeks: [] } as unknown as Plan })),
    ).toThrow(RangeError);
    expect(() =>
      regenerateFutureWeeks(
        input({
          existingPlan: { ...existing, weeks: existing.weeks.filter((w) => w.startDate > TODAY) },
          today: TODAY,
          goal: { ...goal, raceDate: '2026-12-06' },
        }),
      ),
    ).toThrow(RangeError);
  });

  it('preserves a manually edited future session across regeneration', () => {
    const existing = existingPlan();
    const futureWeek = existing.weeks.find((week) => week.startDate > TODAY);
    const target = futureWeek?.sessions[0];
    expect(futureWeek).toBeDefined();
    expect(target).toBeDefined();
    if (futureWeek === undefined || target === undefined) {
      return;
    }

    const edited = updatePlannedSession({
      plan: existing,
      weekNo: futureWeek.weekNo,
      sessionId: target.id,
      patch: { title: 'Owner edited long run', plannedDistanceM: 12_345 },
      todayLocalDate: TODAY,
    }).plan;

    const result = regenerateFutureWeeks(
      input({ existingPlan: edited, goal: { ...goal, time_s: 13_500 } }),
    );

    const carried = result.plan.weeks
      .flatMap((week) => week.sessions)
      .find((session) => session.id === target.id);
    expect(carried).toBeDefined();
    expect(carried?.title).toBe('Owner edited long run');
    expect(carried?.plannedDistanceM).toBe(12_345);
    const containingWeek = result.plan.weeks.find((week) =>
      week.sessions.some((session) => session.id === target.id),
    );
    expect(carried?.weekNo).toBe(containingWeek?.weekNo);
    expect(result.plan.editedSessionIds).toContain(target.id);
  });

  it('keeps a manually moved future session on its new date', () => {
    const existing = existingPlan();
    const futureWeeks = existing.weeks.filter((week) => week.startDate > TODAY);
    const fromWeek = futureWeeks[0];
    const toDate = '2026-12-20';
    const target = fromWeek?.sessions[0];
    expect(fromWeek).toBeDefined();
    expect(target).toBeDefined();
    if (fromWeek === undefined || target === undefined) {
      return;
    }

    const moved = movePlannedSession({
      plan: existing,
      weekNo: fromWeek.weekNo,
      sessionId: target.id,
      toDate,
      todayLocalDate: TODAY,
    }).plan;

    const result = regenerateFutureWeeks(
      input({ existingPlan: moved, goal: { ...goal, time_s: 13_500 } }),
    );

    const carried = result.plan.weeks
      .flatMap((week) => week.sessions)
      .find((session) => session.id === target.id);
    expect(carried?.date).toBe(toDate);
  });

  it('drops edited future sessions that fall outside a shortened plan', () => {
    const existing = existingPlan();
    const lastWeek = existing.weeks[existing.weeks.length - 1];
    const target = lastWeek?.sessions[0];
    expect(lastWeek).toBeDefined();
    expect(target).toBeDefined();
    if (lastWeek === undefined || target === undefined) {
      return;
    }

    const edited = updatePlannedSession({
      plan: existing,
      weekNo: lastWeek.weekNo,
      sessionId: target.id,
      patch: { title: 'Far future edit' },
      todayLocalDate: TODAY,
    }).plan;

    const shortened = regenerateFutureWeeks(
      input({
        existingPlan: edited,
        today: '2026-12-06',
        goal: { ...goal, raceDate: '2026-12-20' },
      }),
    );

    expect(
      shortened.plan.weeks
        .flatMap((week) => week.sessions)
        .some((session) => session.id === target.id),
    ).toBe(false);
    expect(shortened.plan.editedSessionIds).toStrictEqual([]);
  });
});
