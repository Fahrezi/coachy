/**
 * F01 — Barrel acceptance tests (REQ-F01-10, AC-F01-10).
 *
 * `packages/shared/src/index.ts` must re-export every F01 module symbol and no
 * longer export `PACKAGE_NAME`. The barrel is imported through its relative
 * path (DR-21) and its module identity is pinned against the source modules.
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as barrel from '../../../packages/shared/src/index';
import * as primitives from '../../../packages/shared/src/primitives';
import * as records from '../../../packages/shared/src/records';
import * as text from '../../../packages/shared/src/text';
import * as ulid from '../../../packages/shared/src/ulid';

const CONTRACTED_EXPORTS = [
  'RECORD_SCHEMA_VERSION',
  'recordBaseShape',
  'ulidSchema',
  'isUlid',
  'createUlid',
  'isoDateTimeSchema',
  'localDateSchema',
  'weekdaySchema',
  'hhmmSchema',
  'stripControlChars',
  'safeTextSchema',
] as const;

/**
 * F02 extension (DR-14 item 3, scoping-only, no assertion lowered): the barrel
 * `packages/shared/src/index.ts` is "edited by every feature" (Phase 02 plan
 * layout table), so the exact runtime-surface pin grows by the nine symbols the
 * F02 card's Interface Contract puts in the barrel. The assertion stays an
 * exact set comparison — any export outside this list still fails.
 */
const F02_EXPORTS = [
  'isValidLocalDate',
  'toLocalDate',
  'mondayOfWeek',
  'weeksBetween',
  'paceSecPerKm',
  'formatPace',
  'parsePace',
  'formatDuration',
  'parseDuration',
] as const;

/**
 * F03 extension (DR-14 item 3 / DR-24 A pattern, scoping-only, no assertion
 * lowered): the barrel is "edited by every feature" (Phase 02 plan layout
 * table), so the exact runtime-surface pin grows by the six runtime symbols the
 * F03 card's REQ-F03-8 puts in `packages/shared/src/index.ts`. The four F03
 * types (`Goal`, `RunResult`, `FitnessProfile`, `UserSettings`) are erased at
 * runtime, like `Weekday` in F01. The assertion stays an exact set comparison —
 * any export outside this list still fails.
 */
const F03_EXPORTS = [
  'goalSchema',
  'runResultSchema',
  'injuryHistorySchema',
  'fitnessProfileSchema',
  'userSettingsSchema',
  'DEFAULT_AI_MONTHLY_CALL_BUDGET',
] as const;

/**
 * F04 extension (DR-14 item 3 / DR-24 A / DR-25 A pattern, scoping-only, no
 * assertion lowered): the barrel is "edited by every feature" (Phase 02 plan
 * layout table), so the exact runtime-surface pin grows by the seven runtime
 * symbols the F04 card's REQ-F04-9 puts in `packages/shared/src/index.ts`. The
 * four F04 types (`Activity`, `ActivityLap`, `StrengthTemplate`,
 * `StrengthSession`) are erased at runtime, like `Weekday` in F01. The
 * assertion stays an exact set comparison — any export outside this list still
 * fails, including the module-private `activitySourceSchema` or any helper
 * schema.
 */
const F04_EXPORTS = [
  'strengthTemplateSchema',
  'strengthSkipReasonSchema',
  'strengthSetSchema',
  'strengthExerciseSchema',
  'strengthSessionSchema',
  'activityLapSchema',
  'activitySchema',
] as const;

/**
 * F05 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A pattern,
 * scoping-only, no assertion lowered): the barrel is "edited by every feature"
 * (Phase 02 plan layout table), so the exact runtime-surface pin grows by the
 * six runtime symbols the F05 card's REQ-F05-8 puts in
 * `packages/shared/src/index.ts`. The five F05 types (`Template`,
 * `PlannedTarget`, `PlannedSession`, `PlanWeek`, `Plan`) are erased at runtime,
 * like `Weekday` in F01. The assertion stays an exact set comparison — any
 * export outside this list still fails, including any of the F05 module-private
 * helper schemas (`templateSegmentSchema`, `weekPatternSchema`, …).
 */
const F05_EXPORTS = [
  'TEMPLATE_SCHEMA_VERSION',
  'templateSchema',
  'plannedTargetSchema',
  'plannedSessionSchema',
  'planWeekSchema',
  'planSchema',
] as const;

/**
 * F06 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A pattern,
 * scoping-only, no assertion lowered): the barrel is "edited by every feature"
 * (Phase 02 plan layout table), so the exact runtime-surface pin grows by the
 * eight runtime symbols the F06 card's REQ-F06-9 puts in
 * `packages/shared/src/index.ts`. The six F06 types (`Advice`, `Adjustment`,
 * `AdjustmentType`, `AgentSnapshot`, `ProposedAdjustment`, `AgentOutput`) are
 * erased at runtime, like `Weekday` in F01. The assertion stays an exact set
 * comparison — any export outside this list still fails, including the
 * module-private F06 helper schemas (`engineAdviceSchema`,
 * `snapshotFitnessSchema`, `recommendationSchema`, …).
 */
const F06_EXPORTS = [
  'adviceSchema',
  'adjustmentTypeSchema',
  'adjustmentParamsSchema',
  'adjustmentSchema',
  'agentSnapshotSessionSchema',
  'agentSnapshotSchema',
  'proposedAdjustmentSchema',
  'agentOutputSchema',
] as const;

/**
 * F07 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
 * DR-28 A pattern, scoping-only, no assertion lowered): the barrel is "edited
 * by every feature" (Phase 02 plan layout table), so the exact runtime-surface
 * pin grows by the 45 REQ-F07 runtime symbols: the 21 constants
 * (`REVIEW_ENUMS_SCHEMA_VERSION` + the 20 id/range arrays), the 21 zod schemas
 * (incl. `oneToFiveSchema`), `describeRpe`, `REVIEW_ENUMS` and
 * `REVIEW_TRANSLATION_EN`. The F07 type aliases are erased at runtime, like
 * `Weekday` in F01. The assertion stays an exact set comparison — any export
 * outside this list still fails (48 -> 93 symbols).
 */
const F07_EXPORTS = [
  'REVIEW_ENUMS_SCHEMA_VERSION',
  'FELT_STRENGTH_VALUES',
  'FELT_STRENGTH_IDS',
  'RPE_DESCRIPTORS',
  'BODY_AREAS',
  'PAIN_SIDES',
  'PAIN_CHARACTERS',
  'PAIN_WHEN',
  'PAIN_EFFECTS',
  'PAIN_LABELS',
  'COMPLETION_VALUES',
  'COMPLETION_REASONS',
  'CHALLENGE_IDS',
  'STRENGTH_CHALLENGE_IDS',
  'TANK_VALUES',
  'LEG_SORENESS_VALUES',
  'STRENGTH_FORM_VALUES',
  'STRENGTH_DIFFICULTY_VALUES',
  'NEXT_DAY_AREAS',
  'REPS_IN_RESERVE_VALUES',
  'EXTRA_SETS_POSSIBLE_VALUES',
  'bodyAreaSchema',
  'painSideSchema',
  'painCharacterSchema',
  'painWhenSchema',
  'painEffectSchema',
  'painLabelSchema',
  'completionValueSchema',
  'completionReasonSchema',
  'challengeIdSchema',
  'strengthChallengeIdSchema',
  'tankSchema',
  'legSorenessSchema',
  'strengthFormSchema',
  'strengthDifficultySchema',
  'nextDayAreaSchema',
  'feltStrengthSchema',
  'rpeSchema',
  'repsInReserveSchema',
  'extraSetsPossibleSchema',
  'sleepQualitySchema',
  'oneToFiveSchema',
  'describeRpe',
  'REVIEW_ENUMS',
  'REVIEW_TRANSLATION_EN',
] as const;

/**
 * F08 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
 * DR-28 A / DR-29 A pattern, scoping-only, no assertion lowered): the barrel is
 * "edited by every feature" (Phase 02 plan layout table), so the exact
 * runtime-surface pin grows by the four REQ-F08-6 runtime symbols
 * (`REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`).
 * `ReviewConfig`, `PainEntryLike` and `PainLevel` are erased at runtime, like
 * `Weekday` in F01. The assertion stays an exact set comparison — any export
 * outside this list still fails (93 -> 97 symbols).
 */
const F08_EXPORTS = [
  'REVIEW_CONFIG',
  'derivePainLevel',
  'computeLateByHours',
  'isLateReview',
] as const;

/**
 * F09 extension (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A /
 * DR-28 A / DR-29 A / DR-30 A / DR-31 D / DR-32 C pattern, scoping-only, no
 * assertion lowered): the barrel is "edited by every feature" (Phase 02 plan
 * layout table), so the exact runtime-surface pin grows by the six REQ-F09-9
 * runtime symbols (`painEntrySchema`, `runReviewSchema`,
 * `strengthExerciseReviewSchema`, `strengthReviewSchema`,
 * `nextDayFollowUpSchema`, `weeklyReviewSchema`). The six `*` types
 * (`PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`,
 * `NextDayFollowUp`, `WeeklyReview`) are erased at runtime, like `Weekday` in
 * F01. The assertion stays an exact set comparison — any export outside this
 * list still fails (97 -> 103 symbols); QA confirmed the measured set is
 * exactly these six.
 */
const F09_EXPORTS = [
  'painEntrySchema',
  'runReviewSchema',
  'strengthExerciseReviewSchema',
  'strengthReviewSchema',
  'nextDayFollowUpSchema',
  'weeklyReviewSchema',
] as const;

/**
 * Phase 11 F01 extension (F01 card §"Pins" / DR-131 A / DR-133 C, pre-authorized,
 * exact and additive, nothing removed or lowered): the barrel gains the four
 * runtime symbols of `packages/shared/src/demo` (`DEMO_SEED`, `DEMO_PROFILE`,
 * `generateDemoData`, `demoDatasetCounts`). The three demo types (`DemoData`,
 * `DemoDataCounts`, `GenerateDemoDataInput`) are erased at runtime, like
 * `Weekday` in F01. The assertion stays an exact set comparison — any export
 * outside this list still fails (103 -> 107 symbols).
 */
const PHASE11_F01_EXPORTS = [
  'DEMO_SEED',
  'DEMO_PROFILE',
  'generateDemoData',
  'demoDatasetCounts',
] as const;

describe('AC-F01-10 — public barrel exports', () => {
  it.each([...CONTRACTED_EXPORTS, ...PHASE11_F01_EXPORTS])('re-exports %s', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('no longer exports PACKAGE_NAME (retired placeholder symbol)', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect((barrel as Record<string, unknown>).PACKAGE_NAME).toBeUndefined();
  });

  it('exports exactly the contracted runtime surface (plus ULID_LENGTH), nothing extra', () => {
    expect(Object.keys(barrel).sort()).toEqual(
      [
        ...CONTRACTED_EXPORTS,
        ...F02_EXPORTS,
        ...F03_EXPORTS,
        ...F04_EXPORTS,
        ...F05_EXPORTS,
        ...F06_EXPORTS,
        ...F07_EXPORTS,
        ...F08_EXPORTS,
        ...F09_EXPORTS,
        ...PHASE11_F01_EXPORTS,
        'ULID_LENGTH',
      ].sort(),
    );
    expect('recordBaseFields' in barrel).toBe(false);
  });

  it('preserves module identity (barrel re-exports, does not re-implement)', () => {
    expect(barrel.recordBaseShape).toBe(records.recordBaseShape);
    expect(barrel.RECORD_SCHEMA_VERSION).toBe(records.RECORD_SCHEMA_VERSION);
    expect(barrel.ulidSchema).toBe(ulid.ulidSchema);
    expect(barrel.isUlid).toBe(ulid.isUlid);
    expect(barrel.createUlid).toBe(ulid.createUlid);
    expect(barrel.isoDateTimeSchema).toBe(primitives.isoDateTimeSchema);
    expect(barrel.localDateSchema).toBe(primitives.localDateSchema);
    expect(barrel.weekdaySchema).toBe(primitives.weekdaySchema);
    expect(barrel.hhmmSchema).toBe(primitives.hhmmSchema);
    expect(barrel.stripControlChars).toBe(text.stripControlChars);
    expect(barrel.safeTextSchema).toBe(text.safeTextSchema);
  });

  it('behaves as the same validated API through the barrel', () => {
    const envelope = z.strictObject(barrel.recordBaseShape);
    const result = envelope.safeParse({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      schemaVersion: 1,
      createdAt: '2026-12-06T05:30:00.000Z',
      updatedAt: '2026-12-06T05:30:00.000Z',
      deletedAt: null,
    });
    expect(result.success).toBe(true);
    expect(barrel.isUlid('01ARZ3NDEKTSV4RRFFQ69G5FAV')).toBe(true);
    expect(barrel.safeTextSchema(10).safeParse('hello\u0000').data).toBe('hello');
    expect(barrel.weekdaySchema.safeParse('mon').success).toBe(true);
  });
});
