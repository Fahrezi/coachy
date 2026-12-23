/**
 * Phase 08 F01 — propose → validate → apply → undo pipeline acceptance
 * (REQ-F01-6..8, AC-F01-5..7; DR-97 items 5-6).
 *
 * Written from the feature card, never from the implementation. Every call
 * must be pure: inputs and contexts are byte-identical afterwards, same input
 * gives the same output, and an invalid draft fails closed with stable codes.
 */
import { describe, expect, it } from 'vitest';

import {
  AdjustmentValidationError,
  applyAdjustment,
  proposeAdjustment,
  undoAdjustment,
  validateAdjustment,
} from '../../../packages/coach-engine/src/index';
import {
  ALL_TYPE_DRAFTS,
  clone,
  draft,
  makeContext,
  makePlan,
  sid,
  snapshotJson,
} from './f01-fixtures';

describe('AC-F01-5 — proposeAdjustment normalizes and fails closed', () => {
  it('normalizes source to engine, returns the draft + ok validation and never mutates', () => {
    const input = { ...draft(), source: 'ai' } as unknown as ReturnType<typeof draft>;
    const context = makeContext();
    const inputBefore = snapshotJson(input);
    const contextBefore = snapshotJson(context);

    const result = proposeAdjustment(input, context);

    expect(result.validation).toEqual({ ok: true, violations: [] });
    expect(result.adjustment).toEqual(draft());
    expect(result.adjustment.source).toBe('engine');
    expect(snapshotJson(input)).toBe(inputBefore);
    expect(snapshotJson(context)).toBe(contextBefore);
  });

  it('rejects malformed drafts, bad params, oversized reason and missing ruleId without repair', () => {
    const context = makeContext();
    const contextBefore = snapshotJson(context);
    const manyKeys: Record<string, number> = {};
    for (let index = 0; index < 21; index += 1) {
      manyKeys[`key${index}`] = index;
    }

    const cases: Array<[unknown, string]> = [
      [{ ...draft(), ruleId: null }, 'missing_rule_id'],
      [{ ...draft(), ruleId: '' }, 'invalid_adjustment'],
      [{ ...draft(), extra: true }, 'invalid_adjustment'],
      [{ ...draft(), type: 'unknown_type' }, 'invalid_adjustment'],
      [{ ...draft(), params: { nested: { a: 1 } } }, 'invalid_params'],
      [{ ...draft(), params: { note: 'x'.repeat(201) } }, 'invalid_params'],
      [{ ...draft(), params: manyKeys }, 'invalid_params'],
      [{ ...draft(), reason: 'r'.repeat(401) }, 'invalid_reason'],
      [null, 'invalid_adjustment'],
      ['draft', 'invalid_adjustment'],
      [42, 'invalid_adjustment'],
      [[], 'invalid_adjustment'],
      [{ params: {} }, 'invalid_adjustment'],
    ];

    for (const [input, code] of cases) {
      const result = proposeAdjustment(input, context);
      expect(result.validation.ok, String(code)).toBe(false);
      expect(result.validation.violations.length).toBeGreaterThan(0);
      expect(result.validation.violations.map((item) => item.code)).toContain(code);
    }

    const oversized = proposeAdjustment({ ...draft(), reason: 'r'.repeat(401) }, context);
    expect(oversized.adjustment.reason).toHaveLength(401);
    expect(snapshotJson(context)).toBe(contextBefore);
  });

  it('strips control characters from a bounded plain-text reason', () => {
    const result = proposeAdjustment(
      { ...draft(), reason: 'plain\u0000 <b>text</b>\nline' },
      makeContext(),
    );
    expect(result.validation.ok).toBe(true);
    expect(result.adjustment.reason).toBe('plain <b>text</b>\nline');
  });
});

describe('AC-F01-6 — validateAdjustment is deterministic and non-mutating', () => {
  it('accepts a compliant draft and returns identical results on repeated calls', () => {
    const context = makeContext();
    const adjustment = draft();
    const adjustmentBefore = snapshotJson(adjustment);
    const contextBefore = snapshotJson(context);

    const first = validateAdjustment(adjustment, context);
    const second = validateAdjustment(adjustment, context);

    expect(first).toEqual({ ok: true, violations: [] });
    expect(second).toEqual(first);
    expect(snapshotJson(adjustment)).toBe(adjustmentBefore);
    expect(snapshotJson(context)).toBe(contextBefore);
  });

  it('returns a stable violation code for an unknown adjustment type', () => {
    const context = makeContext();
    const invalid = { ...draft(), type: 'unknown_type' } as unknown as ReturnType<typeof draft>;
    const first = validateAdjustment(invalid, context);
    const second = validateAdjustment(invalid, context);
    expect(first.ok).toBe(false);
    expect(first.violations.map((item) => item.code)).toContain('invalid_adjustment');
    expect(second).toEqual(first);
  });
});

describe('AC-F01-7 / AC-F01-8 — applyAdjustment and undoAdjustment across all 12 types', () => {
  it('applies all 12 types with an untouched input plan, stable version and deep-equal undo', () => {
    const context = makeContext();
    const plan = makePlan();
    const planBefore = snapshotJson(plan);

    expect(ALL_TYPE_DRAFTS).toHaveLength(12);
    expect(new Set(ALL_TYPE_DRAFTS.map((entry) => entry.type)).size).toBe(12);

    for (const entry of ALL_TYPE_DRAFTS) {
      const applied = applyAdjustment(plan, entry.draft, context);

      expect(applied.adjustment.type, entry.type).toBe(entry.type);
      expect(applied.previous, entry.type).toEqual(plan);
      expect(applied.plan, entry.type).not.toBe(plan);
      expect(applied.plan.id, entry.type).toBe(plan.id);
      expect(applied.plan.version, entry.type).toBe(plan.version);
      expect(applied.plan.updatedAt, entry.type).toBe(plan.updatedAt);
      expect(snapshotJson(plan), entry.type).toBe(planBefore);

      const undone = undoAdjustment(applied);
      expect(undone, entry.type).toEqual(plan);
      expect(undone, entry.type).not.toBe(applied.previous);
      expect(snapshotJson(plan), entry.type).toBe(planBefore);
    }
  });

  it('throws AdjustmentValidationError (name + violations) and never mutates the plan', () => {
    const context = makeContext();
    const plan = makePlan();
    const planBefore = snapshotJson(plan);
    const invalid = draft({
      type: 'add_rest_day',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(0),
    });

    let caught: unknown;
    try {
      applyAdjustment(plan, invalid, context);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AdjustmentValidationError);
    const failure = caught as AdjustmentValidationError;
    expect(failure.name).toBe('AdjustmentValidationError');
    expect(failure.message).toContain('past_session');
    expect(failure.violations.map((item) => item.code)).toContain('past_session');
    expect(snapshotJson(plan)).toBe(planBefore);

    const structural = {
      ...draft(),
      type: 'unknown_type',
    } as unknown as ReturnType<typeof draft>;
    expect(() => applyAdjustment(plan, structural, context)).toThrowError(
      AdjustmentValidationError,
    );
    expect(snapshotJson(plan)).toBe(planBefore);
  });

  it('leaves past sessions byte-identical, recomputes the affected week and diffs it', () => {
    const context = makeContext();
    const plan = makePlan();
    const pastBefore = clone(plan.weeks[0].sessions[0]);
    const strengthBefore = clone(plan.weeks[0].sessions[3]);

    const applied = applyAdjustment(
      plan,
      draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 1 }),
      context,
    );

    expect(applied.plan.weeks[0].sessions[0]).toEqual(pastBefore);
    expect(applied.plan.weeks[0].sessions[3]).toEqual(strengthBefore);
    expect(applied.plan.weeks[0].sessions[1].plannedDistanceM).toBe(6300);
    expect(applied.plan.weeks[0].sessions[2].plannedDistanceM).toBe(9000);
    expect(applied.plan.weeks[0].plannedKm).toBe(18.3);
    expect(applied.diff.weeks).toContainEqual({
      weekNo: 1,
      beforePlannedKm: 20,
      afterPlannedKm: 18.3,
    });
    expect(
      applied.diff.sessions.some((entry) => entry.sessionId === plan.weeks[0].sessions[0].id),
    ).toBe(false);
  });

  it('produces a deterministic, field-ordered diff for a swapped quality session', () => {
    const context = makeContext();
    const adjustment = draft({
      type: 'swap_quality_for_easy',
      params: {},
      targetWeekNo: 1,
      targetSessionId: sid(1),
    });

    const first = applyAdjustment(makePlan(), adjustment, context);
    const second = applyAdjustment(makePlan(), adjustment, context);

    expect(first.diff).toEqual(second.diff);
    expect(first.plan).toEqual(second.plan);
    expect(first.diff.weeks).toEqual([]);
    expect(first.diff.sessions).toEqual([
      { weekNo: 1, sessionId: sid(1), field: 'kind', before: 'quality', after: 'easy' },
      {
        weekNo: 1,
        sessionId: sid(1),
        field: 'targets',
        before: [{ label: 'threshold', paceSecPerKm: 260 }],
        after: [{ label: 'easy', paceSecPerKm: 380 }],
      },
    ]);
  });

  it('undoAdjustment returns a detached plan and never mutates the applied result', () => {
    const context = makeContext();
    const applied = applyAdjustment(
      makePlan(),
      draft({ type: 'reduce_volume', params: { pct: 10 }, targetWeekNo: 2 }),
      context,
    );
    const appliedBefore = snapshotJson(applied);

    const first = undoAdjustment(applied);
    const second = undoAdjustment(applied);
    expect(first).toEqual(applied.previous);
    expect(second).toEqual(first);
    expect(first).not.toBe(applied.previous);
    expect(snapshotJson(applied)).toBe(appliedBefore);

    first.weeks[0].sessions[0].plannedDistanceM = 1;
    expect(applied.previous.weeks[0].sessions[0].plannedDistanceM).toBe(3000);
    expect(snapshotJson(applied)).toBe(appliedBefore);
  });
});
