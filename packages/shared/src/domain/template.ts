import { z } from 'zod';

import { weekdaySchema } from '../primitives';

/**
 * The declarative plan template document (build plan §4.1, §4.2; DR-17, DR-18).
 *
 * A template is a **document**, not a stored record (DR-18): it keeps `schemaVersion: 1` and a
 * slug `id` (`marathon-2day-v1`) and carries no `createdAt`/`updatedAt`/`deletedAt`. Phase 4
 * wraps it in its own record when it stores one.
 *
 * Validation here is **structural only** (REQ-F05-3): pace tokens, `distanceKm` tokens (`fill`,
 * `progress`, `progress-<N>`), expression strings (`"max(longestRecentRunKm + 1, 10)"`),
 * fraction sums, `phase` cross-references and the 256 KB file limit belong to the Phase 4
 * `parseTemplate` card. Every string in this document is plain data: nothing here parses,
 * interprets, constructs or runs it.
 */

/** Version of the template document format this schema accepts. */
export const TEMPLATE_SCHEMA_VERSION = 1;

/** Longest template slug id accepted (`marathon-2day-v1`). */
const MAX_TEMPLATE_ID_LENGTH = 100;

/** Longest template name, author and test label accepted. */
const MAX_NAME_LENGTH = 200;
const MAX_AUTHOR_LENGTH = 200;
const MAX_LABEL_LENGTH = 200;

/** Longest phase name, session kind, segment type and token string accepted. */
const MAX_NAME_TOKEN_LENGTH = 50;

/** Longest session id accepted. */
const MAX_SESSION_ID_LENGTH = 100;

/** Longest expression string accepted (`startKm` in its string form). */
const MAX_EXPRESSION_LENGTH = 500;

/** Longest distance accepted, in meters (200 km). Rejects nonsense, not plausibility. */
const MAX_DISTANCE_M = 200_000;

/** Longest distance accepted, in kilometers (200 km); the §4.1 km fields share this ceiling. */
const MAX_KM = 200;

const MIN_RUNS_PER_WEEK = 1;
const MAX_RUNS_PER_WEEK = 14;

const MIN_WEEKS = 1;
const MAX_WEEKS = 104;

const MAX_PHASES = 20;
const MAX_SESSIONS = 500;
const MAX_SEGMENTS = 50;
const MAX_TESTS = 20;
const MAX_STRENGTH_DAYS = 7;

const MAX_WEEKLY_INCREASE_PCT = 100;
const MAX_RECOVERY_WEEK_EVERY = 12;
const MAX_TAPER_WEEKS = 16;

/** Highest interval or stride repetition count accepted. */
const MAX_COUNT = 100;

/** Longest stride or interval duration accepted, in seconds. */
const MAX_SECONDS = 3_600;

/**
 * A distance in kilometers: a number up to 200 km, or the token string the generator resolves
 * (`fill`, `progress`, `progress-8`). The token grammar is Phase 4's job; this is a shape check.
 */
const distanceKmSchema = z.union([
  z.number().gt(0).lte(MAX_KM),
  z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
]);

/**
 * A starting distance: a number up to 200 km or an expression string kept verbatim, for example
 * `"max(longestRecentRunKm + 1, 10)"`. Never interpreted here (REQ-F05-3).
 */
const startKmSchema = z.union([
  z.number().gt(0).lte(MAX_KM),
  z.string().min(1).max(MAX_EXPRESSION_LENGTH),
]);

/** A progression target in kilometers. */
const peakKmSchema = z.number().gt(0).lte(MAX_KM);

/** A per-week progression step in kilometers; 0 means the value holds. */
const stepKmSchema = z.number().gte(0).lte(MAX_KM);

/** Long-run progression: the §4.1 example gives an explicit step. */
const longProgressionSchema = z.strictObject({
  startKm: startKmSchema,
  peakKm: peakKmSchema,
  stepKm: stepKmSchema,
});

/** Quality-run progression: the §4.1 example omits `stepKm`, so it is optional. */
const qualityProgressionSchema = z.strictObject({
  startKm: startKmSchema,
  peakKm: peakKmSchema,
  stepKm: stepKmSchema.optional(),
});

/** One segment of a template session: type plus the optional distance, pace, reps and duration. */
const templateSegmentSchema = z.strictObject({
  type: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
  distanceKm: distanceKmSchema.optional(),
  pace: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH).optional(),
  count: z.number().int().gte(1).lte(MAX_COUNT).optional(),
  seconds: z.number().int().gte(1).lte(MAX_SECONDS).optional(),
});

/** The two run slots a template may declare (strength days come from `weekPattern.strength`). */
const templateSessionSlotSchema = z.enum(['quality', 'long']);

/** One template session: id, phase name, slot, kind and at least one segment. */
const templateSessionSchema = z.strictObject({
  id: z.string().min(1).max(MAX_SESSION_ID_LENGTH),
  phase: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
  slot: templateSessionSlotSchema,
  kind: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
  segments: z.array(templateSegmentSchema).min(1).max(MAX_SEGMENTS),
});

/** A race or time-trial test placed by week number or by an in-plan fraction string. */
const templateTestSchema = z.strictObject({
  week: z.union([
    z.number().int().gte(MIN_WEEKS).lte(MAX_WEEKS),
    z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
  ]),
  kind: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
  distance_m: z.number().gt(0).lte(MAX_DISTANCE_M),
  label: z.string().min(1).max(MAX_LABEL_LENGTH),
});

/** True when no weekday repeats in the strength day list. */
function hasNoDuplicateDays(days: readonly string[]): boolean {
  return new Set(days).size === days.length;
}

/** Which weekday carries each session type; strength may sit on zero to seven days. */
const weekPatternSchema = z.strictObject({
  quality: weekdaySchema,
  long: weekdaySchema,
  strength: z
    .array(weekdaySchema)
    .max(MAX_STRENGTH_DAYS)
    .refine(hasNoDuplicateDays, 'strength weekdays must not contain duplicates'),
});

/**
 * The template document (REQ-F05-1, REQ-F05-2), strict at every level: an unknown key is
 * rejected at the root, in `target`, `weeks`, `constraints`, `weekPattern`, a phase, a
 * progression, a session, a segment and a test.
 */
export const templateSchema = z.strictObject({
  schemaVersion: z.literal(TEMPLATE_SCHEMA_VERSION),
  id: z.string().min(1).max(MAX_TEMPLATE_ID_LENGTH),
  name: z.string().min(1).max(MAX_NAME_LENGTH),
  author: z.string().min(1).max(MAX_AUTHOR_LENGTH).optional(),
  target: z.strictObject({
    distance_m: z.number().gt(0).lte(MAX_DISTANCE_M),
  }),
  runsPerWeek: z.number().int().gte(MIN_RUNS_PER_WEEK).lte(MAX_RUNS_PER_WEEK),
  weeks: z.strictObject({
    min: z.number().int().gte(MIN_WEEKS).lte(MAX_WEEKS),
    ideal: z.number().int().gte(MIN_WEEKS).lte(MAX_WEEKS),
    max: z.number().int().gte(MIN_WEEKS).lte(MAX_WEEKS),
  }),
  constraints: z.strictObject({
    maxWeeklyIncreasePct: z.number().gte(0).lte(MAX_WEEKLY_INCREASE_PCT),
    allowLongRunShareAbove: z.number().gte(0).lte(1),
    recoveryWeekEvery: z.number().int().gte(1).lte(MAX_RECOVERY_WEEK_EVERY),
    recoveryWeekFactor: z.number().gte(0).lte(1),
    maxLongRunKm: z.number().gte(0).lte(MAX_KM),
    taperWeeks: z.number().int().gte(0).lte(MAX_TAPER_WEEKS),
  }),
  weekPattern: weekPatternSchema,
  phases: z
    .array(
      z.strictObject({
        name: z.string().min(1).max(MAX_NAME_TOKEN_LENGTH),
        fraction: z.number().gte(0).lte(1),
      }),
    )
    .min(1)
    .max(MAX_PHASES),
  progression: z.strictObject({
    long: longProgressionSchema,
    quality: qualityProgressionSchema,
  }),
  sessions: z.array(templateSessionSchema).min(1).max(MAX_SESSIONS),
  tests: z.array(templateTestSchema).max(MAX_TESTS).optional(),
});

/** A validated template document. */
export type Template = z.infer<typeof templateSchema>;
