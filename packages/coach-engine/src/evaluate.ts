/**
 * `evaluate` — the pure rule-engine entry point (Phase 08 F04; DR-95, DR-97).
 *
 * It validates the injected context fail-closed, then runs every rule in `RULES` order with the
 * same context and `newActivity`. Output is deterministically ordered by rule id order and, inside
 * one rule, by the stable advice key `date, plannedSessionId, activityId, message` (drafts keep
 * their rule-local deterministic order). Inputs are never mutated; rule drafts are returned
 * unchanged and guardrail validation stays the caller's `validateAdjustment` step.
 *
 * Pure: no clock read, no randomness, no I/O, no host timezone.
 */
import type { Activity } from '@coach/shared';

import { RULES } from './rules/registry';
import { compareStrings, parseNow } from './rules/rule-helpers';
import type { AdjustmentDraft, EngineAdvice, EvaluateContext } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeValue(value: unknown): string {
  if (typeof value === 'string') {
    return JSON.stringify(value.length > 120 ? `${value.slice(0, 120)}...` : value);
  }
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null ||
    value === undefined
  ) {
    return String(value);
  }
  if (Array.isArray(value)) {
    return 'an array';
  }
  return 'an object';
}

function requireRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new RangeError(`Expected ${path} to be an object, received ${describeValue(value)}`);
  }
  return value;
}

function requireArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new RangeError(`Expected ${path} to be an array, received ${describeValue(value)}`);
  }
  return value;
}

function requireRecordArray(value: unknown, path: string): void {
  const items = requireArray(value, path);
  for (let index = 0; index < items.length; index += 1) {
    requireRecord(items[index], `${path}[${index}]`);
  }
}

/**
 * Fail-closed context validation: `now` must be a valid ISO-8601 instant with a designator, and
 * every required context field must have its contracted shape. Every failure is a `RangeError`
 * naming the argument/value, so malformed input never yields partial advice.
 */
function validateContext(context: EvaluateContext): void {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    throw new RangeError(
      `Expected context to be an EvaluateContext object, received ${describeValue(raw)}`,
    );
  }

  parseNow(context);

  requireRecord(raw['profile'], 'context.profile');
  requireRecord(raw['goal'], 'context.goal');
  const fitness = requireRecord(raw['fitness'], 'context.fitness');
  requireRecord(fitness['baseline'], 'context.fitness.baseline');
  requireRecord(fitness['paces'], 'context.fitness.paces');

  const plan = requireRecord(raw['plan'], 'context.plan');
  const weeks = requireArray(plan['weeks'], 'context.plan.weeks');
  for (let weekIndex = 0; weekIndex < weeks.length; weekIndex += 1) {
    const week = requireRecord(weeks[weekIndex], `context.plan.weeks[${weekIndex}]`);
    const sessions = requireArray(week['sessions'], `context.plan.weeks[${weekIndex}].sessions`);
    for (let sessionIndex = 0; sessionIndex < sessions.length; sessionIndex += 1) {
      requireRecord(
        sessions[sessionIndex],
        `context.plan.weeks[${weekIndex}].sessions[${sessionIndex}]`,
      );
    }
  }

  requireRecordArray(raw['activities'], 'context.activities');
  const strength = requireRecord(raw['strength'], 'context.strength');
  requireRecordArray(strength['sessions'], 'context.strength.sessions');
  requireRecordArray(strength['reviews'], 'context.strength.reviews');
  requireRecordArray(strength['followUps'], 'context.strength.followUps');
  requireRecordArray(raw['runReviews'], 'context.runReviews');
  if (raw['recentAdvice'] !== undefined) {
    requireRecordArray(raw['recentAdvice'], 'context.recentAdvice');
  }
}

function compareAdvice(left: EngineAdvice, right: EngineAdvice): number {
  return (
    compareStrings(left.date, right.date) ||
    compareStrings(left.plannedSessionId ?? '', right.plannedSessionId ?? '') ||
    compareStrings(left.activityId ?? '', right.activityId ?? '') ||
    compareStrings(left.message, right.message)
  );
}

function compareDraft(left: AdjustmentDraft, right: AdjustmentDraft): number {
  return (
    compareStrings(left.type, right.type) ||
    (left.targetWeekNo ?? 0) - (right.targetWeekNo ?? 0) ||
    compareStrings(left.targetSessionId ?? '', right.targetSessionId ?? '') ||
    compareStrings(left.reason, right.reason)
  );
}

/**
 * Run all 22 rules in registry order over the same context. Returns exactly `{ advice,
 * adjustments }`; rule drafts are passed through unchanged (validation is `validateAdjustment`).
 */
export function evaluate(
  newActivity: Activity | null,
  context: EvaluateContext,
): { advice: EngineAdvice[]; adjustments: AdjustmentDraft[] } {
  validateContext(context);
  if (newActivity !== null) {
    requireRecord(newActivity, 'newActivity');
  }

  const advice: EngineAdvice[] = [];
  const adjustments: AdjustmentDraft[] = [];

  for (const rule of RULES) {
    const result = rule.evaluate(context, newActivity);
    advice.push(...[...result.advice].sort(compareAdvice));
    adjustments.push(...[...result.adjustments].sort(compareDraft));
  }

  return { advice, adjustments };
}
