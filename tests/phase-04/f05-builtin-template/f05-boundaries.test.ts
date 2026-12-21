/**
 * Phase 04 F05 QA acceptance — boundaries and the taper negative control.
 *
 * Card §"Required Test Coverage", boundaries:
 *   - the template's `weeks` clamp values are reachable with the same template
 *     (25-week and 40-week horizons, plus the `weeks.min` compressed case);
 *   - the long-run start expression round-trips: `longestRecentRunKm` 11 → 12 km,
 *     and the `max(..., 10)` floor: `longestRecentRunKm` 2 → 10 km;
 *   - the taper rotation: the three `taper` long sessions resolve to 14 / 10 / 6 km
 *     and the retired pre-DR-60 bare-`progress` taper (30 km, including the race
 *     date) **must fail** AC-F05-9.
 *
 * Written from the feature card before reading `generate-plan.ts`.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import type { Template } from '../../../packages/shared/src/domain/template';
import { volumeRuleViolations } from '../f04-generate-plan/helpers';
import {
  OWNER_GOAL,
  OWNER_NOW,
  OWNER_PROFILE,
  TAPER_LONG_TOKENS,
  addDays,
  jsonText,
  longRunOf,
  ownerGeneration,
  placementViolations,
  rawJsonDocument,
  taperViolations,
  templateJson,
  weekOf,
} from './helpers';

interface MutableDocument {
  sessions: Array<Record<string, unknown>>;
}

/** The shipped document with its taper long sessions replaced by `tokens`, re-parsed. */
function templateWithTaperLongs(tokens: readonly string[]): Template {
  const document = rawJsonDocument() as unknown as MutableDocument;
  const kept = document.sessions.filter(
    (session) => !(session.phase === 'taper' && session.slot === 'long'),
  );
  document.sessions = [
    ...kept,
    ...tokens.map((token, index) => ({
      id: `qa-taper-${index + 1}`,
      phase: 'taper',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: token, pace: 'easy_slow' }],
    })),
  ];

  return parseTemplate(JSON.stringify(document));
}

/** The expected recovery weeks of a plan: every `every`-th week outside the taper. */
function expectedRecoveryWeeks(totalWeeks: number, taperWeeks: number, every: number): number[] {
  const firstTaper = totalWeeks - taperWeeks + 1;
  return Array.from({ length: totalWeeks }, (_unused, index) => index + 1).filter(
    (weekNo) => weekNo % every === 0 && weekNo < firstTaper,
  );
}

describe('boundaries — the same template spans the contracted week horizons', () => {
  const template = templateJson();

  it.each([
    ['25-week horizon', 24 * 7 + 3, 25],
    ['40-week horizon', 39 * 7 + 3, 40],
  ])('%s generates a plan of that length with the taper last', (_label, days, weeks) => {
    const raceDate = addDays(OWNER_NOW, days);
    const { plan } = ownerGeneration({ template, goal: { ...OWNER_GOAL, raceDate } });

    expect(plan.weeks).toHaveLength(weeks);
    expect(plan.templateId).toBe('marathon-2day-v1');
    expect(
      plan.weeks.filter((entry) => entry.phase === 'taper').map((entry) => entry.weekNo),
    ).toEqual([weeks - 2, weeks - 1, weeks]);
    expect(plan.weeks.filter((entry) => entry.isRecovery).map((entry) => entry.weekNo)).toEqual(
      expectedRecoveryWeeks(
        weeks,
        template.constraints.taperWeeks,
        template.constraints.recoveryWeekEvery,
      ),
    );
    expect(placementViolations(plan, 'sat', 'sun')).toEqual([]);
    expect(taperViolations(plan)).toEqual([]);
    expect(
      volumeRuleViolations(plan, {
        maxWeeklyIncreasePct: template.constraints.maxWeeklyIncreasePct,
        allowLongRunShareAbove: template.constraints.allowLongRunShareAbove,
      }),
    ).toEqual([]);
  });

  it('compresses a race closer than weeks.min to the available weeks and flags it', () => {
    // REQ-F04-2: `available < weeks.min` → the plan has `available` weeks (base weeks dropped
    // first) plus the `compressed_plan` warning; the taper still closes the plan.
    const raceDate = addDays(OWNER_NOW, 11 * 7 + 3);
    const { plan, warnings } = ownerGeneration({ template, goal: { ...OWNER_GOAL, raceDate } });

    expect(plan.weeks).toHaveLength(12);
    expect(plan.weeks.length).toBeLessThan(template.weeks.min);
    expect(warnings.map((warning) => warning.code)).toContain('compressed_plan');
    expect(
      plan.weeks.filter((entry) => entry.phase === 'taper').map((entry) => entry.weekNo),
    ).toEqual([10, 11, 12]);
    expect(taperViolations(plan)).toEqual([]);
  });
});

describe('boundaries — the long-run start expression and its max() floor', () => {
  it('starts at longestRecentRunKm + 1 (11 → 12 km in week 1)', () => {
    const { plan } = ownerGeneration({ profile: { ...OWNER_PROFILE, longestRecentRunKm: 11 } });
    expect(longRunOf(weekOf(plan, 1))?.plannedDistanceM).toBe(12_000);
    expect(longRunOf(weekOf(plan, 2))?.plannedDistanceM).toBe(13_000);
  });

  it('holds the floor of 10 km (longestRecentRunKm 2 → 10 km in week 1)', () => {
    const { plan } = ownerGeneration({ profile: { ...OWNER_PROFILE, longestRecentRunKm: 2 } });
    expect(longRunOf(weekOf(plan, 1))?.plannedDistanceM).toBe(10_000);
    expect(taperViolations(plan)).toEqual([]);
  });

  it('keeps the owner scenario at 13 km in week 1 (12 + 1)', () => {
    const { plan } = ownerGeneration();
    expect(longRunOf(weekOf(plan, 1))?.plannedDistanceM).toBe(13_000);
  });
});

describe('boundaries — the taper rotation and the retired pre-DR-60 shape', () => {
  it('the shipped template passes AC-F05-9 (the control is not vacuous)', () => {
    const { plan } = ownerGeneration();
    expect(taperViolations(plan)).toEqual([]);
    expect(
      plan.weeks
        .filter((entry) => entry.phase === 'taper')
        .map((entry) => longRunOf(entry)?.plannedDistanceM),
    ).toEqual([14_000, 10_000, 6_000]);
  });

  it('fails AC-F05-9 for a single bare-progress taper long run (30 km, pre-DR-60)', () => {
    const template = templateWithTaperLongs(['progress']);
    const { plan } = ownerGeneration({ template });

    const longKm = plan.weeks
      .filter((entry) => entry.phase === 'taper')
      .map((entry) => longRunOf(entry)?.plannedDistanceM);
    expect(longKm).toEqual([30_000, 30_000, 30_000]);

    const violations = taperViolations(plan).join('\n');
    expect(violations).not.toBe('');
    expect(violations).toMatch(/not below/);
    expect(violations).toMatch(/Sunday session is 30 km/);
  });

  it('fails AC-F05-9 for a reversed rotation (long runs growing into the race)', () => {
    const template = templateWithTaperLongs([...TAPER_LONG_TOKENS].reverse());
    const { plan } = ownerGeneration({ template });

    expect(
      plan.weeks
        .filter((entry) => entry.phase === 'taper')
        .map((entry) => longRunOf(entry)?.plannedDistanceM),
    ).toEqual([6_000, 10_000, 14_000]);
    expect(taperViolations(plan).join('\n')).toMatch(/is not below/);
  });

  it('fails AC-F05-9 when only two taper long sessions are declared', () => {
    const template = templateWithTaperLongs(['progress-16', 'progress-20']);
    const { plan } = ownerGeneration({ template });

    const violations = taperViolations(plan);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.join('\n')).toMatch(/is not below/);
  });

  it('the shipped JSON keeps the three reduction tokens the control replaces', () => {
    expect(
      templateJson()
        .sessions.filter((session) => session.phase === 'taper' && session.slot === 'long')
        .map((session) => session.segments[0]?.distanceKm),
    ).toEqual([...TAPER_LONG_TOKENS]);
    expect(jsonText().length).toBeGreaterThan(0);
    expect(templateWithTaperLongs([...TAPER_LONG_TOKENS]).sessions).toHaveLength(
      templateJson().sessions.length,
    );
  });
});
