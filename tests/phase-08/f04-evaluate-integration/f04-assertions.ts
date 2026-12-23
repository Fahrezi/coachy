/**
 * Phase 08 F04 — shared Vitest contract assertions for `evaluate` output
 * (REQ-F04-2, REQ-F04-5; AC-F04-2; DR-97 §3).
 *
 * Every advice line and adjustment draft is checked against the same plain-text,
 * bounded, engine-sourced shape the F02/F03 rule suites use, plus the exact
 * `{ advice, adjustments }` result shape and the 22-rule/12-type enumerations.
 */
import { expect } from 'vitest';

import type {
  AdjustmentDraft,
  EngineAdvice,
  ReadinessResult,
} from '../../../packages/coach-engine/src/index';
import { ADJUSTMENT_TYPES } from './f04-fixtures';

export const RULE_IDS = [
  'R01',
  'R02',
  'R03',
  'R04',
  'R05',
  'R06',
  'R07',
  'R08',
  'R09',
  'R10',
  'R11',
  'R12',
  'R13',
  'R14',
  'R15',
  'R16',
  'R17',
  'R18',
  'R19',
  'R20',
  'R21',
  'R22',
] as const;

const SEVERITIES: readonly string[] = ['info', 'warn', 'alert'];
const READINESS_STATUSES: readonly string[] = ['green', 'amber', 'red'];
const ADVICE_KEYS = [
  'activityId',
  'date',
  'message',
  'plannedSessionId',
  'ruleId',
  'severity',
  'why',
];
const DRAFT_KEYS = [
  'params',
  'reason',
  'ruleId',
  'source',
  'targetSessionId',
  'targetWeekNo',
  'type',
];
const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT = 400;

function expectPlainText(value: unknown, label: string): void {
  expect(typeof value, `${label} type`).toBe('string');
  const text = value as string;
  expect(text.trim().length, `${label} non-empty`).toBeGreaterThan(0);
  expect(text.length, `${label} bounded`).toBeLessThanOrEqual(MAX_TEXT);
  expect(text, `${label} plain text`).not.toMatch(HTML_TAG);
}

export function expectEvaluateResultShape(result: {
  advice: EngineAdvice[];
  adjustments: AdjustmentDraft[];
}): void {
  expect(Object.keys(result).sort(), 'evaluate result keys').toEqual(['adjustments', 'advice']);
  expect(Array.isArray(result.advice), 'advice array').toBe(true);
  expect(Array.isArray(result.adjustments), 'adjustments array').toBe(true);
}

export function expectAdviceShape(advice: EngineAdvice): void {
  expect(Object.keys(advice).sort(), 'advice keys').toEqual(ADVICE_KEYS);
  expect(RULE_IDS, 'advice ruleId').toContain(advice.ruleId);
  expect(SEVERITIES, 'advice severity').toContain(advice.severity);
  expectPlainText(advice.message, 'advice message');
  expectPlainText(advice.why, 'advice why');
  expect(advice.date, 'advice date').toMatch(LOCAL_DATE);
  expect(
    advice.plannedSessionId === null || typeof advice.plannedSessionId === 'string',
    'advice plannedSessionId',
  ).toBe(true);
  expect(
    advice.activityId === null || typeof advice.activityId === 'string',
    'advice activityId',
  ).toBe(true);
}

export function expectDraftShape(draft: AdjustmentDraft): void {
  expect(Object.keys(draft).sort(), 'draft keys').toEqual(DRAFT_KEYS);
  expect(ADJUSTMENT_TYPES, 'draft type').toContain(draft.type);
  expect(draft.source, 'draft source').toBe('engine');
  expect(RULE_IDS, 'draft ruleId').toContain(draft.ruleId);
  expectPlainText(draft.reason, 'draft reason');
  expect(typeof draft.params, 'draft params object').toBe('object');
  expect(draft.params === null, 'draft params not null').toBe(false);
  for (const [key, value] of Object.entries(draft.params)) {
    const flat = value === null || ['string', 'number', 'boolean'].includes(typeof value);
    expect(flat, `draft param ${key} is flat`).toBe(true);
  }
  expect(
    draft.targetWeekNo === null ||
      (Number.isInteger(draft.targetWeekNo) && draft.targetWeekNo >= 1),
    'draft targetWeekNo',
  ).toBe(true);
  expect(
    draft.targetSessionId === null || typeof draft.targetSessionId === 'string',
    'draft targetSessionId',
  ).toBe(true);
}

export function expectReadinessShape(result: ReadinessResult): void {
  expect(Object.keys(result).sort(), 'readiness keys').toEqual(['reasons', 'status']);
  expect(READINESS_STATUSES, 'readiness status').toContain(result.status);
  expect(Array.isArray(result.reasons), 'readiness reasons array').toBe(true);
  for (const reason of result.reasons) {
    expect(Object.keys(reason).sort(), 'readiness reason keys').toEqual(['code', 'message']);
    expectPlainText(reason.code, 'readiness reason code');
    expectPlainText(reason.message, 'readiness reason message');
  }
}
