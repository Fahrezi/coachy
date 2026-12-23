/**
 * Phase 08 F01 — determinism, purity and calendar-date contract
 * (REQ-F01-2, REQ-F01-7, REQ-F01-10, AC-F01-9; DR-97 item 2).
 *
 * Dates are validated component-by-component, invalid `now` / plan dates
 * throw `RangeError` naming the argument and value, and an instant's written
 * calendar date is the local date (never a host timezone conversion).
 */
import { describe, expect, it } from 'vitest';

import {
  applyAdjustment,
  proposeAdjustment,
  validateAdjustment,
} from '../../../packages/coach-engine/src/index';
import { ALL_TYPE_DRAFTS, draft, makeContext, makePlan, sid, snapshotJson } from './f01-fixtures';

function messageOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error, 'expected a RangeError').toBeInstanceOf(RangeError);
    return error instanceof Error ? error.message : '';
  }
  throw new Error('expected the call to throw RangeError');
}

describe('REQ-F01-10 — invalid dates fail closed with RangeError naming argument and value', () => {
  it('rejects every invalid now value with RangeError naming now and its value', () => {
    for (const now of [
      '2026-02-30T08:00:00.000Z',
      '2026-12-07T25:00:00.000Z',
      '2026-12-07T08:60:00.000Z',
      '2026-12-07T08:00:00',
      'not-an-instant',
      '',
    ]) {
      const message = messageOf(() => validateAdjustment(draft(), makeContext({ now })));
      expect(message, now).toContain('now');
      if (now.length > 0) {
        expect(message, now).toContain(now);
      }
      expect(() => proposeAdjustment(draft(), makeContext({ now }))).toThrowError(RangeError);
      expect(() => applyAdjustment(makePlan(), draft(), makeContext({ now }))).toThrowError(
        RangeError,
      );
    }
  });

  it('names an invalid plan week start, session date and goal race date', () => {
    const badWeek = makePlan();
    badWeek.weeks[0].startDate = '2026-02-30';
    const weekMessage = messageOf(() =>
      validateAdjustment(draft(), makeContext({ plan: badWeek })),
    );
    expect(weekMessage).toContain('context.plan.weeks[0].startDate');
    expect(weekMessage).toContain('2026-02-30');

    const badSession = makePlan();
    badSession.weeks[0].sessions[0].date = '2026-13-01';
    const sessionMessage = messageOf(() =>
      validateAdjustment(draft(), makeContext({ plan: badSession })),
    );
    expect(sessionMessage).toContain('context.plan.weeks[0].sessions[0].date');
    expect(sessionMessage).toContain('2026-13-01');

    const message = messageOf(() =>
      validateAdjustment(
        draft(),
        makeContext({ goal: { ...makeContext().goal, raceDate: '2027-02-30' } }),
      ),
    );
    expect(message).toContain('context.goal.raceDate');
    expect(message).toContain('2027-02-30');
  });
});

describe('REQ-F01-10 — the written calendar date is the local date (no host TZ)', () => {
  it('treats 2026-12-07T23:00:00-05:00 as local 2026-12-07, not UTC 2026-12-08', () => {
    const context = makeContext({ now: '2026-12-07T23:00:00.000-05:00' });
    const applied = applyAdjustment(
      makePlan(),
      draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 1 }),
      context,
    );
    expect(applied.plan.weeks[0].sessions[0].plannedDistanceM).toBe(3000);
    expect(applied.plan.weeks[0].sessions[1].plannedDistanceM).toBe(6300);
  });

  it('treats 2026-12-08T01:00:00+05:00 as local 2026-12-08, so 12-08 is already past', () => {
    const result = validateAdjustment(
      draft({ type: 'add_rest_day', params: {}, targetWeekNo: 1, targetSessionId: sid(1) }),
      makeContext({ now: '2026-12-08T01:00:00.000+05:00' }),
    );
    expect(result.ok).toBe(false);
    expect(result.violations.map((item) => item.code)).toContain('past_session');
  });
});

describe('determinism — same input gives the same output and never mutates', () => {
  it('returns deep-equal plans, diffs and validation results across repeated calls', () => {
    for (const entry of ALL_TYPE_DRAFTS) {
      const context = makeContext();
      const plan = makePlan();
      const contextBefore = snapshotJson(context);
      const planBefore = snapshotJson(plan);

      const first = applyAdjustment(plan, entry.draft, context);
      const second = applyAdjustment(plan, entry.draft, context);

      expect(first.plan, entry.type).toEqual(second.plan);
      expect(first.diff, entry.type).toEqual(second.diff);
      expect(first.adjustment, entry.type).toEqual(second.adjustment);
      expect(first.previous, entry.type).toEqual(second.previous);
      expect(validateAdjustment(entry.draft, context), entry.type).toEqual({
        ok: true,
        violations: [],
      });
      expect(proposeAdjustment(entry.draft, context).validation, entry.type).toEqual({
        ok: true,
        violations: [],
      });
      expect(snapshotJson(context), entry.type).toBe(contextBefore);
      expect(snapshotJson(plan), entry.type).toBe(planBefore);
    }
  });
});
