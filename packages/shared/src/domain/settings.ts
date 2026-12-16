import { z } from 'zod';

import { hhmmSchema } from '../primitives';
import { recordBaseShape } from '../records';

/**
 * The user settings record (build plan §5.6, Phase 9 and Phase 11; DR-17, DR-18).
 *
 * Carries no credential field (REQ-F03-6): the AI credential is device-only and arrives in
 * Phase 21, so no part of it is ever stored in, validated by or logged from this record. Only
 * `DEFAULT_AI_MONTHLY_CALL_BUDGET` is exported as a default — every other value is chosen by
 * the user, so no zod default and no default timezone live here.
 */

/** The §5.6 default monthly AI call budget. The only default this module exports. */
export const DEFAULT_AI_MONTHLY_CALL_BUDGET = 20;

/** Longest timezone id accepted; IANA validity is checked by `toLocalDate` (F02). */
const MAX_TIMEZONE_LENGTH = 64;

/** Highest monthly AI call budget a user may configure (§5.6 cost control). */
const MAX_MONTHLY_CALL_BUDGET = 1000;

/** Longest provider or model name accepted. */
const MAX_PROVIDER_LENGTH = 100;

/** Default wall-clock times per session slot, `HH:MM` (Phase 10 examples: 05:30, 05:00, 18:00). */
const defaultSessionTimesSchema = z.strictObject({
  quality: hhmmSchema,
  long: hhmmSchema,
  strength: hhmmSchema,
});

/** The AI switches and cost budget; the credential itself is never stored here. */
const aiSettingsSchema = z.strictObject({
  enabled: z.boolean(),
  monthlyCallBudget: z.number().int().gte(0).lte(MAX_MONTHLY_CALL_BUDGET),
  provider: z.string().max(MAX_PROVIDER_LENGTH).optional(),
  model: z.string().max(MAX_PROVIDER_LENGTH).optional(),
});

export const userSettingsSchema = z.strictObject({
  ...recordBaseShape,
  timezone: z.string().min(1).max(MAX_TIMEZONE_LENGTH),
  units: z.enum(['metric', 'imperial']),
  defaultSessionTimes: defaultSessionTimesSchema,
  ai: aiSettingsSchema,
});

export type UserSettings = z.infer<typeof userSettingsSchema>;
