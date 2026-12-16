/**
 * F08 — Barrel acceptance tests (REQ-F08-6; AC-F08-8) plus the optional
 * `B-02-14` tightening the F07 gate authorized (DR-29 B ruling 1).
 *
 * `packages/shared/src/index.ts` must re-export the four REQ-F08-6 runtime
 * symbols (`REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`,
 * `isLateReview`) as the same bindings. `ReviewConfig`, `PainEntryLike` and
 * `PainLevel` are erased types: they must not appear in the runtime surface.
 * The exact whole-barrel 93 → 97 symbol-set pin lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/shared/src/index';
import * as configModule from '../../../packages/shared/src/review/config';
import * as lateModule from '../../../packages/shared/src/review/late';
import * as painModule from '../../../packages/shared/src/review/pain';
import * as enumsModule from '../../../packages/shared/src/review/enums';
import { REVIEW_CONFIG_SPEC } from './f08-fixtures';

const F08_RUNTIME = [
  'REVIEW_CONFIG',
  'derivePainLevel',
  'computeLateByHours',
  'isLateReview',
] as const;

describe('REQ-F08-6 — the barrel re-exports every F08 runtime symbol', () => {
  it.each(F08_RUNTIME)('re-exports %s as a defined value', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('each new module exposes exactly its contracted runtime surface', () => {
    expect(Object.keys(configModule)).toEqual(['REVIEW_CONFIG']);
    expect(Object.keys(painModule)).toEqual(['derivePainLevel']);
    expect(Object.keys(lateModule).sort()).toEqual(['computeLateByHours', 'isLateReview']);
  });

  it('the erased F08 types are not runtime symbols (ReviewConfig, PainEntryLike, PainLevel)', () => {
    for (const name of ['ReviewConfig', 'PainEntryLike', 'PainLevel']) {
      expect(name in barrel, `${name} must not be a runtime export`).toBe(false);
    }
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    expect(barrel.REVIEW_CONFIG).toBe(configModule.REVIEW_CONFIG);
    expect(barrel.derivePainLevel).toBe(painModule.derivePainLevel);
    expect(barrel.computeLateByHours).toBe(lateModule.computeLateByHours);
    expect(barrel.isLateReview).toBe(lateModule.isLateReview);
  });

  it('behaves as the same validated API through the barrel', () => {
    expect(barrel.REVIEW_CONFIG).toEqual(REVIEW_CONFIG_SPEC);
    expect(Object.isFrozen(barrel.REVIEW_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.REVIEW_CONFIG.pain)).toBe(true);
    expect(barrel.derivePainLevel([])).toBe('none');
    expect(barrel.derivePainLevel([{ severity: 3, character: 'ache', effect: 'none' }])).toBe(
      'niggle',
    );
    expect(barrel.derivePainLevel([{ severity: 2, character: 'sharp', effect: 'none' }])).toBe(
      'pain',
    );
    expect(barrel.computeLateByHours('2026-12-06T05:30:00.000Z', '2026-12-06T17:30:00.000Z')).toBe(
      12,
    );
    expect(barrel.isLateReview(12)).toBe(false);
    expect(barrel.isLateReview(12.01)).toBe(true);
    expect(() => barrel.computeLateByHours('nope', 'nope')).toThrow(RangeError);
  });

  it('keeps the F01-F07 barrel surface reachable (no regression)', () => {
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
      'formatDuration',
      'goalSchema',
      'fitnessProfileSchema',
      'userSettingsSchema',
      'activitySchema',
      'strengthSessionSchema',
      'templateSchema',
      'planSchema',
      'plannedSessionSchema',
      'adviceSchema',
      'adjustmentSchema',
      'agentSnapshotSchema',
      'agentOutputSchema',
      'REVIEW_ENUMS_SCHEMA_VERSION',
      'REVIEW_ENUMS',
      'REVIEW_TRANSLATION_EN',
      'describeRpe',
      'painLabelSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });
});

describe('B-02-14 — REVIEW_ENUMS.feltStrength pinned to FELT_STRENGTH_IDS exactly', () => {
  // DR-29 B ruling 1: the F07 gate confirmed `feltStrength` holds the ids. The
  // F07 suite accepted either list because the F07 card was silent; that
  // leniency is retired here (QA-owned, optional tightening, no developer
  // action, no production file edited).
  it('REVIEW_ENUMS.feltStrength is the FELT_STRENGTH_IDS binding (identity, not a copy)', () => {
    expect(enumsModule.REVIEW_ENUMS.feltStrength).toBe(enumsModule.FELT_STRENGTH_IDS);
    expect(enumsModule.REVIEW_ENUMS.feltStrength).not.toBe(enumsModule.FELT_STRENGTH_VALUES);
  });

  it('REVIEW_ENUMS.feltStrength equals the five §2.1 felt-strength ids, and no numbers', () => {
    expect([...enumsModule.REVIEW_ENUMS.feltStrength]).toEqual([
      'very_weak',
      'weak',
      'ok',
      'strong',
      'very_strong',
    ]);
    expect(enumsModule.REVIEW_ENUMS.feltStrength).toHaveLength(5);
    expect(enumsModule.REVIEW_ENUMS.feltStrength.every((entry) => typeof entry === 'string')).toBe(
      true,
    );
  });

  it('the barrel exposes the same binding', () => {
    expect(barrel.REVIEW_ENUMS.feltStrength).toBe(barrel.FELT_STRENGTH_IDS);
  });
});
