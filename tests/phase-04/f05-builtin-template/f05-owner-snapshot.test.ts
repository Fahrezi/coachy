/**
 * Phase 04 F05 QA acceptance — the owner plan snapshot (the Phase 4 headline).
 *
 * Appendix A profile + `templates/marathon-2day-v1.json` + `now = '2026-11-23'`
 * through `generatePlan`:
 *   - AC-F05-5: 30 weeks, `version 1`, `templateId`, valid per `planSchema`, and
 *     the stored `{ plan, warnings }` snapshot matches.
 *   - AC-F05-6: the snapshot invariants, asserted independently of the snapshot
 *     (placement, recovery weeks, taper, the volume rule, the pace envelope, the
 *     half-marathon test week and the week-1 5K time trial).
 *   - AC-F05-9 (plan half): the taper really reduces volume — 14.0 / 10.0 / 6.0 km
 *     long runs and 18.0 / 14.0 / 10.0 `plannedKm`, week 30 ≤ 6 km, 4 km quality.
 *
 * The snapshot file `owner-plan.snapshot.json` was written **after** reading the
 * delivered output (REQ-F05-7) and is a regression lock: it is never edited to
 * make a red go away. If a later Phase 4 feature legitimately changes generation
 * output, regenerate it with the reason recorded in that feature's gate.
 *
 * Written from the feature card before reading `generate-plan.ts`.
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { Plan, PlanWarning } from '../../../packages/shared/src/domain/plan';
import { planSchema } from '../../../packages/shared/src/domain/plan';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import { volumeRuleViolations } from '../f04-generate-plan/helpers';
import {
  HALF_TEST_WEEK,
  OWNER_GOAL,
  OWNER_NOW,
  OWNER_PROFILE,
  OWNER_VDOT,
  OWNER_VDOT_INFO,
  OWNER_WEEKS,
  TAPER_LONG_KM,
  TAPER_LONG_TOKENS,
  TAPER_PLANNED_KM,
  TAPER_QUALITY_KM,
  longRunOf,
  ownerGeneration,
  paceViolations,
  placementViolations,
  rawJsonDocument,
  readText,
  runSessions,
  sessionsOn,
  taperViolations,
  templateJson,
  templateSessionIdOf,
  weekOf,
} from './helpers';

const SNAPSHOT_PATH = join(import.meta.dirname, 'owner-plan.snapshot.json');

interface OwnerSnapshot {
  plan: Plan;
  warnings: PlanWarning[];
}

const stored = JSON.parse(readText(SNAPSHOT_PATH)) as OwnerSnapshot;

/** The weekday a local date falls on (`mon` … `sun`). */
function weekdayOf(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const index = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][index] ?? '';
}

describe('AC-F05-5 — the owner plan for the built-in template and Appendix A', () => {
  const { plan, warnings } = ownerGeneration();

  it('is the 30-week plan of the Appendix A scenario', () => {
    expect(plan.weeks).toHaveLength(OWNER_WEEKS);
    expect(plan.weeks[0].weekNo).toBe(1);
    expect(plan.weeks.at(-1)?.weekNo).toBe(OWNER_WEEKS);
    expect(plan.weeks[0].startDate).toBe(OWNER_NOW);
  });

  it('carries version 1 and the template id', () => {
    expect(plan.version).toBe(1);
    expect(plan.templateId).toBe('marathon-2day-v1');
    expect(plan.templateId).toBe(templateJson().id);
  });

  it('is a valid Plan per the strict shared schema', () => {
    const parsed = planSchema.safeParse(plan);
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [])).toBe(true);
  });

  it('warns exactly stale_fitness then long_run_share_above_limit', () => {
    expect(warnings.map((warning) => warning.code)).toEqual([
      'stale_fitness',
      'long_run_share_above_limit',
    ]);
    for (const warning of warnings) {
      expect(warning.message.length).toBeGreaterThan(0);
      expect(warning.message.length).toBeLessThanOrEqual(500);
    }
  });

  it('matches the stored { plan, warnings } snapshot', () => {
    expect(warnings).toEqual(stored.warnings);
    expect(plan).toEqual(stored.plan);
    // Byte-identical generation: the snapshot is a deterministic regression lock.
    expect(JSON.stringify(ownerGeneration())).toBe(
      JSON.stringify({ plan: stored.plan, warnings: stored.warnings }),
    );
  });

  it('stores the full plan in the snapshot, not a summary', () => {
    expect(stored.plan.weeks).toHaveLength(OWNER_WEEKS);
    expect(stored.plan.templateId).toBe('marathon-2day-v1');
    for (const week of stored.plan.weeks) {
      expect(week.sessions.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('fails on drift: a hand-edited template no longer matches the snapshot', () => {
    // The card's failure mode: a hand edit to the built-in template without updating the snapshot
    // must be caught. One taper offset is widened (14 km -> 12 km), everything else untouched.
    const document = rawJsonDocument() as unknown as {
      sessions: Array<{ id: string; segments: Array<{ distanceKm?: unknown }> }>;
    };
    const edited = document.sessions.find((session) => session.id === 'l-taper-16');
    expect(edited).toBeDefined();
    if (edited?.segments[0] !== undefined) edited.segments[0].distanceKm = 'progress-18';

    const drifted = ownerGeneration({ template: parseTemplate(JSON.stringify(document)) });
    expect(JSON.stringify(drifted.plan)).not.toBe(JSON.stringify(stored.plan));
    expect(
      drifted.plan.weeks.filter((entry) => entry.phase === 'taper').map((entry) => entry.plannedKm),
    ).not.toEqual([...TAPER_PLANNED_KM]);
    // The stored snapshot is untouched by the probe.
    const reread = JSON.parse(readText(SNAPSHOT_PATH)) as OwnerSnapshot;
    expect(reread.plan.weeks).toHaveLength(OWNER_WEEKS);
  });
});

describe('AC-F05-6 — snapshot invariants, asserted independently of the snapshot', () => {
  const { plan } = ownerGeneration();

  it('places the quality session on Saturday and the long run on Sunday in every week', () => {
    expect(placementViolations(plan, 'sat', 'sun')).toEqual([]);
  });

  it('marks the same recovery weeks and taper weeks', () => {
    expect(plan.weeks.filter((entry) => entry.isRecovery).map((entry) => entry.weekNo)).toEqual([
      4, 8, 12, 16, 20, 24,
    ]);
    expect(
      plan.weeks.filter((entry) => entry.phase === 'taper').map((entry) => entry.weekNo),
    ).toEqual([28, 29, 30]);
    expect(taperViolations(plan)).toEqual([]);
  });

  it('never rises more than +10 % between consecutive non-recovery weeks (REQ-F04-5)', () => {
    const violations = volumeRuleViolations(plan, {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
    });
    expect(violations).toEqual([]);
  });

  it('resolves every pace token to an integer in [1, 3600] s/km', () => {
    expect(paceViolations(plan)).toEqual([]);
    const targets = plan.weeks.flatMap((entry) =>
      runSessions(entry).flatMap((session) => session.targets),
    );
    expect(targets.length).toBeGreaterThan(0);
  });

  it('places the half-marathon test in week roundHalfUp(0.55 × 30) = 17', () => {
    expect(HALF_TEST_WEEK).toBe(17);
    const halfWeeks = plan.weeks.filter((entry) =>
      entry.sessions.some(
        (session) => session.kind === 'race' && session.plannedDistanceM === 21_097,
      ),
    );
    expect(halfWeeks.map((entry) => entry.weekNo)).toEqual([HALF_TEST_WEEK]);
    const half = sessionsOn(weekOf(plan, HALF_TEST_WEEK), 'sat')[0];
    expect(half.slot).toBe('quality');
    expect(half.plannedDistanceM).toBe(21_097);
  });

  it('adds the week-1 5K time trial for the stale baseline', () => {
    const week1Saturday = sessionsOn(weekOf(plan, 1), 'sat');
    expect(week1Saturday).toHaveLength(1);
    expect(week1Saturday[0].kind).toBe('time_trial');
    expect(week1Saturday[0].plannedDistanceM).toBe(5_000);
    expect(week1Saturday[0].date).toBe('2026-11-28');
    expect(weekdayOf(week1Saturday[0].date)).toBe('sat');
  });

  it('keeps the peak 8 km goal-pace finish in week 26', () => {
    const finishWeeks = plan.weeks.filter(
      (entry) => templateSessionIdOf(entry, 'long') === 'l-mp-finish',
    );
    expect(finishWeeks.map((entry) => entry.weekNo)).toEqual([26]);
    const finish = longRunOf(weekOf(plan, 26));
    expect(finish?.targets.map((target) => target.label)).toContain('goal');
    expect(plan.weeks.filter((entry) => entry.phase === 'peak').length).toBeGreaterThan(0);
  });

  it('dates every session on the weekday its slot belongs to', () => {
    for (const entry of plan.weeks) {
      for (const session of entry.sessions) {
        expect(weekdayOf(session.date), `week ${entry.weekNo} ${session.day} ${session.date}`).toBe(
          session.day,
        );
        expect(session.weekNo).toBe(entry.weekNo);
      }
    }
  });

  it('ends on the goal race date with the taper in place', () => {
    const last = plan.weeks.at(-1);
    expect(last?.startDate).toBe('2027-06-14');
    const raceWeekSunday = sessionsOn(weekOf(plan, OWNER_WEEKS), 'sun')[0];
    expect(raceWeekSunday.date).toBe(OWNER_GOAL.raceDate);
  });
});

describe('AC-F05-9 (plan half) — the taper reduces volume (DR-60 B)', () => {
  const { plan } = ownerGeneration();

  it('resolves the three taper long runs to 14 / 10 / 6 km in rotation order', () => {
    const taperWeeks = plan.weeks.filter((entry) => entry.phase === 'taper');
    expect(taperWeeks.map((entry) => longRunOf(entry)?.plannedDistanceM)).toEqual(
      TAPER_LONG_KM.map((km) => km * 1000),
    );
    expect(taperWeeks.map((entry) => templateSessionIdOf(entry, 'long'))).toEqual([
      'l-taper-16',
      'l-taper-20',
      'l-taper-24',
    ]);
  });

  it('keeps the taper plannedKm strictly decreasing at 18.0 / 14.0 / 10.0', () => {
    const taperWeeks = plan.weeks.filter((entry) => entry.phase === 'taper');
    expect(taperWeeks.map((entry) => entry.plannedKm)).toEqual([...TAPER_PLANNED_KM]);
    const beforeTaper = weekOf(plan, 27);
    for (const entry of taperWeeks) expect(entry.plannedKm).toBeLessThan(beforeTaper.plannedKm);
    expect(taperViolations(plan)).toEqual([]);
  });

  it('carries at most 6 km on the race-week Sunday (no 30 km session on 2027-06-20)', () => {
    const sunday = sessionsOn(weekOf(plan, OWNER_WEEKS), 'sun');
    expect(sunday).toHaveLength(1);
    expect(sunday[0].date).toBe('2027-06-20');
    expect(sunday[0].plannedDistanceM).toBeLessThanOrEqual(6_000);
    for (const entry of plan.weeks.filter((week) => week.phase === 'taper')) {
      expect(longRunOf(entry)?.plannedDistanceM).toBeLessThan(30_000);
    }
  });

  it('keeps the taper quality session at the fixed 4 km', () => {
    for (const entry of plan.weeks.filter((week) => week.phase === 'taper')) {
      for (const session of sessionsOn(entry, 'sat')) {
        expect(session.plannedDistanceM).toBe(TAPER_QUALITY_KM * 1000);
      }
    }
  });

  it('documents the retired bare-progress taper as the negative control source', () => {
    // The three tokens are the template's, and the generator resolves them against the 30 km peak:
    // 30 − 16 / 20 / 24 = 14 / 10 / 6. A bare `progress` taper would hold 30 km in every taper week
    // (the pre-DR-60 delivery); `f05-boundaries.test.ts` proves that shape fails AC-F05-9.
    expect(TAPER_LONG_TOKENS).toEqual(['progress-16', 'progress-20', 'progress-24']);
    expect(templateJson().progression.long.peakKm).toBe(30);
  });
});

describe('the owner fixture is synthetic only (privacy invariant)', () => {
  it('uses the Appendix A demo numbers, no identifier and no real health data', () => {
    expect(OWNER_PROFILE).toEqual({
      longestRecentRunKm: 12,
      avgWeeklyKm4w: 20,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon', 'wed', 'thu'],
    });
    expect(OWNER_VDOT).toBe(29.72);
    expect(OWNER_VDOT_INFO.confidence).toBe('stale');
    const serialized = JSON.stringify({ profile: OWNER_PROFILE, goal: OWNER_GOAL });
    expect(serialized).not.toMatch(/@/);
    expect(serialized).not.toMatch(/name|email|phone|address/i);
  });
});
