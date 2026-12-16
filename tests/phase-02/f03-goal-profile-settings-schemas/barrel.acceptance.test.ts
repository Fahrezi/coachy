/**
 * F03 — Barrel acceptance tests (REQ-F03-8, AC-F03-9).
 *
 * The three F03 modules must be reachable from `packages/shared/src/index.ts`
 * as the exact module bindings (identity, not a re-implementation), the six
 * runtime symbols the card names must resolve, and the F01/F02 surface must
 * stay reachable. Imported by relative path (DR-21).
 *
 * The exact whole-barrel symbol-set pin (nothing extra) lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` and was
 * extended for F03 there (DR-14 item 3 / DR-24 A pattern).
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/shared/src/index';
import * as goal from '../../../packages/shared/src/domain/goal';
import * as profile from '../../../packages/shared/src/domain/profile';
import * as settings from '../../../packages/shared/src/domain/settings';
import {
  ENVELOPE_KEYS,
  envelope,
  validGoal,
  validProfile,
  validRunResult,
  validSettings,
} from './f03-fixtures';

const F03_RUNTIME_EXPORTS = [
  'goalSchema',
  'runResultSchema',
  'injuryHistorySchema',
  'fitnessProfileSchema',
  'userSettingsSchema',
  'DEFAULT_AI_MONTHLY_CALL_BUDGET',
] as const;

const F01_RUNTIME_EXPORTS = [
  'RECORD_SCHEMA_VERSION',
  'recordBaseShape',
  'ulidSchema',
  'isUlid',
  'createUlid',
  'ULID_LENGTH',
  'isoDateTimeSchema',
  'localDateSchema',
  'weekdaySchema',
  'hhmmSchema',
  'stripControlChars',
  'safeTextSchema',
] as const;

describe('AC-F03-9 — the barrel exports every F03 symbol', () => {
  it.each(F03_RUNTIME_EXPORTS)('re-exports %s', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it.each(F01_RUNTIME_EXPORTS)('keeps the F01 export %s reachable', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('re-exports the domain modules themselves (identity, not a re-implementation)', () => {
    expect(barrel.goalSchema).toBe(goal.goalSchema);
    expect(barrel.runResultSchema).toBe(profile.runResultSchema);
    expect(barrel.injuryHistorySchema).toBe(profile.injuryHistorySchema);
    expect(barrel.fitnessProfileSchema).toBe(profile.fitnessProfileSchema);
    expect(barrel.userSettingsSchema).toBe(settings.userSettingsSchema);
    expect(barrel.DEFAULT_AI_MONTHLY_CALL_BUDGET).toBe(settings.DEFAULT_AI_MONTHLY_CALL_BUDGET);
  });

  it('resolves DEFAULT_AI_MONTHLY_CALL_BUDGET === 20 through the barrel', () => {
    expect(barrel.DEFAULT_AI_MONTHLY_CALL_BUDGET).toBe(20);
  });

  it('the domain modules export the six contracted runtime symbols (no module-private leak)', () => {
    expect(Object.keys(goal).sort()).toEqual(['goalSchema']);
    expect(Object.keys(profile).sort()).toEqual([
      'fitnessProfileSchema',
      'injuryHistorySchema',
      'runResultSchema',
    ]);
    expect(Object.keys(settings).sort()).toEqual([
      'DEFAULT_AI_MONTHLY_CALL_BUDGET',
      'userSettingsSchema',
    ]);
  });
});

describe('AC-F03-9 — the barrel behaves as the same validated API', () => {
  it('parses the four contracted records through the barrel', () => {
    expect(barrel.goalSchema.safeParse(validGoal()).success).toBe(true);
    expect(barrel.runResultSchema.safeParse(validRunResult()).success).toBe(true);
    expect(barrel.injuryHistorySchema.safeParse('recurring').success).toBe(true);
    expect(barrel.fitnessProfileSchema.safeParse(validProfile()).success).toBe(true);
    expect(barrel.userSettingsSchema.safeParse(validSettings()).success).toBe(true);
  });

  it('rejects the same invalid inputs through the barrel', () => {
    expect(barrel.goalSchema.safeParse(validGoal({ distance_m: 0 })).success).toBe(false);
    expect(barrel.runResultSchema.safeParse(validRunResult({ distance_m: 0 })).success).toBe(false);
    expect(barrel.injuryHistorySchema.safeParse('major').success).toBe(false);
    expect(
      barrel.fitnessProfileSchema.safeParse(validProfile({ runDays: ['sat', 'sat'] })).success,
    ).toBe(false);
    expect(
      barrel.userSettingsSchema.safeParse(validSettings({ units: 'kilometers' })).success,
    ).toBe(false);
  });

  it('shares the F01 record envelope schema objects with the F01 module (no drift)', () => {
    for (const name of ['goalSchema', 'fitnessProfileSchema', 'userSettingsSchema'] as const) {
      const recordShape = barrel[name].shape as Record<string, unknown>;
      for (const field of ENVELOPE_KEYS) {
        expect(recordShape[field], `${name}.${field}`).toBe(barrel.recordBaseShape[field]);
      }
    }
  });

  it('every F03 record schema rejects a record missing an envelope field through the barrel', () => {
    for (const [name, record] of [
      ['goalSchema', validGoal()],
      ['fitnessProfileSchema', validProfile()],
      ['userSettingsSchema', validSettings()],
    ] as const) {
      for (const field of ENVELOPE_KEYS) {
        const input: Record<string, unknown> = { ...envelope(), ...record };
        delete input[field];
        expect(barrel[name].safeParse(input).success, `${name} missing ${field}`).toBe(false);
      }
    }
  });
});
