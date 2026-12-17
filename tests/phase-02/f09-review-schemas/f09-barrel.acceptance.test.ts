/**
 * F09 — Barrel acceptance tests (REQ-F09-9, AC-F09-14).
 *
 * `packages/shared/src/index.ts` must re-export the six REQ-F09-9 schema values
 * as the same bindings. The six `z.infer` type aliases (`PainEntry`,
 * `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`,
 * `WeeklyReview`) are erased at runtime and must not appear in the runtime
 * surface. The exact whole-barrel 97 → 103 symbol pin lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/shared/src/index';
import * as schemas from '../../../packages/shared/src/review/schemas';
import {
  nextDayFixture,
  quickRunReview,
  strengthReviewFixture,
  weeklyReviewFixture,
} from './f09-fixtures';

const F09_RUNTIME = [
  'painEntrySchema',
  'runReviewSchema',
  'strengthExerciseReviewSchema',
  'strengthReviewSchema',
  'nextDayFollowUpSchema',
  'weeklyReviewSchema',
] as const;

const F09_ERASED_TYPES = [
  'PainEntry',
  'RunReview',
  'StrengthExerciseReview',
  'StrengthReview',
  'NextDayFollowUp',
  'WeeklyReview',
] as const;

describe('REQ-F09-9 — the barrel re-exports every F09 runtime symbol', () => {
  it.each(F09_RUNTIME)('re-exports %s as a defined value', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('review/schemas.ts exposes exactly the six contracted runtime values', () => {
    expect(Object.keys(schemas).sort()).toEqual([...F09_RUNTIME].sort());
  });

  it.each(F09_ERASED_TYPES)('the erased type %s is not a runtime symbol', (name) => {
    expect(name in barrel, `${name} must not be a runtime export`).toBe(false);
    expect(name in schemas, `${name} must not be a runtime export`).toBe(false);
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    expect(barrel.painEntrySchema).toBe(schemas.painEntrySchema);
    expect(barrel.runReviewSchema).toBe(schemas.runReviewSchema);
    expect(barrel.strengthExerciseReviewSchema).toBe(schemas.strengthExerciseReviewSchema);
    expect(barrel.strengthReviewSchema).toBe(schemas.strengthReviewSchema);
    expect(barrel.nextDayFollowUpSchema).toBe(schemas.nextDayFollowUpSchema);
    expect(barrel.weeklyReviewSchema).toBe(schemas.weeklyReviewSchema);
  });

  it('behaves as the same validated API through the barrel', () => {
    expect(barrel.runReviewSchema.safeParse(quickRunReview()).success).toBe(true);
    expect(barrel.strengthReviewSchema.safeParse(strengthReviewFixture()).success).toBe(true);
    expect(barrel.nextDayFollowUpSchema.safeParse(nextDayFixture()).success).toBe(true);
    expect(barrel.weeklyReviewSchema.safeParse(weeklyReviewFixture()).success).toBe(true);
    expect(
      barrel.painEntrySchema.safeParse({ area: 'knee', side: 'left', severity: 11, effect: 'none' })
        .success,
    ).toBe(false);
    expect(
      barrel.strengthExerciseReviewSchema.safeParse({
        exerciseId: 'squat',
        skipped: true,
        sets: [],
      }).success,
    ).toBe(false);
  });

  it('keeps the F01-F08 barrel surface reachable (no regression)', () => {
    for (const name of [
      'RECORD_SCHEMA_VERSION',
      'recordBaseShape',
      'ulidSchema',
      'isoDateTimeSchema',
      'localDateSchema',
      'safeTextSchema',
      'toLocalDate',
      'paceSecPerKm',
      'goalSchema',
      'activitySchema',
      'strengthSessionSchema',
      'strengthSetSchema',
      'templateSchema',
      'planSchema',
      'adviceSchema',
      'adjustmentSchema',
      'agentSnapshotSchema',
      'agentOutputSchema',
      'REVIEW_ENUMS_SCHEMA_VERSION',
      'REVIEW_ENUMS',
      'REVIEW_TRANSLATION_EN',
      'REVIEW_CONFIG',
      'derivePainLevel',
      'computeLateByHours',
      'isLateReview',
      'painLabelSchema',
      'oneToFiveSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });
});

describe('REQ-F09-3/REQ-F09-5 — the barrel re-exports the schemas that own the pain rules', () => {
  it('the derived-level rule is reachable through the barrel and agrees with derivePainLevel', () => {
    const entry = { area: 'knee', side: 'left', severity: 4, effect: 'none' } as const;
    const derived = barrel.derivePainLevel([entry]);
    expect(derived).toBe('pain');
    expect(
      barrel.runReviewSchema.safeParse(
        quickRunReview({ painLabel: 'niggle', pain: [entry], painLevel: 'niggle' }),
      ).success,
    ).toBe(false);
    expect(
      barrel.runReviewSchema.safeParse(
        quickRunReview({ painLabel: 'niggle', pain: [entry], painLevel: derived }),
      ).success,
    ).toBe(true);
  });
});
