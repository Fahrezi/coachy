/**
 * Phase 08 F03 — shared contract across R15–R22 and `computeReadiness`: rule metadata
 * (`id`, `code`, plain-English `why`), silence on an empty context, determinism and
 * non-mutation (REQ-F03-2, REQ-F03-10, REQ-F03-12; AC-F03-2, AC-F03-8).
 *
 * Per-rule trigger / no-trigger / edge behaviour lives in the eight
 * `f03-rNN-*.acceptance.test.ts` files; the readiness matrix in
 * `f03-readiness.acceptance.test.ts`; the source pins in `f03-source-pins.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { computeReadiness } from '../../../packages/coach-engine/src/readiness';
import { assertSilent } from './f03-assertions';
import {
  chronicBackgroundRuns,
  clone,
  exerciseReview,
  fid,
  followUp,
  lowerBodyStrengthSession,
  makeContext,
  painRunReview,
  run,
  runReview,
  schedulePlan,
  snapshotJson,
  strengthContext,
  strengthReview,
} from './f03-fixtures';
import { RULES } from './f03-rules';

const EXPECTED_IDS = ['R15', 'R16', 'R17', 'R18', 'R19', 'R20', 'R21', 'R22'];

const EXPECTED_CODES = [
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

/**
 * A representative "everything present" F03 context: a base/build plan block with a
 * past quality session, matched and unmatched runs, a derived pain review, three skipped
 * sessions with a repeated reason, three run reviews naming the same challenge, two
 * overreaching lower-body strength reviews, a follow-up with soreness 2 and the quality
 * run 48 h after the last strength session. Every record is valid and modest.
 */
function richContext(): EvaluateContext {
  const plan = schedulePlan([
    {
      id: 16,
      date: '2026-12-06',
      slot: 'quality',
      kind: 'quality',
      phase: 'build',
      plannedDistanceM: 9000,
      targets: [{ label: 'threshold', paceSecPerKm: 300 }],
    },
    {
      id: 11,
      date: '2026-12-08',
      slot: 'quality',
      kind: 'easy',
      phase: 'build',
      plannedDistanceM: 8000,
      targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
    },
    { id: 12, date: '2026-12-09', slot: 'strength', kind: 'strength', phase: 'build' },
    {
      id: 13,
      date: '2026-12-15',
      slot: 'quality',
      kind: 'quality',
      phase: 'build',
      plannedDistanceM: 9000,
      targets: [{ label: 'threshold', paceSecPerKm: 300 }],
    },
    { id: 14, date: '2026-12-16', slot: 'strength', kind: 'strength', phase: 'build' },
    {
      id: 15,
      date: '2026-12-27',
      slot: 'long',
      kind: 'long',
      phase: 'build',
      plannedDistanceM: 20000,
      targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
    },
  ]);

  return makeContext({
    plan,
    activities: [
      ...chronicBackgroundRuns(),
      run(71, '2026-12-06', 9000, 300, { plannedSessionId: fid(16) }),
    ],
    runReviews: [
      runReview(82, {
        sessionDate: '2026-11-19',
        challenges: ['breathing'],
        completion: 'skipped',
        completionReason: 'time',
        feltStrength: null,
        rpe: null,
      }),
      runReview(83, {
        sessionDate: '2026-11-26',
        challenges: ['breathing'],
        completion: 'skipped',
        completionReason: 'time',
        feltStrength: null,
        rpe: null,
      }),
      painRunReview(81, '2026-12-04', 'achilles', 5, { challenges: ['breathing'], tank: 'little' }),
      runReview(85, {
        sessionDate: '2026-12-03',
        completion: 'skipped',
        completionReason: 'time',
        feltStrength: null,
        rpe: null,
      }),
      runReview(84, { sessionDate: '2026-12-01', feltStrength: 2, rpe: 8 }),
    ],
    strength: strengthContext(
      [lowerBodyStrengthSession(51, '2026-12-04', { plannedSessionId: fid(14) })],
      [
        strengthReview(62, {
          date: '2026-11-27',
          exercises: [
            exerciseReview('back_squat', {
              weightKg: 80,
              rir: 0,
              extraSetsPossible: 1,
              form: 'clean',
              difficulty: 'as_expected',
            }),
          ],
          strengthFeel: 3,
          rpe: 6,
        }),
        strengthReview(61, {
          date: '2026-12-04',
          plannedSessionId: fid(14),
          exercises: [
            exerciseReview('back_squat', {
              weightKg: 80,
              rir: 0,
              extraSetsPossible: 1,
              form: 'breaking_down',
              difficulty: 'harder',
            }),
          ],
          strengthFeel: 3,
          rpe: 6,
        }),
      ],
      [followUp(71, fid(61), '2026-12-05', 2)],
    ),
  });
}

describe('REQ-F03-2 — rule metadata: id, snake_code, plain-English why, evaluate', () => {
  it('ships exactly the eight rules with the contracted ids, codes and non-empty whys', () => {
    expect(RULES).toHaveLength(8);
    expect(RULES.map((entry) => entry.id)).toEqual(EXPECTED_IDS);
    expect(RULES.map((entry) => entry.code)).toEqual(EXPECTED_CODES);

    expect(new Set(RULES.map((entry) => entry.rule.id)).size).toBe(8);
    expect(new Set(RULES.map((entry) => entry.rule.code)).size).toBe(8);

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

describe('REQ-F03-10 — every rule is silent on the default empty context', () => {
  it('returns empty advice and no adjustments for R15–R22', () => {
    for (const entry of RULES) {
      const result = entry.rule.evaluate(makeContext(), null);
      assertSilent(entry.rule, result);
    }
  });
});

describe('REQ-F03-1 / REQ-F03-10 — determinism and non-mutation', () => {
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

    const context = richContext();
    const before = snapshotJson(context);
    const firstReadiness = computeReadiness(context);
    const secondReadiness = computeReadiness(context);
    expect(secondReadiness).toEqual(firstReadiness);
    expect(snapshotJson(secondReadiness)).toBe(snapshotJson(firstReadiness));
    expect(snapshotJson(context), 'computeReadiness context untouched').toBe(before);
  });
});
