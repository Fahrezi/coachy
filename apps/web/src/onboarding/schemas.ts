import { fitnessProfileSchema, goalSchema } from '@coach/shared';

/**
 * The input validators derived from the shared record schemas (REQ-F02-2, REQ-F02-3).
 *
 * `.omit` removes only the record envelope, so validation stays the single shared schema and no
 * second copy of any bound or rule exists in the UI.
 */
const ENVELOPE_KEYS = {
  id: true,
  schemaVersion: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const;

export const goalInputSchema = goalSchema.omit(ENVELOPE_KEYS);

export const fitnessProfileInputSchema = fitnessProfileSchema.omit(ENVELOPE_KEYS);
