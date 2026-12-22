import { activityLapSchema, isoDateTimeSchema, type ActivityLap } from '@coach/shared';
import { z } from 'zod';

import { ImportError } from './errors';
import {
  MAX_CADENCE,
  MAX_DISTANCE_M,
  MAX_DURATION_S,
  MAX_ELEVATION_GAIN_M,
  MAX_HR,
  MAX_LAPS,
  MIN_HR,
} from './limits';

/**
 * The parsed-activity contract (Phase 06 interface contract, REQ-F02-2, REQ-F02-7).
 *
 * A `ParsedActivity` is what a file *says happened*, already normalised to the app's units
 * (meters, seconds, steps per minute) and rounded once, deterministically. It is not an `Activity`
 * record: there is no id, clock, `localDate`, note or planned-session link, so a parsed file can
 * never choose its own identity. The draft/write path (F01) decides those.
 */

/** The three file formats this layer reads (Strava is out of scope, roadmap Phase 15). */
export type ImportFormat = 'fit' | 'gpx' | 'tcx';

/** Which path produced the laps: device laps, the 1 km fallback, or none (REQ-F02-6). */
export type SplitSource = 'laps' | 'auto-1km' | 'none';

export interface ParsedActivity {
  source: ImportFormat;
  /** UTC ISO-8601 instant with milliseconds and a `Z` suffix. */
  startTime: string;
  /** Whole meters, `1..500 000`. */
  distanceM: number;
  /** Whole seconds, `0..604 800`. */
  movingTimeS: number;
  /** Whole seconds, `0..604 800`, or `null` when the file does not report it. */
  elapsedTimeS: number | null;
  avgHr: number | null;
  maxHr: number | null;
  /** Steps per minute, never a doubled bike cadence (DR-75 item 8). */
  cadence: number | null;
  elevationGainM: number | null;
  laps: ActivityLap[];
  splitSource: SplitSource;
}

/** The stored instant form: exactly three millisecond digits and a `Z` (REQ-F02-7). */
const ISO_INSTANT_WITH_MILLIS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const INSTANT_MESSAGE = 'Expected a UTC ISO-8601 instant with milliseconds and a Z suffix';

/** Whole-second duration, shared by `movingTimeS` and `elapsedTimeS`. */
const durationSchema = z.number().int().gte(0).lte(MAX_DURATION_S);

/** Whole-metre distance: a run of zero meters is not an activity, so the lower bound is `1`. */
const distanceSchema = z.number().int().gte(1).lte(MAX_DISTANCE_M);

/** A heart rate measurement must be inside the shared `Activity` band when it is present. */
const heartRateSchema = z.number().int().gte(MIN_HR).lte(MAX_HR).nullable();

/**
 * The strict output schema: unknown keys are rejected, every number is a whole unit and every
 * measurement is inside the shared `Activity` bounds (REQ-F02-8). The laps reuse the shared
 * `activityLapSchema`, so a parsed lap is always a storable lap.
 */
export const parsedActivitySchema: z.ZodType<ParsedActivity> = z.strictObject({
  source: z.enum(['fit', 'gpx', 'tcx']),
  startTime: isoDateTimeSchema.regex(ISO_INSTANT_WITH_MILLIS, INSTANT_MESSAGE),
  distanceM: distanceSchema,
  movingTimeS: durationSchema,
  elapsedTimeS: durationSchema.nullable(),
  avgHr: heartRateSchema,
  maxHr: heartRateSchema,
  cadence: z.number().int().gte(0).lte(MAX_CADENCE).nullable(),
  elevationGainM: z.number().int().gte(0).lte(MAX_ELEVATION_GAIN_M).nullable(),
  laps: z.array(activityLapSchema).max(MAX_LAPS),
  splitSource: z.enum(['laps', 'auto-1km', 'none']),
});

/**
 * Validate a freshly built result against the strict schema, converting a schema rejection into
 * `ImportError('corrupt')`. This is where the fail-closed bounds bite: a distance of 0 or 500 001 m,
 * a heart rate of 300, a cadence of 400 or an elevation gain of 10 001 m never leaves the parse
 * layer as a value (REQ-F02-8, AC-F02-9).
 */
export function validateParsedActivity(input: unknown): ParsedActivity {
  try {
    return parsedActivitySchema.parse(input);
  } catch {
    throw new ImportError('corrupt');
  }
}
