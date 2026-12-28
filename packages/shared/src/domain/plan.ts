import { z } from 'zod';

import { localDateSchema, weekdaySchema } from '../primitives';
import { recordBaseShape } from '../records';
import { ulidSchema } from '../ulid';
import { strengthTemplateSchema } from './strength';

/**
 * The generated plan, its weeks and the planned session every later feature points at
 * (build plan §4.2, Phase 1 prompt; Review §4, §6.2; DR-17, DR-18).
 *
 * `PlannedSession.id` is a ULID so `Activity.plannedSessionId` (F04), `RunReview` (F09),
 * adjustment targets (F06) and calendar event ids (Phase 10) can reference it. Session status
 * (`done`/`partial`/`missed`) is **not** stored here — it is derived from activities (Phase
 * 6/8) — and planner warnings (compressed plan, stale fitness, long-run share, volume ramp)
 * are returned by `generatePlan`, not stored in a `Plan`.
 *
 * The strength template set stays defined once, in `domain/strength.ts`; this module imports
 * `strengthTemplateSchema` and never repeats the `'A' | 'B' | 'C'` literals.
 */

/** Highest week number a plan may carry (two years of weeks). */
const MAX_WEEK_NO = 104;

/** Most weeks one plan may hold. */
const MAX_WEEKS = 104;

/** Most target paces one planned session may list. */
const MAX_TARGETS = 10;

/** Longest target pace label accepted. */
const MAX_TARGET_LABEL_LENGTH = 50;

/** Fastest and slowest pace accepted, in seconds per kilometer (1:00 to 60:00). */
const MAX_PACE_SEC_PER_KM = 3_600;

/** Longest session kind and template session id accepted. */
const MAX_KIND_LENGTH = 50;
const MAX_TEMPLATE_SESSION_ID_LENGTH = 100;

/** Longest session title accepted (the "Review: <session title>" card). */
const MAX_TITLE_LENGTH = 200;

/** Longest planned distance accepted, in meters (200 km). Rejects nonsense, not plausibility. */
const MAX_PLANNED_DISTANCE_M = 200_000;

/** Most sessions one week may hold (a two-a-day 14-session week is the ceiling). */
const MAX_SESSIONS_PER_WEEK = 14;

/** Largest planned weekly volume accepted, in kilometers. */
const MAX_PLANNED_KM = 500;

/** Most manually edited session ids recorded on one plan (two years at 14 sessions/week). */
const MAX_EDITED_SESSION_IDS = 1_456;

/** Longest template id and input hash accepted. */
const MAX_TEMPLATE_ID_LENGTH = 100;
const MAX_INPUT_HASH_LENGTH = 128;

/** One target pace shown on the plan card and the session description. */
export const plannedTargetSchema = z.strictObject({
  label: z.string().min(1).max(MAX_TARGET_LABEL_LENGTH),
  paceSecPerKm: z.number().int().gte(1).lte(MAX_PACE_SEC_PER_KM).nullable(),
});

/** A validated target pace. */
export type PlannedTarget = z.infer<typeof plannedTargetSchema>;

/** The three session slots a plan may place on a day. */
const plannedSessionSlotSchema = z.enum(['quality', 'long', 'strength']);

/** The four phase names the rule engine uses (Review §6.2). */
const planWeekPhaseSchema = z.enum(['base', 'build', 'peak', 'taper']);

/**
 * One session of the plan (REQ-F05-4, REQ-F05-7), strict and without a record envelope:
 * `id` is a ULID because other records point at it, but the session carries no timestamps.
 *
 * Cross-field rule: `strengthTemplate` is non-null exactly when `slot === 'strength'`; both
 * directions report on the `strengthTemplate` path.
 */
export const plannedSessionSchema = z
  .strictObject({
    id: ulidSchema,
    weekNo: z.number().int().gte(1).lte(MAX_WEEK_NO),
    day: weekdaySchema,
    date: localDateSchema,
    slot: plannedSessionSlotSchema,
    kind: z.string().min(1).max(MAX_KIND_LENGTH),
    title: z.string().min(1).max(MAX_TITLE_LENGTH),
    plannedDistanceM: z.number().gte(0).lte(MAX_PLANNED_DISTANCE_M),
    targets: z.array(plannedTargetSchema).max(MAX_TARGETS),
    strengthTemplate: strengthTemplateSchema.nullable(),
    templateSessionId: z.string().min(1).max(MAX_TEMPLATE_SESSION_ID_LENGTH).nullable(),
  })
  .superRefine((session, ctx) => {
    if (session.slot === 'strength' && session.strengthTemplate === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['strengthTemplate'],
        message: 'strengthTemplate must be A, B or C when slot is strength',
      });
    }

    if (session.slot !== 'strength' && session.strengthTemplate !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['strengthTemplate'],
        message: 'strengthTemplate must be null unless slot is strength',
      });
    }
  });

/** A validated planned session. */
export type PlannedSession = z.infer<typeof plannedSessionSchema>;

/** One week of the plan (REQ-F05-5): phase, start date, planned volume and its sessions. */
export const planWeekSchema = z.strictObject({
  weekNo: z.number().int().gte(1).lte(MAX_WEEK_NO),
  phase: planWeekPhaseSchema,
  startDate: localDateSchema,
  plannedKm: z.number().gte(0).lte(MAX_PLANNED_KM),
  isRecovery: z.boolean(),
  sessions: z.array(plannedSessionSchema).min(1).max(MAX_SESSIONS_PER_WEEK),
});

/** A validated plan week. */
export type PlanWeek = z.infer<typeof planWeekSchema>;

/**
 * The generated plan record (REQ-F05-6): the F01 record envelope plus `templateId`, `version`,
 * `inputHash` and the weeks. Session status and planner warnings are deliberately absent.
 */
export const planSchema = z.strictObject({
  ...recordBaseShape,
  templateId: z.string().min(1).max(MAX_TEMPLATE_ID_LENGTH),
  version: z.number().int().gte(1),
  inputHash: z.string().min(1).max(MAX_INPUT_HASH_LENGTH),
  weeks: z.array(planWeekSchema).min(1).max(MAX_WEEKS),
  /** Optional marker for sessions manually edited by the owner (survives regeneration). */
  editedSessionIds: z.array(ulidSchema).max(MAX_EDITED_SESSION_IDS).optional(),
});

/** A validated plan record. */
export type Plan = z.infer<typeof planSchema>;
