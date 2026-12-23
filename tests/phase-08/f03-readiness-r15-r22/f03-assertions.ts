/**
 * Phase 08 F03 — shared acceptance assertions for readiness §6.1 and R15–R22
 * (REQ-F03-1, REQ-F03-10, REQ-F03-12; AC-F03-1, AC-F03-2, AC-F03-8).
 *
 * Every rule result is checked against the same contract as F02: exactly
 * `{ advice, adjustments }`, advice `ruleId` = the rule's `id`, severity in `info | warn |
 * alert`, bounded plain text (≤ 400 chars, no HTML), a non-empty `why`, and drafts that are
 * `source: 'engine'` with their `ruleId` and flat params. Strength draft params are read
 * through the aliases the F01 validator accepts (`weightKg`/`newWeightKg`/…,
 * `sets`/`setCount`/…, `exerciseId`/`exercise_id`) so the assertion pins the meaning
 * (increment, set count, exercise) without pinning one spelling.
 */
import type { AdjustmentType } from '@coach/shared';
import { expect } from 'vitest';

import type {
  AdjustmentDraft,
  EngineAdvice,
  ReadinessResult,
  Rule,
  RuleResult,
  RuleSeverity,
} from '../../../packages/coach-engine/src/index';

const SEVERITIES: readonly string[] = ['info', 'warn', 'alert'];
const READINESS_STATUSES: readonly string[] = ['green', 'amber', 'red'];

const ADJUSTMENT_TYPES: readonly string[] = [
  'repeat_week',
  'adjust_pace',
  'swap_days',
  'reduce_volume',
  'swap_quality_for_easy',
  'add_rest_day',
  'extend_recovery',
  'strength_increase_weight',
  'strength_add_set',
  'strength_hold',
  'strength_reduce',
  'strength_move_earlier',
];

const ADVICE_KEYS = [
  'activityId',
  'date',
  'message',
  'plannedSessionId',
  'ruleId',
  'severity',
  'why',
];

const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT = 400;

/* ---------------------------------------------------------------------------------------------
 * Readiness (§6.1)
 * ------------------------------------------------------------------------------------------- */

/** The readiness result is exactly `{ status, reasons }` with well-formed plain reasons. */
export function expectReadinessShape(result: ReadinessResult): void {
  expect(Object.keys(result).sort(), 'readiness result keys').toEqual(['reasons', 'status']);
  expect(READINESS_STATUSES, 'readiness status').toContain(result.status);
  expect(Array.isArray(result.reasons), 'readiness reasons is an array').toBe(true);

  for (const reason of result.reasons) {
    expect(Object.keys(reason).sort(), 'readiness reason keys').toEqual(['code', 'message']);
    expect(typeof reason.code, 'readiness reason code type').toBe('string');
    expect(reason.code.trim().length, 'readiness reason code non-empty').toBeGreaterThan(0);
    expect(typeof reason.message, 'readiness reason message type').toBe('string');
    expect(reason.message.trim().length, 'readiness reason message non-empty').toBeGreaterThan(0);
    expect(reason.message.length, 'readiness reason message bounded').toBeLessThanOrEqual(MAX_TEXT);
    expect(reason.message, 'readiness reason message plain text').not.toMatch(HTML_TAG);
  }
}

/* ---------------------------------------------------------------------------------------------
 * Rule contract (R15–R22)
 * ------------------------------------------------------------------------------------------- */

/** The result is exactly `{ advice: [], adjustments: [] }` — no extra keys. */
export function expectRuleResultShape(rule: Rule, result: RuleResult): void {
  expect(Object.keys(result).sort(), `${rule.id} result keys`).toEqual(['adjustments', 'advice']);
  expect(Array.isArray(result.advice), `${rule.id} advice is an array`).toBe(true);
  expect(Array.isArray(result.adjustments), `${rule.id} adjustments is an array`).toBe(true);
}

/** One advice line carries every contracted field and bounded plain text. */
export function expectAdviceShape(rule: Rule, advice: EngineAdvice): void {
  expect(Object.keys(advice).sort(), `${rule.id} advice keys`).toEqual(ADVICE_KEYS);
  expect(advice.ruleId, `${rule.id} advice ruleId`).toBe(rule.id);
  expect(SEVERITIES, `${rule.id} severity`).toContain(advice.severity);
  expect(typeof advice.message).toBe('string');
  expect(advice.message.trim().length, `${rule.id} message non-empty`).toBeGreaterThan(0);
  expect(advice.message.length, `${rule.id} message bounded`).toBeLessThanOrEqual(MAX_TEXT);
  expect(advice.message, `${rule.id} message plain text`).not.toMatch(HTML_TAG);
  expect(typeof advice.why).toBe('string');
  expect(advice.why.trim().length, `${rule.id} advice why non-empty`).toBeGreaterThan(0);
  expect(advice.why.length, `${rule.id} advice why bounded`).toBeLessThanOrEqual(MAX_TEXT);
  expect(advice.why, `${rule.id} why plain text`).not.toMatch(HTML_TAG);
  expect(advice.date, `${rule.id} advice date`).toMatch(LOCAL_DATE);
  expect(
    advice.plannedSessionId === null || typeof advice.plannedSessionId === 'string',
    `${rule.id} plannedSessionId`,
  ).toBe(true);
  expect(
    advice.activityId === null || typeof advice.activityId === 'string',
    `${rule.id} activityId`,
  ).toBe(true);
}

/** One draft is a plain, engine-sourced, rule-linked adjustment with flat params. */
export function expectDraftShape(rule: Rule, draft: AdjustmentDraft): void {
  expect(ADJUSTMENT_TYPES, `${rule.id} draft type`).toContain(draft.type);
  expect(draft.source, `${rule.id} draft source`).toBe('engine');
  expect(draft.ruleId, `${rule.id} draft ruleId`).toBe(rule.id);
  expect(typeof draft.reason).toBe('string');
  expect(draft.reason.trim().length, `${rule.id} draft reason non-empty`).toBeGreaterThan(0);
  expect(draft.reason.length, `${rule.id} draft reason bounded`).toBeLessThanOrEqual(MAX_TEXT);
  expect(draft.reason, `${rule.id} draft reason plain text`).not.toMatch(HTML_TAG);
  expect(typeof draft.params, `${rule.id} draft params`).toBe('object');
  expect(draft.params === null, `${rule.id} draft params not null`).toBe(false);
  for (const [key, value] of Object.entries(draft.params)) {
    const flat = value === null || ['string', 'number', 'boolean'].includes(typeof value);
    expect(flat, `${rule.id} param ${key} is flat`).toBe(true);
  }
  expect(
    draft.targetWeekNo === null || Number.isInteger(draft.targetWeekNo),
    `${rule.id} targetWeekNo`,
  ).toBe(true);
  expect(
    draft.targetSessionId === null || typeof draft.targetSessionId === 'string',
    `${rule.id} targetSessionId`,
  ).toBe(true);
}

export interface AdviceExpectation {
  /** At least one advice line carries one of these severities. */
  readonly severity?: RuleSeverity | RuleSeverity[];
  /** Minimum number of advice lines (default 1). */
  readonly minCount?: number;
}

/**
 * Assert the rule triggered: at least `minCount` well-formed advice lines, the expected
 * severity present, and every draft well-formed. Returns the advice lines.
 */
export function assertAdvice(
  rule: Rule,
  result: RuleResult,
  expectation: AdviceExpectation = {},
): EngineAdvice[] {
  expectRuleResultShape(rule, result);
  for (const advice of result.advice) {
    expectAdviceShape(rule, advice);
  }
  for (const draft of result.adjustments) {
    expectDraftShape(rule, draft);
  }

  const minCount = expectation.minCount ?? 1;
  expect(result.advice.length, `${rule.id} advice count`).toBeGreaterThanOrEqual(minCount);

  if (expectation.severity !== undefined) {
    const allowed: readonly RuleSeverity[] = Array.isArray(expectation.severity)
      ? expectation.severity
      : [expectation.severity];
    const matched = result.advice.some((advice) => allowed.includes(advice.severity));
    expect(matched, `${rule.id} severity in ${allowed.join('/')}`).toBe(true);
  }

  return result.advice;
}

/** Assert the result, every advice line and every draft match the rule contract. */
export function expectWellFormed(rule: Rule, result: RuleResult): void {
  expectRuleResultShape(rule, result);
  for (const advice of result.advice) {
    expectAdviceShape(rule, advice);
  }
  for (const draft of result.adjustments) {
    expectDraftShape(rule, draft);
  }
}

/** Assert the rule stayed silent: no advice and no draft. */
export function assertSilent(rule: Rule, result: RuleResult): void {
  expectRuleResultShape(rule, result);
  expect(
    result.advice.map((advice) => advice.message),
    `${rule.id} advice should be empty`,
  ).toEqual([]);
  expect(
    result.adjustments.map((draft) => draft.type),
    `${rule.id} adjustments should be empty`,
  ).toEqual([]);
}

/** Find the single draft of a type, failing loudly when the rule emitted none. */
export function draftOfType(result: RuleResult, type: AdjustmentType): AdjustmentDraft {
  const found = result.adjustments.find((draft) => draft.type === type);
  expect(found, `expected a ${type} draft`).toBeDefined();
  return found as AdjustmentDraft;
}

/** Assert the result validates and carries no increase proposal (no weight / set raise). */
export function expectNoIncrease(rule: Rule, result: RuleResult): void {
  expectRuleResultShape(rule, result);
  for (const advice of result.advice) {
    expectAdviceShape(rule, advice);
  }
  for (const draft of result.adjustments) {
    expectDraftShape(rule, draft);
  }
  const increases = result.adjustments.filter(
    (draft) => draft.type === 'strength_increase_weight' || draft.type === 'strength_add_set',
  );
  expect(
    increases.map((draft) => draft.type),
    `${rule.id} must not propose a strength increase`,
  ).toEqual([]);
}

/** Assert the result validates and carries none of the named draft types. */
export function expectNoDraftsOfType(
  rule: Rule,
  result: RuleResult,
  types: readonly AdjustmentType[],
): void {
  expectRuleResultShape(rule, result);
  for (const advice of result.advice) {
    expectAdviceShape(rule, advice);
  }
  for (const draft of result.adjustments) {
    expectDraftShape(rule, draft);
  }
  const matched = result.adjustments.filter((draft) => types.includes(draft.type));
  expect(
    matched.map((draft) => draft.type),
    `${rule.id} must not emit ${types.join('/')}`,
  ).toEqual([]);
}

/* ---------------------------------------------------------------------------------------------
 * Strength draft parameters (F01 validator aliases)
 * ------------------------------------------------------------------------------------------- */

/** The first finite number found under any of `keys`. */
export function numericParam(
  params: Record<string, string | number | boolean | null>,
  keys: readonly string[],
): number | null {
  for (const key of keys) {
    const value = params[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return null;
}

/** The exercise id carried by a strength draft (`exerciseId` / `exercise_id`). */
export function exerciseIdOf(draft: AdjustmentDraft): string | null {
  const value = draft.params['exerciseId'] ?? draft.params['exercise_id'];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export interface WeightOutcome {
  /** The prescribed target weight, if the draft names one. */
  readonly target: number | null;
  /** The weight the prescription starts from, if the draft names one. */
  readonly current: number | null;
  /** The prescribed increase, if the draft names one. */
  readonly delta: number | null;
}

/** Read a strength draft's weight prescription through the F01 parameter aliases. */
export function weightOutcome(draft: AdjustmentDraft): WeightOutcome {
  return {
    target: numericParam(draft.params, ['weightKg', 'newWeightKg', 'targetWeightKg', 'newWeight']),
    current: numericParam(draft.params, [
      'currentWeightKg',
      'fromWeightKg',
      'previousWeightKg',
      'oldWeightKg',
    ]),
    delta: numericParam(draft.params, ['increaseKg', 'deltaKg', 'addKg']),
  };
}

/**
 * The weight increase a `strength_increase_weight` draft implies, in kilograms: the explicit
 * `increaseKg` alias when present, else target minus current, else target minus the last
 * logged weight (`baseWeight`). Returns `null` when the draft names no usable weight.
 */
export function impliedWeightIncrease(draft: AdjustmentDraft, baseWeight: number): number | null {
  const { target, current, delta } = weightOutcome(draft);
  if (delta !== null) {
    return delta;
  }
  if (target !== null && current !== null) {
    return target - current;
  }
  if (target !== null) {
    return target - baseWeight;
  }
  return null;
}

export interface SetsOutcome {
  /** The prescribed new set count, if named. */
  readonly sets: number | null;
  /** The prescribed number of added sets, if named. */
  readonly addSets: number | null;
  /** The set count the prescription starts from, if named. */
  readonly currentSets: number | null;
}

/** Read a strength draft's set prescription through the F01 parameter aliases. */
export function setsOutcome(draft: AdjustmentDraft): SetsOutcome {
  return {
    sets: numericParam(draft.params, ['sets', 'newSets', 'setCount', 'targetSets']),
    addSets: numericParam(draft.params, ['addSets', 'extraSets']),
    currentSets: numericParam(draft.params, ['currentSets', 'fromSets']),
  };
}
