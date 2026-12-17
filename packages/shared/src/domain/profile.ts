import { z } from 'zod';

import { localDateSchema, weekdaySchema } from '../primitives';
import { recordBaseShape } from '../records';

/**
 * The fitness profile record and its race results (build plan §3.1, Appendix A; DR-17, DR-18).
 *
 * Keys the spec prints in its JSON examples keep the spec's spelling
 * (`results[].{distance_m,time_s,date,allOut}`); everything the spec does not name is camelCase.
 * Units are meters, seconds and kilometers — no derived value (VDOT, paces) lives here.
 */

/** Longest race distance accepted, in meters (200 km). Rejects nonsense, not plausibility. */
const MAX_DISTANCE_M = 200_000;

/** Longest race time accepted, in seconds (7 days). */
const MAX_TIME_S = 604_800;

/** Most race results a profile may carry. */
const MAX_RESULTS = 50;

/** Most weekdays a run-day or strength-day list may carry (one per day of the week). */
const MAX_WEEKDAYS = 7;

export const runResultSchema = z.strictObject({
  distance_m: z.number().gt(0).lte(MAX_DISTANCE_M),
  time_s: z.number().int().gt(0).lte(MAX_TIME_S),
  date: localDateSchema,
  allOut: z.boolean(),
});

export type RunResult = z.infer<typeof runResultSchema>;

/**
 * The single definition of the injury-history enum (DR-17); the agent snapshot schema reuses it
 * instead of repeating the literals.
 */
export const injuryHistorySchema = z.enum(['none', 'minor', 'recurring']);

/** A weekday list without repeats: at most seven entries, each weekday at most once. */
const weekdayListSchema = z
  .array(weekdaySchema)
  .max(MAX_WEEKDAYS)
  .refine((days) => new Set(days).size === days.length, {
    message: 'Expected each weekday at most once',
  });

export const fitnessProfileSchema = z.strictObject({
  ...recordBaseShape,
  results: z.array(runResultSchema).max(MAX_RESULTS),
  longestRecentRunKm: z.number().gte(0).lte(200),
  avgWeeklyKm4w: z.number().gte(0).lte(500),
  runsPerWeek: z.number().int().gte(0).lte(7),
  runDays: weekdayListSchema,
  strengthDays: weekdayListSchema,
  experienceMonths: z.number().gte(0).lte(1200),
  injuryHistory: injuryHistorySchema,
  restingHr: z.number().int().gte(25).lte(120).optional(),
  maxHr: z.number().int().gte(60).lte(250).optional(),
  age: z.number().int().gte(5).lte(120).optional(),
});

export type FitnessProfile = z.infer<typeof fitnessProfileSchema>;
