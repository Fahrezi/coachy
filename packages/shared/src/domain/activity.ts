import { z } from 'zod';

import { isoDateTimeSchema, localDateSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { safeTextSchema } from '../text';
import { ulidSchema } from '../ulid';

/**
 * A run activity and its laps — the "what actually happened" record (build plan Phase 1 and
 * Phase 7 prompts, §3.1; Review §5; DR-17, DR-18).
 *
 * Units are meters, seconds and steps per minute; no pace, VDOT or "missed" judgement is
 * derived here. `localDate` is denormalized from `startTime` so the same-local-date match to a
 * planned session needs no timezone conversion at query time. `laps` is embedded in the activity
 * document (REQ-F04-7); the Phase 5 `laps` collection indexes the same `ActivityLap` shape and
 * no second lap type exists.
 */

/** Longest run distance accepted, in meters (500 km). Rejects nonsense, not plausibility. */
const MAX_ACTIVITY_DISTANCE_M = 500_000;

/** Longest lap distance accepted, in meters (200 km). */
const MAX_LAP_DISTANCE_M = 200_000;

/** Longest duration accepted, in seconds (7 days). */
const MAX_DURATION_S = 604_800;

/** Highest elevation gain accepted, in meters (10 km of climbing). */
const MAX_ELEVATION_GAIN_M = 10_000;

/** Heart-rate sanity bounds shared by the activity and its laps, in beats per minute. */
const MIN_HR = 25;
const MAX_HR = 250;

/** Highest cadence accepted, in steps per minute. */
const MAX_CADENCE_SPM = 300;

/** Most laps an activity may embed (1 km auto-splits of a 500 km run). */
const MAX_LAPS = 500;

/** Longest untrusted note accepted, in characters (Review §3.3, AC-F04-3). */
const MAX_NOTE_LENGTH = 200;

/** Lowercase hexadecimal sha256 of the imported file, used for duplicate detection. */
const FILE_SHA256_PATTERN = /^[0-9a-f]{64}$/;
const FILE_SHA256_MESSAGE =
  'Expected a lowercase hexadecimal sha256 digest of exactly 64 characters';

/** All five ways an activity can be recorded (build plan Phase 7 prompt). */
const activitySourceSchema = z.enum(['manual', 'fit', 'gpx', 'tcx', 'strava']);

const averageHeartRateSchema = z.number().int().gte(MIN_HR).lte(MAX_HR).nullable();

/** One lap of an activity: distance, duration and optional average heart rate. */
export const activityLapSchema = z.strictObject({
  index: z.number().int().gte(1).lte(MAX_LAPS),
  distanceM: z.number().gt(0).lte(MAX_LAP_DISTANCE_M),
  durationS: z.number().gte(0).lte(MAX_DURATION_S),
  avgHr: averageHeartRateSchema,
});

export type ActivityLap = z.infer<typeof activityLapSchema>;

export const activitySchema = z.strictObject({
  ...recordBaseShape,
  source: activitySourceSchema,
  startTime: isoDateTimeSchema,
  localDate: localDateSchema,
  distanceM: z.number().gt(0).lte(MAX_ACTIVITY_DISTANCE_M),
  movingTimeS: z.number().gte(0).lte(MAX_DURATION_S),
  elapsedTimeS: z.number().gte(0).lte(MAX_DURATION_S).optional(),
  avgHr: averageHeartRateSchema,
  maxHr: averageHeartRateSchema,
  cadence: z.number().gte(0).lte(MAX_CADENCE_SPM).nullable(),
  elevationGainM: z.number().gte(0).lte(MAX_ELEVATION_GAIN_M).nullable(),
  rpe: z.number().int().gte(1).lte(10).nullable(),
  painFlag: z.boolean(),
  note: safeTextSchema(MAX_NOTE_LENGTH).nullable(),
  plannedSessionId: ulidSchema.nullable(),
  fileSha256: z.string().regex(FILE_SHA256_PATTERN, FILE_SHA256_MESSAGE).nullable(),
  laps: z.array(activityLapSchema).max(MAX_LAPS),
});

export type Activity = z.infer<typeof activitySchema>;
