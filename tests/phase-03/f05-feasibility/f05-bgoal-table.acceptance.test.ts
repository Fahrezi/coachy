/**
 * F05 QA acceptance — AC-F05-2 / §3.3b / Appendix C row 8 B-goal table.
 *
 * Composed from the measured VDOT (DR-38 item 1: `v0 = vdotFromResult(21097.5,
 * 8542)`, NOT the printed 29.72). Five rows at 0.10 … 0.30 VDOT/week over 30
 * weeks: the marathon column within ±1 s of the Appendix C row 8 values and
 * the VDOT column within ±0.05 of §3.3b; the §3.3b half / 10K / 5K columns
 * also within the Appendix's 1 s tolerance; every cell is a positive whole
 * integer with `marathon > half > tenK > fiveK`; `ratePerWeek` verbatim from
 * config; `vdotAfterWeeks = currentVdot + ratePerWeek * weeksAvailable`
 * unrounded; the table depends on the rate, not the goal.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const CURRENT_VDOT = vdotFromResult(21_097.5, 8542);
const WEEKS = 30;
const GOAL_DISTANCE_M = 42_195;
const GOAL_TIME_S = 14_400;

/** §3.3b table rows: [rate, vdotAfterWeeks, marathon, half, 10k, 5k]. */
const SECTION_3_3B_ROWS = [
  [0.1, 32.7, 16_223, 7886, 3559, 1712],
  [0.15, 34.2, 15_647, 7595, 3426, 1649],
  [0.2, 35.7, 15_113, 7325, 3304, 1591],
  [0.25, 37.2, 14_615, 7074, 3190, 1537],
  [0.3, 38.7, 14_149, 6840, 3085, 1486],
] as const;

const TABLE = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS).bGoalTable;

describe('AC-F05-2 — Appendix C row 8 marathon column (±1 s) and §3.3b VDOT column (±0.05)', () => {
  it('has exactly the five configured rates in ascending order, verbatim', () => {
    expect(TABLE).toHaveLength(5);
    expect(TABLE.map((row) => row.ratePerWeek)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    for (let index = 0; index < TABLE.length; index += 1) {
      expect(TABLE[index].ratePerWeek).toBe(FITNESS_CONFIG.bGoalRates[index]);
    }
  });

  it.each(SECTION_3_3B_ROWS)(
    'row rate %s: marathon %i s ±1 s, vdotAfterWeeks %s ±0.05',
    (rate, vdot, marathon) => {
      const row = TABLE.find((entry) => entry.ratePerWeek === rate);
      expect(row, `missing row for rate ${rate}`).toBeDefined();

      if (row === undefined) {
        return;
      }

      expect(Math.abs(row.marathonTime_s - marathon)).toBeLessThanOrEqual(1);
      expect(Math.abs(row.vdotAfterWeeks - vdot)).toBeLessThanOrEqual(0.05);
    },
  );

  it.each(SECTION_3_3B_ROWS)(
    'row rate %s: §3.3b half / 10K / 5K columns within ±1 s',
    (rate, _vdot, _marathon, half, tenK, fiveK) => {
      const row = TABLE.find((entry) => entry.ratePerWeek === rate);
      expect(row).toBeDefined();

      if (row === undefined) {
        return;
      }

      expect(Math.abs(row.halfTime_s - half)).toBeLessThanOrEqual(1);
      expect(Math.abs(row.tenKTime_s - tenK)).toBeLessThanOrEqual(1);
      expect(Math.abs(row.fiveKTime_s - fiveK)).toBeLessThanOrEqual(1);
    },
  );
});

describe('AC-F05-2 — row invariants: positive whole seconds, strictly ordered', () => {
  it('every time is a positive whole integer and marathon > half > tenK > fiveK', () => {
    for (const row of TABLE) {
      for (const key of ['fiveKTime_s', 'tenKTime_s', 'halfTime_s', 'marathonTime_s'] as const) {
        expect(Number.isInteger(row[key]), `${key} must be an integer`).toBe(true);
        expect(row[key], `${key} must be positive`).toBeGreaterThan(0);
      }

      expect(row.marathonTime_s).toBeGreaterThan(row.halfTime_s);
      expect(row.halfTime_s).toBeGreaterThan(row.tenKTime_s);
      expect(row.tenKTime_s).toBeGreaterThan(row.fiveKTime_s);
    }
  });
});

describe('AC-F05-2 / REQ-F05-4 — composition and goal independence', () => {
  it('vdotAfterWeeks is the unrounded currentVdot + ratePerWeek * weeksAvailable', () => {
    for (const row of TABLE) {
      expect(row.vdotAfterWeeks).toBeCloseTo(CURRENT_VDOT + row.ratePerWeek * WEEKS, 12);
    }
  });

  it('times are equivalentTime(vdotAfterWeeks, d) for the configured distances', () => {
    const [fiveK, tenK, half, marathon] = FITNESS_CONFIG.predictionDistancesM;

    for (const row of TABLE) {
      expect(row.fiveKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, fiveK));
      expect(row.tenKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, tenK));
      expect(row.halfTime_s).toBe(equivalentTime(row.vdotAfterWeeks, half));
      expect(row.marathonTime_s).toBe(equivalentTime(row.vdotAfterWeeks, marathon));
    }
  });

  it('the table is independent of the goal (two goals, one table)', () => {
    const ambitious = feasibility(CURRENT_VDOT, 42_195, 14_400, WEEKS);
    const unlikely = feasibility(CURRENT_VDOT, 5_000, 1_000, WEEKS);
    const easy = feasibility(CURRENT_VDOT, 10_000, 3_780, WEEKS);

    expect(unlikely.label).toBe('unlikely');
    expect(easy.label).toBe('realistic');
    expect(ambitious.bGoalTable).toEqual(TABLE);
    expect(unlikely.bGoalTable).toEqual(TABLE);
    expect(easy.bGoalTable).toEqual(TABLE);
  });

  it('a 12-week horizon keeps five ascending rows with a lower vdotAfterWeeks', () => {
    const twelveWeeks = feasibility(CURRENT_VDOT, 42_195, 14_400, 12).bGoalTable;

    expect(twelveWeeks).toHaveLength(5);
    expect(twelveWeeks.map((row) => row.ratePerWeek)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    for (let index = 0; index < twelveWeeks.length; index += 1) {
      expect(twelveWeeks[index].vdotAfterWeeks).toBeCloseTo(
        CURRENT_VDOT + twelveWeeks[index].ratePerWeek * 12,
        12,
      );
      expect(twelveWeeks[index].vdotAfterWeeks).toBeLessThan(TABLE[index].vdotAfterWeeks);
      // A lower VDOT gives a slower (larger) marathon time.
      expect(twelveWeeks[index].marathonTime_s).toBeGreaterThan(TABLE[index].marathonTime_s);
    }
  });
});
