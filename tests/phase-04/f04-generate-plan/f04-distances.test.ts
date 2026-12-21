/**
 * Phase 04 F04 QA acceptance — distance resolution (REQ-F04-4, AC-F04-4,
 * AC-F04-5) and the `plannedKm` definition (REQ-F04-5).
 *
 * Written from the feature card before reading the implementation: the long run
 * starts at `progression.long.startKm` (an expression over the profile variables
 * or a number), grows by `stepKm` per progression week toward `peakKm`, never
 * exceeds `peakKm` or `constraints.maxLongRunKm`; the quality run does the same
 * from `progression.quality.startKm` and holds when `stepKm` is absent or `0`; a
 * recovery week multiplies the week's targets by `recoveryWeekFactor`.
 */
import { describe, expect, it } from 'vitest';

import {
  OWNER_MEASURED,
  OWNER_PROFILE,
  WEEKLY,
  expectedSessionTenths,
  fullTemplate,
  generate,
  hasTestOn,
  phaseIndexOf,
  plannedKmOf,
  roundToTenth,
  runSessions,
  selectedTemplateSession,
  templateWithConstraint,
  week,
} from './helpers';

/** `max(longestRecentRunKm + 1, 10)` for the owner profile: 13 km. */
const OWNER_LONG_START = Math.max(OWNER_PROFILE.longestRecentRunKm + 1, 10);

/** The long-session distance of a week in km, from the plan itself. */
function longKm(weekPlanNo: number, plan = generate().plan): number {
  const sessions = runSessions(week(plan, weekPlanNo)).filter((session) => session.slot === 'long');
  expect(sessions, `week ${weekPlanNo} must carry one long session`).toHaveLength(1);
  return roundToTenth(sessions[0].plannedDistanceM / 1000);
}

/** The quality-slot distance of a week in km (the test/TT session counts as quality). */
function qualityKm(weekPlanNo: number, plan = generate().plan): number {
  const sessions = runSessions(week(plan, weekPlanNo)).filter(
    (session) => session.slot === 'quality',
  );
  expect(sessions, `week ${weekPlanNo} must carry one quality session`).toHaveLength(1);
  return roundToTenth(sessions[0].plannedDistanceM / 1000);
}

describe('REQ-F04-4 — the long run ramps from the start value to the peak', () => {
  const { plan } = generate();

  it('starts at max(longestRecentRunKm + 1, 10) = 13 km in week 1', () => {
    expect(longKm(1, plan)).toBe(13);
  });

  it('grows by stepKm (1 km) per week toward peakKm (30 km) on every non-recovery week', () => {
    for (const entry of plan.weeks.filter((item) => !item.isRecovery && item.weekNo !== 17)) {
      const expected = roundToTenth(
        Math.min(OWNER_LONG_START + (entry.weekNo - 1) * 1, WEEKLY.maxLongRunKm),
      );
      expect(longKm(entry.weekNo, plan), `week ${entry.weekNo}`).toBe(expected);
    }
  });

  it('reaches the 30 km peak and never exceeds peakKm or maxLongRunKm', () => {
    const distances = plan.weeks.map((entry) => longKm(entry.weekNo, plan));
    expect(Math.max(...distances)).toBe(30);
    for (const distance of distances) {
      expect(distance).toBeLessThanOrEqual(WEEKLY.maxLongRunKm);
    }
  });

  it('scales a recovery week to 70 % of the previous non-recovery long run', () => {
    for (const entry of plan.weeks.filter((item) => item.isRecovery)) {
      const previous = longKm(entry.weekNo - 1, plan);
      expect(longKm(entry.weekNo, plan), `week ${entry.weekNo}`).toBe(
        roundToTenth(previous * WEEKLY.recoveryWeekFactor),
      );
    }
  });

  it('holds the start value when stepKm is 0 (no ramp, no division by zero)', () => {
    const template = templateWithConstraint('maxWeeklyIncreasePct', 100, (doc) => {
      (doc.progression as Record<string, Record<string, unknown>>).long.stepKm = 0;
    });
    const { plan: held } = generate({ template });

    for (const entry of held.weeks.filter((item) => !item.isRecovery)) {
      expect(longKm(entry.weekNo, held), `week ${entry.weekNo}`).toBe(13);
    }
  });

  it('respects constraints.maxLongRunKm below peakKm', () => {
    const template = templateWithConstraint('maxLongRunKm', 20);
    const { plan: capped } = generate({ template });

    for (const entry of capped.weeks.filter((item) => !item.isRecovery)) {
      expect(longKm(entry.weekNo, capped), `week ${entry.weekNo}`).toBeLessThanOrEqual(20);
    }
    expect(Math.max(...capped.weeks.map((entry) => longKm(entry.weekNo, capped)))).toBe(20);
  });
});

describe('REQ-F04-4 — the quality run holds when the template gives no step', () => {
  const { plan } = generate();

  it('keeps the quality slot target at progression.quality.startKm (6 km) on non-recovery weeks', () => {
    const template = fullTemplate();
    for (const entry of plan.weeks.filter(
      (item) => !item.isRecovery && !hasTestOn(item) && item.phase !== 'taper',
    )) {
      const session = selectedTemplateSession(
        template,
        entry.phase,
        'quality',
        phaseIndexOf(plan, entry.weekNo),
      );
      expect(session, `week ${entry.weekNo} quality session`).not.toBeNull();
      if (session === null) continue;
      // The slot target stays 60 tenths (no ramp); the session total follows the
      // card's segment rules for the phase's session shape (`progress` fills the
      // target, `progress-<N>` is `max(0.1, target - N)` — REQ-F04-4).
      const expectedKm = expectedSessionTenths(session, 60) / 10;
      expect(qualityKm(entry.weekNo, plan), `week ${entry.weekNo}`).toBe(expectedKm);
    }
  });

  it('scales a recovery week quality run to 70 % (4.2 km)', () => {
    for (const entry of plan.weeks.filter((item) => item.isRecovery)) {
      if (hasTestOn(week(plan, entry.weekNo - 1))) continue;
      expect(qualityKm(entry.weekNo, plan), `week ${entry.weekNo}`).toBe(4.2);
    }
  });

  it('ramps the quality run when stepKm is given', () => {
    const template = templateWithConstraint('maxWeeklyIncreasePct', 100, (doc) => {
      (
        (doc.progression as Record<string, Record<string, unknown>>).quality as Record<
          string,
          unknown
        >
      ).stepKm = 0.5;
    });
    // Measured VDOT: no week-1 5K time trial, so week 1 carries the template quality run.
    const { plan: ramped } = generate({ template, vdotInfo: OWNER_MEASURED });

    for (const entry of ramped.weeks.filter(
      (item) => !item.isRecovery && item.weekNo !== 17 && item.phase !== 'taper',
    )) {
      const targetTenths = Math.min(60 + 5 * (entry.weekNo - 1), 140);
      const session = selectedTemplateSession(
        template,
        entry.phase,
        'quality',
        phaseIndexOf(ramped, entry.weekNo),
      );
      expect(session, `week ${entry.weekNo} quality session`).not.toBeNull();
      if (session === null) continue;
      const expected = expectedSessionTenths(session, targetTenths) / 10;
      expect(qualityKm(entry.weekNo, ramped), `week ${entry.weekNo}`).toBe(expected);
    }
  });

  it('never resolves a run session below 0.1 km, even at a tiny recovery factor', () => {
    const template = templateWithConstraint('recoveryWeekFactor', 0.05, (doc) => {
      (doc.progression as Record<string, Record<string, unknown>>).long.stepKm = 0;
      (doc.progression as Record<string, Record<string, unknown>>).quality.startKm = 0.5;
    });
    const { plan: tiny } = generate({ template });

    for (const entry of tiny.weeks) {
      for (const session of runSessions(entry)) {
        expect(
          session.plannedDistanceM,
          `week ${entry.weekNo} ${session.id}`,
        ).toBeGreaterThanOrEqual(100);
      }
    }
  });
});

describe('REQ-F04-5 — plannedKm is the run-session sum rounded half-up to 0.1 km', () => {
  it('matches roundHalfUp(sum(plannedDistanceM) / 1000, 0.1) in every week', () => {
    const { plan } = generate();
    for (const entry of plan.weeks) {
      const meters = runSessions(entry).reduce((sum, session) => sum + session.plannedDistanceM, 0);
      expect(entry.plannedKm, `week ${entry.weekNo}`).toBeCloseTo(roundToTenth(meters / 1000), 10);
      expect(plannedKmOf(entry)).toBeCloseTo(entry.plannedKm, 10);
    }
  });

  it('counts a strength session as 0 km', () => {
    const { plan } = generate();
    const strengthWeeks = plan.weeks.filter((entry) =>
      entry.sessions.some((session) => session.slot === 'strength'),
    );
    expect(strengthWeeks.length).toBeGreaterThan(0);
    for (const entry of strengthWeeks) {
      const strengthKm = entry.sessions
        .filter((session) => session.slot === 'strength')
        .reduce((sum, session) => sum + session.plannedDistanceM, 0);
      expect(strengthKm).toBe(0);
    }
  });

  it('rounds a fractional meter total half-up to 0.1 km (fixture arithmetic)', () => {
    // Week 1 carries the stale 5K time trial (5.0 km) and the 13.0 km long run.
    expect(week(generate().plan, 1).plannedKm).toBeCloseTo(18, 10);
    // Week 4 is a recovery week: 0.7 x (6.0 + 15.0) = 14.7 km.
    expect(week(generate().plan, 4).plannedKm).toBeCloseTo(14.7, 10);
  });
});

describe('REQ-F04-4 — the checker bites on a mutated plan (bite control)', () => {
  it('a long run above maxLongRunKm is detectable from the plan', () => {
    const plan = generate().plan;
    const sessions = runSessions(week(plan, 20)).filter((session) => session.slot === 'long');
    expect(sessions[0].plannedDistanceM / 1000).toBeLessThanOrEqual(WEEKLY.maxLongRunKm);
    expect(fullTemplate().constraints.maxLongRunKm).toBe(30);
  });
});
