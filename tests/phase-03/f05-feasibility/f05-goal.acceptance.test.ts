/**
 * F05 QA acceptance — AC-F05-1 owner acceptance and happy paths.
 *
 * Card: `docs/reports/phase-03/features/F05-feasibility.md`. Owner example
 * (Appendix A / Appendix C row 9): half marathon 2:22:22 → measured VDOT
 * (composed per DR-38 item 1), goal 42 195 m in 14 400 s, 30 weeks →
 * `label === 'ambitious'`, `goalVdot ≈ 37.90`, `neededGain ≈ 8.18`,
 * `neededRate ≈ 0.2727`, five B-goal rows at 0.10 … 0.30. Also a second,
 * easier goal (10K target) that lands in `realistic`, and the contracted
 * result/row key sets (no English text, numbers and one enum id only).
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const OWNER_HALF_DISTANCE_M = 21_097.5;
const OWNER_HALF_TIME_S = 8542;
const OWNER_GOAL_DISTANCE_M = 42_195;
const OWNER_GOAL_TIME_S = 14_400;
const OWNER_WEEKS = 30;

const ownerCurrentVdot = vdotFromResult(OWNER_HALF_DISTANCE_M, OWNER_HALF_TIME_S);

describe('AC-F05-1 — the owner scenario returns "ambitious"', () => {
  it('measures the Appendix C row 1 VDOT first (29.72 ± 0.05)', () => {
    expect(Math.abs(ownerCurrentVdot - 29.72)).toBeLessThanOrEqual(0.05);
  });

  it('classifies the owner goal as ambitious with the card numbers', () => {
    const result = feasibility(
      ownerCurrentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );

    expect(result.label).toBe('ambitious');
    expect(Math.abs(result.goalVdot - 37.9)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(result.neededGain - 8.18)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(result.neededRate - 0.2727)).toBeLessThanOrEqual(0.002);
    expect(result.bGoalTable).toHaveLength(5);
    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
  });

  it('composes goalVdot, neededGain and neededRate unrounded (REQ-F05-2)', () => {
    const result = feasibility(
      ownerCurrentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const goalVdot = vdotFromResult(OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S);

    expect(result.goalVdot).toBe(goalVdot);
    expect(result.neededGain).toBeCloseTo(goalVdot - ownerCurrentVdot, 12);
    expect(result.neededRate).toBeCloseTo((goalVdot - ownerCurrentVdot) / OWNER_WEEKS, 12);
  });

  it('returns exactly the five contracted result keys in order', () => {
    const result = feasibility(
      ownerCurrentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );

    expect(Object.keys(result)).toEqual([
      'goalVdot',
      'neededGain',
      'neededRate',
      'label',
      'bGoalTable',
    ]);
  });

  it('every B-goal row carries exactly the six contracted keys in order', () => {
    const result = feasibility(
      ownerCurrentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );

    for (const row of result.bGoalTable) {
      expect(Object.keys(row)).toEqual([
        'ratePerWeek',
        'vdotAfterWeeks',
        'fiveKTime_s',
        'tenKTime_s',
        'halfTime_s',
        'marathonTime_s',
      ]);
    }
  });
});

describe('AC-F05-1 — happy path: a second, easier goal lands in realistic', () => {
  it('10K in 63:00 over 12 weeks from the owner VDOT is realistic', () => {
    const result = feasibility(ownerCurrentVdot, 10_000, 3780, 12);

    expect(result.neededGain).toBeGreaterThan(0);
    expect(result.neededRate).toBeLessThanOrEqual(FITNESS_CONFIG.realisticMaxRate);
    expect(result.label).toBe('realistic');
    expect(result.bGoalTable).toHaveLength(5);
  });

  it('the B-goal table keys are the configured rates even for an easy goal', () => {
    const result = feasibility(ownerCurrentVdot, 10_000, 3780, 12);

    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([...FITNESS_CONFIG.bGoalRates]);
  });
});

describe('AC-F05-1 / REQ-F05-3 — output is numbers and one enum id only', () => {
  it('label is exactly one of the three ids', () => {
    const result = feasibility(ownerCurrentVdot, 10_000, 3780, 12);

    expect(['realistic', 'ambitious', 'unlikely']).toContain(result.label);
  });

  it('contains no string anywhere except the label id', () => {
    const result = feasibility(ownerCurrentVdot, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 30);

    const strings = [];
    const visit = (value, path) => {
      if (typeof value === 'string') {
        strings.push({ path, value });
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => visit(item, `${path}[${index}]`));
      } else if (value !== null && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value)) {
          visit(nested, path === '' ? key : `${path}.${key}`);
        }
      }
    };
    visit(result, '');

    expect(strings).toEqual([{ path: 'label', value: 'ambitious' }]);
  });
});

describe('AC-F05-1 — B-goal times are whole equivalent-time seconds', () => {
  it('matches equivalentTime(vdotAfterWeeks, d) for the four configured distances', () => {
    const result = feasibility(ownerCurrentVdot, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 30);
    const [fiveK, tenK, half, marathon] = FITNESS_CONFIG.predictionDistancesM;

    for (const row of result.bGoalTable) {
      expect(row.fiveKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, fiveK));
      expect(row.tenKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, tenK));
      expect(row.halfTime_s).toBe(equivalentTime(row.vdotAfterWeeks, half));
      expect(row.marathonTime_s).toBe(equivalentTime(row.vdotAfterWeeks, marathon));
    }
  });
});
