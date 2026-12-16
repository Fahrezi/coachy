/**
 * F04 — Barrel acceptance tests (REQ-F04-9, AC-F04-9).
 *
 * `packages/shared/src/index.ts` must re-export the two new domain modules as
 * their exact module bindings: seven runtime symbols (the schemas) and four
 * type names (`Activity`, `ActivityLap`, `StrengthTemplate`, `StrengthSession`)
 * that are erased at runtime. The exact whole-barrel symbol-set pin (nothing
 * extra) lives in `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`
 * and was extended for F04 there (DR-14 item 3 / DR-24 A / DR-25).
 */
import { describe, expect, it } from 'vitest';

import * as activity from '../../../packages/shared/src/domain/activity';
import * as strength from '../../../packages/shared/src/domain/strength';
import * as barrel from '../../../packages/shared/src/index';
import type {
  Activity,
  ActivityLap,
  StrengthSession,
  StrengthTemplate,
} from '../../../packages/shared/src/index';
import {
  importedActivity,
  skippedExercise,
  validActivity,
  validExercise,
  validLap,
  validSession,
  validSet,
} from './f04-fixtures';

/** The seven runtime symbols REQ-F04-9 puts in the barrel. */
const F04_RUNTIME_EXPORTS = [
  'activityLapSchema',
  'activitySchema',
  'strengthExerciseSchema',
  'strengthSessionSchema',
  'strengthSetSchema',
  'strengthSkipReasonSchema',
  'strengthTemplateSchema',
] as const;

describe('AC-F04-9 — the barrel re-exports every F04 symbol', () => {
  it.each(F04_RUNTIME_EXPORTS)('re-exports %s as the module binding', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    expect(barrel.activityLapSchema).toBe(activity.activityLapSchema);
    expect(barrel.activitySchema).toBe(activity.activitySchema);
    expect(barrel.strengthTemplateSchema).toBe(strength.strengthTemplateSchema);
    expect(barrel.strengthSkipReasonSchema).toBe(strength.strengthSkipReasonSchema);
    expect(barrel.strengthSetSchema).toBe(strength.strengthSetSchema);
    expect(barrel.strengthExerciseSchema).toBe(strength.strengthExerciseSchema);
    expect(barrel.strengthSessionSchema).toBe(strength.strengthSessionSchema);
  });

  it('the two modules leak no module-private symbol', () => {
    expect(Object.keys(activity).sort()).toEqual(['activityLapSchema', 'activitySchema']);
    expect(Object.keys(strength).sort()).toEqual([
      'strengthExerciseSchema',
      'strengthSessionSchema',
      'strengthSetSchema',
      'strengthSkipReasonSchema',
      'strengthTemplateSchema',
    ]);
  });

  it('exposes the four contracted types through the barrel (compile-time pin)', () => {
    // These assignments only typecheck if the barrel re-exports the four names
    // with the contracted shapes; `type` imports are erased at runtime.
    const template: StrengthTemplate = 'A';
    const lap: ActivityLap = { index: 1, distanceM: 1000, durationS: 300, avgHr: null };
    const activityValue: Activity = validActivity() as unknown as Activity;
    const sessionValue: StrengthSession = validSession() as unknown as StrengthSession;
    expect([template, lap, activityValue, sessionValue].length).toBe(4);
  });

  it('validates through the barrel exactly as through the modules', () => {
    expect(barrel.activitySchema.safeParse(validActivity()).success).toBe(true);
    expect(barrel.activitySchema.safeParse(importedActivity()).success).toBe(true);
    expect(barrel.activityLapSchema.safeParse(validLap()).success).toBe(true);
    expect(barrel.strengthTemplateSchema.safeParse('B').success).toBe(true);
    expect(barrel.strengthSkipReasonSchema.safeParse('no_equipment').success).toBe(true);
    expect(barrel.strengthSetSchema.safeParse(validSet()).success).toBe(true);
    expect(barrel.strengthExerciseSchema.safeParse(validExercise()).success).toBe(true);
    expect(barrel.strengthSessionSchema.safeParse(validSession()).success).toBe(true);
  });

  it('rejects through the barrel exactly as through the modules', () => {
    expect(barrel.activitySchema.safeParse(validActivity({ source: 'garmin' })).success).toBe(
      false,
    );
    expect(barrel.activityLapSchema.safeParse(validLap({ index: 0 })).success).toBe(false);
    expect(barrel.strengthTemplateSchema.safeParse('D').success).toBe(false);
    expect(barrel.strengthSkipReasonSchema.safeParse('illness').success).toBe(false);
    expect(barrel.strengthSetSchema.safeParse(validSet({ reps: 8.5 })).success).toBe(false);
    expect(
      barrel.strengthExerciseSchema.safeParse(skippedExercise({ skipReason: null })).success,
    ).toBe(false);
    expect(barrel.strengthSessionSchema.safeParse(validSession({ template: 'D' })).success).toBe(
      false,
    );
  });

  it('shares the F01 record envelope schema objects with the F01 module (no drift)', () => {
    for (const [name, schema] of [
      ['activitySchema', barrel.activitySchema],
      ['strengthSessionSchema', barrel.strengthSessionSchema],
    ] as const) {
      const shape = schema.shape as Record<string, unknown>;
      for (const field of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
        expect(shape[field], `${name}.${field}`).toBe(
          (barrel.recordBaseShape as Record<string, unknown>)[field],
        );
      }
    }
  });

  it('keeps the F01/F02/F03 barrel surface reachable (no regression)', () => {
    for (const name of [
      'recordBaseShape',
      'ulidSchema',
      'isoDateTimeSchema',
      'safeTextSchema',
      'toLocalDate',
      'mondayOfWeek',
      'goalSchema',
      'fitnessProfileSchema',
      'userSettingsSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });
});
