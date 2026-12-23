import { z } from 'zod';

import { isoDateTimeSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { safeTextSchema } from '../text';
import { ulidSchema } from '../ulid';

/**
 * A proposed plan change — a draft the user accepts or rejects (build plan §5.4, Phase 8
 * "evaluate(newActivity, context) -> { advice[], adjustments[] }"; DR-17, DR-18).
 *
 * The twelve adjustment types: the four v2 §5.4 types plus the eight Review §6.2 and Addendum 11C
 * types added with Phase 8 (7D, DR-02, DR-97). The existing four stay unchanged; an unknown id
 * (including the Addendum's `adjust_pace_slower`, which maps to `adjust_pace` at the engine
 * boundary, and the no-op `keep`) is rejected.
 *
 * `params` is deliberately flat: at most 20 keys, each key 1-50 characters, each value a string
 * (≤ 200 characters), a number, a boolean or `null`. Nested objects and arrays are rejected so a
 * diff/undo view can render every value without recursing into untrusted structure.
 */

/** Most keys one `params` record may carry. */
const MAX_PARAMS_KEYS = 20;

/** Shortest and longest `params` key accepted. */
const MAX_PARAM_KEY_LENGTH = 50;

/** Longest string value accepted inside `params`. */
const MAX_PARAM_STRING_LENGTH = 200;

/** Longest adjustment reason accepted, in characters (§5.4 `reason` bound). */
const MAX_REASON_LENGTH = 400;

/** Longest rule id accepted; engine rule ids are short (`R09`, `R15`). */
const MAX_RULE_ID_LENGTH = 20;

/** Highest week number an adjustment may target (two years of weeks, as for a plan). */
const MAX_WEEK_NO = 104;

/**
 * The twelve adjustment types: the four v2 §5.4 types followed by the eight Phase 8 Review
 * §6.2 / Addendum 11C types (DR-02, DR-18, DR-97).
 */
export const adjustmentTypeSchema = z.enum([
  'repeat_week',
  'adjust_pace',
  'swap_days',
  'reduce_volume',
  'swap_quality_for_easy',
  'add_rest_day',
  'extend_recovery',
  'strength_increase_weight',
  'strength_add_set',
  'strength_hold',
  'strength_reduce',
  'strength_move_earlier',
]);

/** One of the twelve adjustment types. */
export type AdjustmentType = z.infer<typeof adjustmentTypeSchema>;

/** A flat `params` value: string, number, boolean or null — never an object or an array. */
const adjustmentParamValueSchema = z.union([
  z.string().max(MAX_PARAM_STRING_LENGTH),
  z.number(),
  z.boolean(),
  z.null(),
]);

/**
 * The flat `params` record of an adjustment (REQ-F06-2): at most 20 keys, keys 1-50 characters,
 * values string (≤ 200) / number / boolean / null.
 */
export const adjustmentParamsSchema: z.ZodType<Record<string, string | number | boolean | null>> = z
  .record(z.string().min(1).max(MAX_PARAM_KEY_LENGTH), adjustmentParamValueSchema)
  .refine((params) => Object.keys(params).length <= MAX_PARAMS_KEYS, {
    message: `Expected at most ${MAX_PARAMS_KEYS} params keys`,
  });

/** The two producers of an adjustment: the rule engine or the AI coach. */
const adjustmentSourceSchema = z.enum(['engine', 'ai']);

/** Where an adjustment sits in the accept/reject flow (Phase 8 applies accepted ones only). */
const adjustmentStatusSchema = z.enum(['proposed', 'accepted', 'rejected']);

/**
 * An adjustment record: the F01 envelope plus type, flat params, reason, source, rule id,
 * status and the optional targets (`targetWeekNo`, `targetSessionId`) and `appliedAt`.
 *
 * Cross-field rule (REQ-F06-3): `source: 'engine'` requires a rule id, `source: 'ai'` requires
 * `null`; both directions report on the `ruleId` path. The schema is a contract only — the
 * guardrails ("never harder after pain") are `validateAdjustment` logic (Phase 8/21).
 */
export const adjustmentSchema = z
  .strictObject({
    ...recordBaseShape,
    type: adjustmentTypeSchema,
    params: adjustmentParamsSchema,
    reason: safeTextSchema(MAX_REASON_LENGTH),
    source: adjustmentSourceSchema,
    ruleId: z.string().min(1).max(MAX_RULE_ID_LENGTH).nullable(),
    status: adjustmentStatusSchema,
    targetWeekNo: z.number().int().gte(1).lte(MAX_WEEK_NO).nullable(),
    targetSessionId: ulidSchema.nullable(),
    appliedAt: isoDateTimeSchema.nullable(),
  })
  .superRefine((adjustment, ctx) => {
    if (adjustment.source === 'engine' && adjustment.ruleId === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['ruleId'],
        message: 'ruleId is required when source is engine',
      });
    }

    if (adjustment.source === 'ai' && adjustment.ruleId !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['ruleId'],
        message: 'ruleId must be null when source is ai',
      });
    }
  });

/** A validated adjustment record. */
export type Adjustment = z.infer<typeof adjustmentSchema>;
