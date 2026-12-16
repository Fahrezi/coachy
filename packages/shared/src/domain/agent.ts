import { z } from 'zod';

import { localDateSchema, weekdaySchema } from '../primitives';
import { safeTextSchema } from '../text';
import { adjustmentParamsSchema, adjustmentTypeSchema } from './adjustment';
import { goalSchema } from './goal';
import { fitnessProfileSchema, injuryHistorySchema } from './profile';

/**
 * The two AI payloads of the coach: the compact training snapshot the AI may receive (§5.3)
 * and the strict JSON it must return (§5.4). Both are **documents**, not stored records — they
 * carry a `snapshotVersion`/`schemaVersion` and no record envelope (DR-17).
 *
 * Every AI-facing string is untrusted input on the way in and on the way out: bounded,
 * control-character-stripped, HTML kept as plain text. Prompt-injection-looking text is data
 * here — nothing in this module executes, escapes, logs or transmits it, and the guardrails
 * ("AI never proposes harder training") are `validateAgentOutput` logic (Phases 8/18-21),
 * not schema rules.
 *
 * Field lists follow §5.3/§5.4 exactly where the spec prints a key; the pieces the spec elides
 * (`currentWeek.sessions`, the `confidence` enum, reusing the §5.4 proposal shape inside the
 * snapshot, the array ceilings) are the recorded PM defaults of DR-18.
 */

/** Longest session kind accepted (same bound as `PlannedSession.kind`, F05). */
const MAX_KIND_LENGTH = 50;

/** Most sessions one snapshot week may carry (the F05 plan-week ceiling). */
const MAX_SESSIONS_PER_WEEK = 14;

/** Most completed/carried weeks a snapshot may summarize (§5.3 `last4Weeks`). */
const MAX_LAST4_WEEKS = 12;

/** Most engine advice lines a snapshot may carry (DR-18). */
const MAX_ENGINE_ADVICE = 20;

/** Most engine proposals a snapshot may carry (DR-18). */
const MAX_ENGINE_PROPOSALS = 10;

/** Most observations the AI may return (§5.4). */
const MAX_OBSERVATIONS = 5;

/** Most recommendations the AI may return (DR-18 ceiling for §5.4's list). */
const MAX_RECOMMENDATIONS = 5;

/** Most proposals the AI may return (DR-18 ceiling for §5.4's list). */
const MAX_OUTPUT_PROPOSALS = 5;

/** Most questions the AI may ask the user (§5.4). */
const MAX_QUESTIONS = 2;

/** Most safety flags the AI may raise (the four §5.4 areas, each at most once). */
const MAX_SAFETY_FLAGS = 4;

/** Largest planned or completed distance accepted, in meters (the F05 session ceiling). */
const MAX_PLANNED_DISTANCE_M = 200_000;

/** Largest weekly volume accepted, in kilometers. */
const MAX_PLANNED_KM = 500;

/** Largest run distance accepted for the last activity, in kilometers (the F04 ceiling). */
const MAX_ACTIVITY_KM = 500;

/** Highest week number accepted (two years of weeks). */
const MAX_WEEK_NO = 104;

/** Highest VDOT accepted; the scale tops out around 85 for world-class runners. */
const MAX_VDOT = 100;

/** Heart-rate sanity bounds for the last activity, in beats per minute (as in F04). */
const MIN_HR = 25;
const MAX_HR = 250;

/** Largest weekly volume increase the engine may allow, in percent. */
const MAX_WEEKLY_INCREASE_PCT = 100;

/** Longest engine advice rule id accepted. */
const MAX_RULE_ID_LENGTH = 20;

/** Longest engine advice message accepted, in characters. */
const MAX_ENGINE_MESSAGE_LENGTH = 400;

/** Longest untrusted user note copied into the snapshot, in characters (§5.3 truncation bound). */
const MAX_USER_NOTE_LENGTH = 200;

/** Longest summary, observation, recommendation, basis and question accepted (§5.4). */
const MAX_OUTPUT_TEXT_LENGTH = 400;

/** Longest proposal reason accepted, in characters (§5.4 `reason` bound). */
const MAX_REASON_LENGTH = 400;

/**
 * The three session slots a snapshot week may list. `domain/plan.ts` keeps the same three names
 * in a module-private schema; a shared export is not available (the barrel is an exact pin), so
 * the literal is repeated here rather than widening the public surface.
 */
const snapshotSlotSchema = z.enum(['quality', 'long', 'strength']);

/** The four plan phases (Review §6.2 names them; `domain/plan.ts` keeps its copy private). */
const snapshotPhaseSchema = z.enum(['base', 'build', 'peak', 'taper']);

/** How much the plan may trust the VDOT input (§3.2: `'stale'` when the source is old). */
const fitnessConfidenceSchema = z.enum(['measured', 'stale']);

/** The three §3.3 feasibility labels. */
const goalFeasibilitySchema = z.enum(['realistic', 'ambitious', 'unlikely']);

/** The four §5.4 safety areas the AI must report on. */
const safetyFlagSchema = z.enum(['pain', 'overreaching', 'data_conflict', 'goal_unrealistic']);

/** Where a recommendation sits in the AI's own priority order (§5.4). */
const recommendationPrioritySchema = z.enum(['high', 'medium', 'low']);

/** How loudly an engine advice line speaks. */
const engineAdviceSeveritySchema = z.enum(['info', 'warn', 'alert']);

/**
 * One compact session of the current week (REQ-F06-5): the piece §5.3 elides, fixed by DR-18 as
 * `{ day, date, slot, kind, plannedDistanceM, done }`.
 */
export const agentSnapshotSessionSchema = z.strictObject({
  day: weekdaySchema,
  date: localDateSchema,
  slot: snapshotSlotSchema,
  kind: z.string().min(1).max(MAX_KIND_LENGTH),
  plannedDistanceM: z.number().gte(0).lte(MAX_PLANNED_DISTANCE_M),
  done: z.boolean(),
});

/** A validated compact snapshot session. */
export type AgentSnapshotSession = z.infer<typeof agentSnapshotSessionSchema>;

/**
 * One proposal inside the snapshot's engine block and one proposal returned by the AI
 * (REQ-F06-6): the §5.4 `{ type, params, reason }` shape, defined once and reused by both.
 */
export const proposedAdjustmentSchema = z.strictObject({
  type: adjustmentTypeSchema,
  params: adjustmentParamsSchema,
  reason: safeTextSchema(MAX_REASON_LENGTH),
});

/** A validated proposed adjustment. */
export type ProposedAdjustment = z.infer<typeof proposedAdjustmentSchema>;

/** One engine advice line copied into the snapshot (§5.3 `engine.advice`). */
const engineAdviceSchema = z.strictObject({
  ruleId: z.string().min(1).max(MAX_RULE_ID_LENGTH),
  severity: engineAdviceSeveritySchema,
  message: safeTextSchema(MAX_ENGINE_MESSAGE_LENGTH),
});

/** The athlete block of the snapshot: the profile facts the AI is allowed to see (§5.3). */
const snapshotAthleteSchema = z.strictObject({
  experienceMonths: fitnessProfileSchema.shape.experienceMonths,
  injuryHistory: injuryHistorySchema,
  runsPerWeek: fitnessProfileSchema.shape.runsPerWeek,
});

/** The goal block of the snapshot: distance, target time, race date and weeks left (§5.3). */
const snapshotGoalSchema = z.strictObject({
  distance_m: goalSchema.shape.distance_m,
  time_s: goalSchema.shape.time_s,
  raceDate: goalSchema.shape.raceDate,
  weeksLeft: z.number().int().gte(0).lte(MAX_WEEK_NO),
});

/** The fitness block of the snapshot: VDOT, its confidence, goal VDOT and feasibility (§5.3). */
const snapshotFitnessSchema = z.strictObject({
  vdot: z.number().gt(0).lte(MAX_VDOT),
  confidence: fitnessConfidenceSchema,
  goalVdot: z.number().gt(0).lte(MAX_VDOT),
  neededRatePerWeek: z.number(),
  feasibility: goalFeasibilitySchema,
  easyPaceRange_s_per_km: z.tuple([z.number().gte(0), z.number().gte(0)]),
});

/** The week in progress: volume planned vs done and the compact session list (§5.3). */
const snapshotCurrentWeekSchema = z.strictObject({
  weekNo: z.number().int().gte(1).lte(MAX_WEEK_NO),
  phase: snapshotPhaseSchema,
  plannedKm: z.number().gte(0).lte(MAX_PLANNED_KM),
  doneKm: z.number().gte(0).lte(MAX_PLANNED_KM),
  sessions: z.array(agentSnapshotSessionSchema).max(MAX_SESSIONS_PER_WEEK),
});

/** One summarized week of the recent past (§5.3 `last4Weeks`). */
const snapshotWeekSummarySchema = z.strictObject({
  weekNo: z.number().int().gte(1).lte(MAX_WEEK_NO),
  plannedKm: z.number().gte(0).lte(MAX_PLANNED_KM),
  doneKm: z.number().gte(0).lte(MAX_PLANNED_KM),
  avgRpe: z.number().int().gte(1).lte(10).nullable(),
  missed: z.number().int().gte(0),
});

/** The last completed run: planned vs actual, effort, pain flag and the user's own note. */
const snapshotLastActivitySchema = z.strictObject({
  kind: z.string().min(1).max(MAX_KIND_LENGTH),
  plannedKm: z.number().gte(0).lte(MAX_ACTIVITY_KM),
  actualKm: z.number().gte(0).lte(MAX_ACTIVITY_KM),
  avgPace_s_per_km: z.number().gte(0),
  avgHr: z.number().int().gte(MIN_HR).lte(MAX_HR).nullable(),
  rpe: z.number().int().gte(1).lte(10).nullable(),
  painFlag: z.boolean(),
  userNote: safeTextSchema(MAX_USER_NOTE_LENGTH).nullable(),
});

/** The engine's own findings, handed to the AI as context (§5.3 `engine`). */
const snapshotEngineSchema = z.strictObject({
  advice: z.array(engineAdviceSchema).max(MAX_ENGINE_ADVICE),
  proposedAdjustments: z.array(proposedAdjustmentSchema).max(MAX_ENGINE_PROPOSALS),
});

/** What the AI is allowed to propose (§5.3 `limits`). */
const snapshotLimitsSchema = z.strictObject({
  maxWeeklyIncreasePct: z.number().gte(0).lte(MAX_WEEKLY_INCREASE_PCT),
  allowedAdjustmentTypes: z.array(adjustmentTypeSchema).max(4),
});

/**
 * The training snapshot the AI may receive (REQ-F06-4): §5.3's compact JSON as a strict
 * document with `snapshotVersion: 1` and no record envelope.
 */
export const agentSnapshotSchema = z.strictObject({
  snapshotVersion: z.literal(1),
  asOf: localDateSchema,
  athlete: snapshotAthleteSchema,
  goal: snapshotGoalSchema,
  fitness: snapshotFitnessSchema,
  currentWeek: snapshotCurrentWeekSchema,
  last4Weeks: z.array(snapshotWeekSummarySchema).max(MAX_LAST4_WEEKS),
  lastActivity: snapshotLastActivitySchema.nullable(),
  engine: snapshotEngineSchema,
  limits: snapshotLimitsSchema,
});

/** A validated training snapshot. */
export type AgentSnapshot = z.infer<typeof agentSnapshotSchema>;

/** One recommendation the AI returns (§5.4 `recommendations[]`). */
const recommendationSchema = z.strictObject({
  text: safeTextSchema(MAX_OUTPUT_TEXT_LENGTH),
  priority: recommendationPrioritySchema,
  basis: safeTextSchema(MAX_OUTPUT_TEXT_LENGTH),
});

/**
 * The strict JSON the AI must return (REQ-F06-7): §5.4 plus a **required** `schemaVersion: 1`
 * (DR-18 — the Phase 1 prompt says every schema carries it; Phase 21 must state the field in
 * the system prompt).
 *
 * `safetyFlags` rejects duplicates so one area cannot be reported twice, and the whole document
 * rejects any envelope key: an `AgentOutput` is never stored as a record.
 */
export const agentOutputSchema = z.strictObject({
  schemaVersion: z.literal(1),
  summary: safeTextSchema(MAX_OUTPUT_TEXT_LENGTH),
  observations: z.array(safeTextSchema(MAX_OUTPUT_TEXT_LENGTH)).max(MAX_OBSERVATIONS),
  recommendations: z.array(recommendationSchema).max(MAX_RECOMMENDATIONS),
  proposedAdjustments: z.array(proposedAdjustmentSchema).max(MAX_OUTPUT_PROPOSALS),
  questionsForUser: z.array(safeTextSchema(MAX_OUTPUT_TEXT_LENGTH)).max(MAX_QUESTIONS),
  safetyFlags: z
    .array(safetyFlagSchema)
    .max(MAX_SAFETY_FLAGS)
    .refine((flags) => new Set(flags).size === flags.length, {
      message: 'Expected each safety flag at most once',
    }),
});

/** A validated agent output document. */
export type AgentOutput = z.infer<typeof agentOutputSchema>;
