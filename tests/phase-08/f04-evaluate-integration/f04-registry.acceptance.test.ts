/**
 * Phase 08 F04 — `RULES` registry acceptance (REQ-F04-1; AC-F04-1; DR-97 §3).
 *
 * Pins the exact 22-rule registry in id order R01…R22 with its exact snake codes,
 * unique non-empty metadata, plain-English `why` texts, callable evaluators and
 * frozen readonly surface.
 */
import { describe, expect, it } from 'vitest';

import { RULES } from '../../../packages/coach-engine/src/rules/registry';
import { RULE_IDS } from './f04-assertions';
import { emptyContext, snapshotJson } from './f04-fixtures';

const EXPECTED_CODES = [
  'volume_jump',
  'missed_quality',
  'missed_long',
  'easy_hr_high',
  'quality_too_slow',
  'easy_too_fast',
  'high_rpe',
  'pain',
  'fueling_reminder',
  'strength_conflict',
  'readiness_check',
  'easy_trend',
  'back_to_back',
  'stale_fitness',
  'pain_escalation',
  'challenge_pattern',
  'skip_pattern',
  'strength_progress',
  'strength_add_set',
  'strength_overreach',
  'strength_to_run_conflict',
  'low_feel_streak',
];

const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;

describe('F04 registry — exact 22 rules in id order (REQ-F04-1, AC-F04-1)', () => {
  it('has all 22 rules in exact id order R01…R22', () => {
    expect(RULES).toHaveLength(22);
    expect(RULES.map((rule) => rule.id)).toEqual([...RULE_IDS]);
    expect(Object.isFrozen(RULES)).toBe(true);
  });

  it('declares the exact code, a unique id/code/why and a callable evaluate on every rule', () => {
    expect(RULES.map((rule) => rule.code)).toEqual(EXPECTED_CODES);

    const ids = new Set(RULES.map((rule) => rule.id));
    const codes = new Set(RULES.map((rule) => rule.code));
    const whys = new Set(RULES.map((rule) => rule.why));
    expect(ids.size).toBe(22);
    expect(codes.size).toBe(22);
    expect(whys.size).toBe(22);

    for (const rule of RULES) {
      expect(typeof rule.code, `${rule.id} code type`).toBe('string');
      expect(rule.code.trim().length, `${rule.id} code non-empty`).toBeGreaterThan(0);
      expect(rule.code, `${rule.id} code shape`).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(typeof rule.why, `${rule.id} why type`).toBe('string');
      expect(rule.why.trim().length, `${rule.id} why non-empty`).toBeGreaterThan(0);
      expect(rule.why, `${rule.id} why plain text`).not.toMatch(HTML_TAG);
      expect(typeof rule.evaluate, `${rule.id} evaluate callable`).toBe('function');
    }
  });

  it('evaluates every registered rule safely on a minimal context without mutating it', () => {
    const context = emptyContext();
    const before = snapshotJson(context);
    for (const rule of RULES) {
      const result = rule.evaluate(context, null);
      expect(Object.keys(result).sort(), `${rule.id} result keys`).toEqual([
        'adjustments',
        'advice',
      ]);
      expect(result).toEqual({ advice: [], adjustments: [] });
    }
    expect(snapshotJson(context)).toBe(before);
  });
});
