/**
 * Phase 08 F02 — shared contract across R01–R14: rule metadata (`id`, `code`, plain-English
 * `why`), silence on an empty context, determinism and non-mutation (REQ-F02-1, REQ-F02-2,
 * REQ-F02-11, REQ-F02-12; AC-F02-1, AC-F02-6).
 *
 * Per-rule trigger / no-trigger / edge behaviour lives in the fourteen
 * `f02-rNN-*.acceptance.test.ts` files; the source pins (files, exports, purity, config
 * reuse, barrel) live in `f02-source-pins.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import { assertSilent } from './f02-assertions';
import { clone, makeContext, richContext, snapshotJson } from './f02-fixtures';
import { RULES } from './f02-rules';

const EXPECTED_IDS = [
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
];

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
];

const HTML_TAG = /<\s*\/?\s*[a-zA-Z][^>]*>/;

describe('REQ-F02-1 — rule metadata: id, snake_code, plain-English why, evaluate', () => {
  it('ships exactly the fourteen rules with the contracted ids, codes and non-empty whys', () => {
    expect(RULES).toHaveLength(14);
    expect(RULES.map((entry) => entry.id)).toEqual(EXPECTED_IDS);
    expect(RULES.map((entry) => entry.code)).toEqual(EXPECTED_CODES);

    expect(new Set(RULES.map((entry) => entry.rule.id)).size).toBe(14);
    expect(new Set(RULES.map((entry) => entry.rule.code)).size).toBe(14);

    for (const entry of RULES) {
      expect(entry.rule.id, `${entry.file} id`).toBe(entry.id);
      expect(entry.rule.code, `${entry.file} code`).toBe(entry.code);
      expect(typeof entry.rule.why, `${entry.file} why type`).toBe('string');
      expect(entry.rule.why.trim().length, `${entry.file} why non-empty`).toBeGreaterThan(0);
      expect(entry.rule.why.length, `${entry.file} why bounded`).toBeLessThanOrEqual(400);
      expect(entry.rule.why, `${entry.file} why plain text`).not.toMatch(HTML_TAG);
      expect(entry.rule.why, `${entry.file} why is a sentence, not the code`).not.toMatch(
        /^[a-z0-9_]+$/,
      );
      expect(typeof entry.rule.evaluate, `${entry.file} evaluate`).toBe('function');
    }
  });
});

describe('REQ-F02-12 — every rule is silent on the default empty context', () => {
  it('returns empty advice and no adjustments for all fourteen rules', () => {
    for (const entry of RULES) {
      const result = entry.rule.evaluate(makeContext(), null);
      assertSilent(entry.rule, result);
    }
  });
});

describe('REQ-F02-2 / REQ-F02-12 — determinism and non-mutation', () => {
  it('returns deep-equal results on repeated calls and never mutates context or newActivity', () => {
    for (const entry of RULES) {
      const context = richContext();
      const newActivity = clone(context.activities[0]);
      const contextBefore = snapshotJson(context);
      const activityBefore = snapshotJson(newActivity);

      const first = entry.rule.evaluate(context, newActivity);
      const second = entry.rule.evaluate(context, newActivity);

      expect(second, `${entry.file} repeated call`).toEqual(first);
      expect(snapshotJson(second), `${entry.file} byte-identical output`).toBe(snapshotJson(first));
      expect(snapshotJson(context), `${entry.file} context untouched`).toBe(contextBefore);
      expect(snapshotJson(newActivity), `${entry.file} newActivity untouched`).toBe(activityBefore);
    }
  });
});
