/**
 * F07 — Barrel acceptance tests (REQ-F07-8; AC-F07-9).
 *
 * `packages/shared/src/index.ts` must re-export all 45 REQ-F07 runtime symbols
 * (the 21 constants, the 21 schemas, `describeRpe`, `REVIEW_ENUMS` and
 * `REVIEW_TRANSLATION_EN`) as the same bindings. The exact whole-barrel
 * 48 → 93 symbol-set pin lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`.
 */
import { describe, expect, it } from 'vitest';

import * as enumsModule from '../../../packages/shared/src/review/enums';
import * as translationModule from '../../../packages/shared/src/review/translation.en';
import * as barrel from '../../../packages/shared/src/index';
import { F07_BARREL_RUNTIME, REVIEW_ENUMS_KEYS, TRANSLATION_TOP_KEYS } from './f07-fixtures';

describe('REQ-F07-8 — the barrel re-exports every F07 symbol', () => {
  it.each(F07_BARREL_RUNTIME)('re-exports %s as a defined value', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('exports exactly the 45 contracted F07 runtime symbols from the two modules', () => {
    expect(Object.keys(enumsModule).sort()).toEqual(
      F07_BARREL_RUNTIME.filter((name) => name !== 'REVIEW_TRANSLATION_EN').sort(),
    );
    expect(Object.keys(translationModule).sort()).toEqual(['REVIEW_TRANSLATION_EN']);
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    for (const name of F07_BARREL_RUNTIME) {
      if (name === 'REVIEW_TRANSLATION_EN') {
        continue;
      }
      expect(barrel[name], name).toBe(enumsModule[name as keyof typeof enumsModule]);
    }
    expect(barrel.REVIEW_TRANSLATION_EN).toBe(translationModule.REVIEW_TRANSLATION_EN);
  });

  it('validates and resolves through the barrel exactly as through the modules', () => {
    expect(barrel.REVIEW_ENUMS_SCHEMA_VERSION).toBe(1);
    expect(barrel.challengeIdSchema.safeParse('legs_heavy').success).toBe(true);
    expect(barrel.challengeIdSchema.safeParse('unknown').success).toBe(false);
    expect(barrel.bodyAreaSchema.parse('knee')).toBe('knee');
    expect(barrel.feltStrengthSchema.safeParse('3').success).toBe(false);
    expect(barrel.feltStrengthSchema.safeParse(3).success).toBe(true);
    expect(barrel.rpeSchema.safeParse(0).success).toBe(false);
    expect(barrel.rpeSchema.safeParse(11).success).toBe(false);
    expect(barrel.oneToFiveSchema.safeParse(5).success).toBe(true);
    expect(barrel.describeRpe(9)).toBe('very_hard');
    expect(barrel.describeRpe(0)).toBeNull();
    expect(Object.isFrozen(barrel.REVIEW_ENUMS)).toBe(true);
    expect(Object.keys(barrel.REVIEW_ENUMS).sort()).toEqual([...REVIEW_ENUMS_KEYS].sort());
    expect(Object.keys(barrel.REVIEW_TRANSLATION_EN).sort()).toEqual(
      [...TRANSLATION_TOP_KEYS].sort(),
    );
    expect(barrel.REVIEW_TRANSLATION_EN.challenges.legs_heavy).toEqual({
      label: 'Legs felt heavy',
      tip: 'Check strength timing and sleep; keep easy runs truly easy',
    });
    expect(barrel.REVIEW_TRANSLATION_EN.challenges.other.tip).toBeNull();
  });

  it('keeps the F01-F06 barrel surface reachable (no regression)', () => {
    for (const name of [
      'RECORD_SCHEMA_VERSION',
      'recordBaseShape',
      'ulidSchema',
      'isUlid',
      'createUlid',
      'isoDateTimeSchema',
      'localDateSchema',
      'weekdaySchema',
      'hhmmSchema',
      'safeTextSchema',
      'toLocalDate',
      'mondayOfWeek',
      'paceSecPerKm',
      'goalSchema',
      'fitnessProfileSchema',
      'injuryHistorySchema',
      'userSettingsSchema',
      'activitySchema',
      'strengthTemplateSchema',
      'strengthSkipReasonSchema',
      'strengthSessionSchema',
      'templateSchema',
      'planSchema',
      'plannedSessionSchema',
      'adviceSchema',
      'adjustmentTypeSchema',
      'adjustmentParamsSchema',
      'adjustmentSchema',
      'agentSnapshotSessionSchema',
      'agentSnapshotSchema',
      'proposedAdjustmentSchema',
      'agentOutputSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });
});
