import { z } from 'zod';

import { localDateSchema } from '../primitives';
import { recordBaseShape } from '../records';

/**
 * The training goal record (build plan §3.1, Appendix A; DR-17, DR-18).
 *
 * Keys the spec prints in its JSON examples keep the spec's spelling (`distance_m`, `time_s`,
 * `raceDate`); the optional B goal keeps the camelCase default (`bGoalTimeS`). Units are meters
 * and seconds — no derived value (VDOT, feasibility, paces) lives here.
 */

/** Longest race distance accepted, in meters (200 km). Rejects nonsense, not plausibility. */
const MAX_DISTANCE_M = 200_000;

/** Longest race or B-goal time accepted, in seconds (7 days). */
const MAX_TIME_S = 604_800;

export const goalSchema = z.strictObject({
  ...recordBaseShape,
  distance_m: z.number().gt(0).lte(MAX_DISTANCE_M),
  time_s: z.number().int().gt(0).lte(MAX_TIME_S),
  raceDate: localDateSchema,
  bGoalTimeS: z.number().int().gt(0).lte(MAX_TIME_S).optional(),
});

export type Goal = z.infer<typeof goalSchema>;
