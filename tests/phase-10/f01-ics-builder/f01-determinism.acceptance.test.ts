/**
 * Phase 10 F01 — determinism and purity-at-runtime acceptance (AC-F01-1,
 * AC-F01-13; REQ-F01-11, REQ-F01-13; DR-121 A, DR-122 item 8).
 *
 * Same input → byte-identical `content`; no dependence on the host timezone, on
 * object key insertion order or on the wall clock. The module reads no clock and
 * no randomness: with `Date.now` and `Math.random` replaced by throwing stubs
 * the builder still returns the same bytes, and the input is never mutated (a
 * deep-frozen input works too).
 *
 * Static purity (the 18-pattern table, imports, barrel surface, dependency
 * pins) is pinned in the `node --test` guards beside this file.
 */
import { afterAll, describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { Plan, PlannedSession, PlanWeek } from '@coach/shared';

import {
  clone,
  deepFreeze,
  inputFor,
  makeMainPlan,
  makeWeeksPlan,
  totalSessions,
} from './f01-fixtures';

const plan = makeMainPlan();
const input = inputFor(plan);
const baseline = buildPlanIcs(input);

const originalTz = process.env.TZ;

function restoreTz(): void {
  if (originalTz === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTz;
  }
}

afterAll(() => {
  restoreTz();
});

describe('REQ-F01-13 — deterministic output', () => {
  it('returns byte-identical content for repeated calls with the same input', () => {
    for (let call = 0; call < 5; call += 1) {
      const again = buildPlanIcs(input);
      expect(again.content).toBe(baseline.content);
      expect(again.uids).toEqual(baseline.uids);
      expect(again.eventCount).toBe(baseline.eventCount);
      expect(again.filename).toBe(baseline.filename);
    }

    // A separately built fixture of the same plan produces the same bytes.
    expect(buildPlanIcs(inputFor(makeMainPlan())).content).toBe(baseline.content);

    // The 104-week boundary plan is deterministic and counts every session once.
    const big = makeWeeksPlan(104);
    const bigInput = inputFor(big);
    expect(totalSessions(big)).toBe(104);
    expect(buildPlanIcs(bigInput).content).toBe(buildPlanIcs(bigInput).content);
    expect(buildPlanIcs(bigInput).eventCount).toBe(104);
    expect(new Set(buildPlanIcs(bigInput).uids).size).toBe(104);
  });

  it('returns byte-identical content under a different host TZ', () => {
    for (const timeZone of ['Pacific/Kiritimati', 'America/Los_Angeles', 'UTC', 'Europe/Berlin']) {
      process.env.TZ = timeZone;
      const shifted = buildPlanIcs(input);
      expect(shifted.content, timeZone).toBe(baseline.content);
      expect(shifted.uids, timeZone).toEqual(baseline.uids);
    }

    restoreTz();
    expect(buildPlanIcs(input).content).toBe(baseline.content);
  });

  it('does not depend on object key insertion order', () => {
    const reorderedPlan: Plan = {
      weeks: plan.weeks.map((week: PlanWeek): PlanWeek => ({
        sessions: week.sessions.map((entry: PlannedSession): PlannedSession => ({
          templateSessionId: entry.templateSessionId,
          strengthTemplate: entry.strengthTemplate,
          targets: entry.targets.map((target) => ({
            paceSecPerKm: target.paceSecPerKm,
            label: target.label,
          })),
          plannedDistanceM: entry.plannedDistanceM,
          title: entry.title,
          kind: entry.kind,
          slot: entry.slot,
          date: entry.date,
          day: entry.day,
          weekNo: entry.weekNo,
          id: entry.id,
        })),
        isRecovery: week.isRecovery,
        plannedKm: week.plannedKm,
        startDate: week.startDate,
        phase: week.phase,
        weekNo: week.weekNo,
      })),
      inputHash: plan.inputHash,
      version: plan.version,
      templateId: plan.templateId,
      deletedAt: plan.deletedAt,
      updatedAt: plan.updatedAt,
      createdAt: plan.createdAt,
      schemaVersion: plan.schemaVersion,
      id: plan.id,
    };

    const reorderedInput = {
      now: '2026-12-24T14:16:13+07:00',
      defaultSessionTimes: { strength: '18:00', long: '05:00', quality: '05:30' },
      timeZone: 'Asia/Jakarta',
      plan: reorderedPlan,
    };

    expect(buildPlanIcs(reorderedInput).content).toBe(baseline.content);
  });
});

describe('REQ-F01-11 — purity at runtime', () => {
  it('produces the same bytes without calling Date.now or Math.random', () => {
    const originalDateNow = Date.now;
    const originalRandom = Math.random;
    let content = '';
    let uids: readonly string[] = [];

    Date.now = () => {
      throw new Error('Date.now must not be called by buildPlanIcs');
    };
    Math.random = () => {
      throw new Error('Math.random must not be called by buildPlanIcs');
    };
    try {
      const built = buildPlanIcs(input);
      content = built.content;
      uids = built.uids;
    } finally {
      Date.now = originalDateNow;
      Math.random = originalRandom;
    }

    expect(content).toBe(baseline.content);
    expect(uids).toEqual(baseline.uids);
  });

  it('does not mutate the input and works on a deep-frozen input', () => {
    const snapshot = clone(input);
    const fresh = buildPlanIcs(input);
    expect(input).toEqual(snapshot);
    expect(fresh.content).toBe(baseline.content);

    const frozen = deepFreeze(clone(input));
    const frozenResult = buildPlanIcs(frozen);
    expect(frozenResult.content).toBe(baseline.content);
    expect(frozenResult.uids).toEqual(baseline.uids);
    expect(frozenResult.eventCount).toBe(baseline.eventCount);
  });
});
