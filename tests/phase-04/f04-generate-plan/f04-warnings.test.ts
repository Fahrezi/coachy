/**
 * Phase 04 F04 QA acceptance — the four warnings (AC-F04-9, REQ-F04-11).
 *
 * Written from the feature card before reading the implementation: the four codes
 * come from `PLANNER_LIMITS.warningCodes`, each warning carries a fixed English
 * message (no user text) and an optional `weekNo`, the order is deterministic,
 * `long_run_share_above_limit` fires when the peak long-run share exceeds
 * `constraints.allowLongRunShareAbove`, and `volume_ramp_unreachable` fires when the
 * +10 % ramp or the long-run step cannot reach the peak inside the plan's weeks —
 * including `maxWeeklyIncreasePct === 0`, `stepKm === 0` and a brand-new runner
 * (`avgWeeklyKm4w === 0`), with **no** `RangeError` from `volumeReadiness`
 * (`B-03-11`, DR-50 §A7).
 */
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import { planSchema } from '../../../packages/shared/src/domain/plan';

import {
  OWNER_MEASURED,
  generate,
  roundHalfUp,
  runSessions,
  templateWithConstraint,
  week,
} from './helpers';

/** Round half-up to 3 decimals, as `volumeReadiness` reports the share. */
function share3(value: number): number {
  return Math.floor(value * 1000 + 0.5) / 1000;
}

/** The peak weekly km and peak long-run km of a plan (the `volumeReadiness` inputs). */
function peaks(plan: ReturnType<typeof generate>['plan']): {
  peakWeeklyKm: number;
  peakLongRunKm: number;
} {
  const peakWeeklyKm = Math.max(...plan.weeks.map((entry) => entry.plannedKm));
  const peakLongRunKm = Math.max(
    ...plan.weeks.flatMap((entry) =>
      runSessions(entry)
        .filter((session) => session.slot === 'long')
        .map((session) => session.plannedDistanceM / 1000),
    ),
  );
  return { peakWeeklyKm, peakLongRunKm };
}

describe('AC-F04-9 — long_run_share_above_limit fires exactly when the peak share exceeds the flag', () => {
  it.each([0.5, 0.6, 0.7, 0.8, 0.9, 1])('allowLongRunShareAbove = %f', (flag) => {
    const template = templateWithConstraint('allowLongRunShareAbove', flag);
    const { plan, warnings } = generate({ template, vdotInfo: OWNER_MEASURED });
    const { peakWeeklyKm, peakLongRunKm } = peaks(plan);
    const share = share3(peakLongRunKm / peakWeeklyKm);
    const expected = share > flag;

    expect(
      warnings.some((warning) => warning.code === 'long_run_share_above_limit'),
      `share ${share} vs flag ${flag}`,
    ).toBe(expected);
    if (expected) {
      const warning = warnings.find((item) => item.code === 'long_run_share_above_limit');
      expect(warning?.message.length).toBeGreaterThan(0);
      if (warning?.weekNo !== undefined) {
        expect(warning.weekNo).toBeGreaterThanOrEqual(1);
        expect(warning.weekNo).toBeLessThanOrEqual(plan.weeks.length);
      }
    }
  });

  it('the owner plan reports the share warning (30 km long run in a 36 km week > 0.6)', () => {
    const { plan, warnings } = generate();
    const { peakWeeklyKm, peakLongRunKm } = peaks(plan);
    expect(share3(peakLongRunKm / peakWeeklyKm)).toBeGreaterThan(0.6);
    expect(warnings.map((warning) => warning.code)).toContain('long_run_share_above_limit');
  });
});

describe('AC-F04-9 — volume_ramp_unreachable fires when the peak cannot be reached', () => {
  it('maxWeeklyIncreasePct = 0 with a required rise warns without a RangeError', () => {
    const template = templateWithConstraint('maxWeeklyIncreasePct', 0);
    const { plan, warnings } = generate({ template, vdotInfo: OWNER_MEASURED });

    expect(warnings.map((warning) => warning.code)).toContain('volume_ramp_unreachable');
    expect(plan.weeks.length).toBe(30);
  });

  it('stepKm = 0 with a required long-run rise warns and holds the start value', () => {
    const template = templateWithConstraint('recoveryWeekFactor', 0.7, (doc) => {
      (doc.progression as Record<string, Record<string, unknown>>).long.stepKm = 0;
    });
    const { plan, warnings } = generate({ template, vdotInfo: OWNER_MEASURED });

    expect(warnings.map((warning) => warning.code)).toContain('volume_ramp_unreachable');
    const longDistances = plan.weeks
      .filter((entry) => !entry.isRecovery)
      .map(
        (entry) =>
          runSessions(entry).find((session) => session.slot === 'long')?.plannedDistanceM ?? 0,
      );
    expect(new Set(longDistances)).toEqual(new Set([13_000]));
  });

  it('a short compressed horizon never throws and stays a valid plan', () => {
    const { plan, warnings } = generate({
      now: '2027-04-26',
      profile: {
        longestRecentRunKm: 6,
        avgWeeklyKm4w: 8,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: ['mon'],
      },
      vdotInfo: OWNER_MEASURED,
    });

    expect(plan.weeks).toHaveLength(8);
    expect(warnings.map((warning) => warning.code)).toContain('compressed_plan');
    expect(planSchema.safeParse(plan).success).toBe(true);
  });

  it('a brand-new runner (avgWeeklyKm4w = 0, longestRecentRunKm = 0) never throws from volumeReadiness', () => {
    const brandNew = {
      longestRecentRunKm: 0,
      avgWeeklyKm4w: 0,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon'],
    };

    // DR-50 A7 / B-03-11: the planner seeds the model with week-1 volume, so the
    // zero profile never reaches `volumeReadiness` as 0 and no RangeError escapes.
    expect(() => generate({ profile: brandNew, vdotInfo: OWNER_MEASURED })).not.toThrow(RangeError);
    const { plan, warnings } = generate({ profile: brandNew, vdotInfo: OWNER_MEASURED });
    expect(plan.weeks).toHaveLength(30);
    // The plan's own peak is reachable from the seeded week-1 volume, so the model
    // reports it ready (the warning set is measured, not asserted beyond the codes).
    for (const warning of warnings) {
      expect(PLANNER_LIMITS.warningCodes).toContain(warning.code);
    }
    // Every week still carries a run and a positive volume.
    for (const entry of plan.weeks) {
      expect(entry.plannedKm).toBeGreaterThan(0);
    }
  });

  it('does not warn when the plan comfortably reaches the peak', () => {
    const { warnings } = generate({
      now: '2026-08-03',
      vdotInfo: OWNER_MEASURED,
      template: templateWithConstraint('allowLongRunShareAbove', 1),
    });

    expect(warnings.map((warning) => warning.code)).not.toContain('volume_ramp_unreachable');
    expect(warnings.map((warning) => warning.code)).toEqual([]);
  });

  it('maxWeeklyIncreasePct is never handed to volumeReadiness as a collapse', () => {
    // A zero rate reports the warning without calling the model: the model would
    // throw a RangeError for `maxWeeklyIncreasePct <= 0` with a rising peak.
    const template = templateWithConstraint('maxWeeklyIncreasePct', 0);
    expect(() => generate({ template, vdotInfo: OWNER_MEASURED })).not.toThrow();
  });
});

describe('REQ-F04-11 — warning shape, messages and deterministic order', () => {
  const { plan, warnings } = generate();

  it('uses only the four contracted codes, in a stable order', () => {
    for (const warning of warnings) {
      expect(PLANNER_LIMITS.warningCodes).toContain(warning.code);
      expect(typeof warning.message).toBe('string');
      expect(warning.message.length).toBeGreaterThan(0);
      expect(warning.message.length).toBeLessThanOrEqual(200);
    }
    const second = generate().warnings;
    expect(second.map((warning) => warning.code)).toEqual(warnings.map((warning) => warning.code));
    expect(second.map((warning) => warning.message)).toEqual(
      warnings.map((warning) => warning.message),
    );
  });

  it('carries no user text in a fixed English message', () => {
    const userValues = ['qa-marathon-2day-v1', 'QA marathon', '42195', '14400', 'Half marathon'];
    for (const warning of warnings) {
      for (const value of userValues) {
        expect(warning.message, `${warning.code} leaks "${value}"`).not.toContain(value);
      }
      expect(warning.message).toMatch(/^[\x20-\x7E]+$/);
    }
  });

  it('emits compressed_plan first when a plan is compressed', () => {
    const compressed = generate({ now: '2027-02-08', vdotInfo: OWNER_MEASURED }).warnings;
    expect(compressed[0]?.code).toBe('compressed_plan');
    expect(compressed.filter((warning) => warning.code === 'compressed_plan')).toHaveLength(1);
  });

  it('keeps stale_fitness and the 5K time trial consistent', () => {
    const stale = generate();
    const measured = generate({ vdotInfo: OWNER_MEASURED });
    const hasTimeTrial = (candidate: typeof plan) =>
      candidate.weeks.some((entry) =>
        entry.sessions.some((session) => session.kind === 'time_trial'),
      );

    expect(hasTimeTrial(stale.plan)).toBe(true);
    expect(stale.warnings.map((warning) => warning.code)).toContain('stale_fitness');
    expect(hasTimeTrial(measured.plan)).toBe(false);
    expect(measured.warnings.map((warning) => warning.code)).not.toContain('stale_fitness');
    expect(week(plan, 1).sessions.some((session) => session.kind === 'time_trial')).toBe(true);
  });

  it('reports the compressed_plan weekNo inside the plan when present', () => {
    const compressed = generate({ now: '2027-02-08' });
    const warning = compressed.warnings.find((item) => item.code === 'compressed_plan');
    expect(warning).toBeDefined();
    if (warning?.weekNo !== undefined) {
      expect(warning.weekNo).toBeGreaterThanOrEqual(1);
      expect(warning.weekNo).toBeLessThanOrEqual(compressed.plan.weeks.length);
    }
    expect(compressed.plan.weeks).toHaveLength(19);

    // The fraction test is resolved against the compressed length: 0.55 x 19 = 10.45 -> 10.
    const testWeek = roundHalfUp(0.55 * 19);
    const test = compressed.plan.weeks
      .find((entry) => entry.weekNo === testWeek)
      ?.sessions.find(
        (session) => session.templateSessionId === null && session.slot !== 'strength',
      );
    expect(test?.title).toBe('Half marathon test');
  });
});
