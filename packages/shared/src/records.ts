import { z } from 'zod';

import { isoDateTimeSchema } from './primitives';
import { ulidSchema } from './ulid';

/**
 * The record envelope every stored record embeds (DR-17).
 *
 * The same value is 1 for the schema-version field of the envelope itself; later record
 * schemas spread `recordBaseShape` into their own `z.strictObject(...)`.
 */
export const RECORD_SCHEMA_VERSION = 1;

export const recordBaseShape: {
  id: z.ZodString;
  schemaVersion: z.ZodLiteral<1>;
  createdAt: z.ZodString;
  updatedAt: z.ZodString;
  deletedAt: z.ZodNullable<z.ZodString>;
} = {
  id: ulidSchema,
  schemaVersion: z.literal(RECORD_SCHEMA_VERSION),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
};
