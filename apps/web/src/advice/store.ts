import {
  adjustmentSchema,
  adviceSchema,
  createUlid,
  RECORD_SCHEMA_VERSION,
  type Adjustment,
  type Advice,
} from '@coach/shared';
import type { StorageAdapter } from '@coach/storage';

import type { AppServices } from '../app/services';

/**
 * The F03 persistence seam for the engine's two record collections (REQ-F03-2, DR-110 B).
 *
 * Only `advice` and `adjustments` are written here (plus the new `plans` row through the
 * onboarding store's `writePlanRecord`). Every read validates with the shared zod schema and
 * ignores a row that does not validate, so one malformed stored record never crashes a screen
 * and never leaks into a rule context. Every write round-trips through the shared schema.
 *
 * No logging, no clock read: `now` comes from `AppServices`.
 */
export const ADVICE_COLLECTION = 'advice' as const;
export const ADJUSTMENTS_COLLECTION = 'adjustments' as const;

/** A fresh ULID for a new record, seeded from the injected `now` instant. */
export function newRecordId(nowIso: string): string {
  const parsed = Date.parse(nowIso);
  const nowMs = Number.isFinite(parsed) ? parsed : 0;

  return createUlid(nowMs, (count) => globalThis.crypto.getRandomValues(new Uint8Array(count)));
}

/** The shared record envelope for a brand-new row (schema version 1, live, stamped `now`). */
export function newRecordEnvelope(nowIso: string): {
  readonly id: string;
  readonly schemaVersion: typeof RECORD_SCHEMA_VERSION;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: null;
} {
  return {
    id: newRecordId(nowIso),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };
}

function isLive(record: { deletedAt: string | null }): boolean {
  return record.deletedAt === null;
}

/** Validate one stored advice row; a row that does not validate is ignored. */
export function parseAdviceRecord(record: unknown): Advice | null {
  const parsed = adviceSchema.safeParse(record);

  return parsed.success && isLive(parsed.data) ? parsed.data : null;
}

/** Validate one stored adjustment row; a row that does not validate is ignored. */
export function parseAdjustmentRecord(record: unknown): Adjustment | null {
  const parsed = adjustmentSchema.safeParse(record);

  return parsed.success && isLive(parsed.data) ? parsed.data : null;
}

/** Newest advice first: by advice date, then by creation instant, then by id. */
export function compareAdviceNewestFirst(left: Advice, right: Advice): number {
  return (
    compareText(right.date, left.date) ||
    compareText(right.createdAt, left.createdAt) ||
    compareText(right.id, left.id)
  );
}

/** Newest adjustment first: by creation instant, then by id. */
export function compareAdjustmentNewestFirst(left: Adjustment, right: Adjustment): number {
  return compareText(right.createdAt, left.createdAt) || compareText(right.id, left.id);
}

/** The most recent accepted adjustment (by `appliedAt`, then `updatedAt`, then id), or null. */
export function mostRecentAccepted(adjustments: readonly Adjustment[]): Adjustment | null {
  const accepted = adjustments.filter((adjustment) => adjustment.status === 'accepted');
  if (accepted.length === 0) {
    return null;
  }

  return [...accepted].sort(
    (left, right) =>
      compareText(right.appliedAt ?? right.updatedAt, left.appliedAt ?? left.updatedAt) ||
      compareText(right.id, left.id),
  )[0] as Adjustment;
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }
  return left < right ? -1 : 1;
}

/** Every valid stored advice record, newest first (a malformed row is skipped). */
export async function listAdviceRecords(adapter: StorageAdapter): Promise<Advice[]> {
  const rows = await adapter.list(ADVICE_COLLECTION);
  const records: Advice[] = [];

  for (const row of rows) {
    const parsed = parseAdviceRecord(row);

    if (parsed !== null) {
      records.push(parsed);
    }
  }

  return records.sort(compareAdviceNewestFirst);
}

/** Every valid stored adjustment record, newest first (a malformed row is skipped). */
export async function listAdjustmentRecords(adapter: StorageAdapter): Promise<Adjustment[]> {
  const rows = await adapter.list(ADJUSTMENTS_COLLECTION);
  const records: Adjustment[] = [];

  for (const row of rows) {
    const parsed = parseAdjustmentRecord(row);

    if (parsed !== null) {
      records.push(parsed);
    }
  }

  return records.sort(compareAdjustmentNewestFirst);
}

/** Validate and write one advice record. The adapter rejection propagates unchanged. */
export async function writeAdviceRecord(services: AppServices, record: Advice): Promise<Advice> {
  const parsed = adviceSchema.parse(record);

  await services.adapter.write(ADVICE_COLLECTION, parsed);

  return parsed;
}

/** Validate and write one adjustment record. The adapter rejection propagates unchanged. */
export async function writeAdjustmentRecord(
  services: AppServices,
  record: Adjustment,
): Promise<Adjustment> {
  const parsed = adjustmentSchema.parse(record);

  await services.adapter.write(ADJUSTMENTS_COLLECTION, parsed);

  return parsed;
}
