import {
  activitySchema,
  createUlid,
  RECORD_SCHEMA_VERSION,
  toLocalDate,
  type Activity,
} from '@coach/shared';

import type { ActivityDraft } from './types';

/**
 * The write path: a validated draft plus injected identity/clock becomes a stored `Activity`
 * (REQ-F01-2 … REQ-F01-4).
 *
 * Nothing here reads the clock, the host timezone or randomness: the id, the record timestamps and
 * the denormalized `localDate` are supplied by the caller, so the same draft and the same deps
 * always produce the same record. The result is parsed by the shared `activitySchema` before it can
 * reach storage — a draft can never be persisted as an invalid record.
 */

/** Externally supplied identity, clock and timezone conversion for one record build. */
export interface ActivityRecordDeps {
  /** Canonical ULID for the new record (see `createActivityId`). */
  id: string;
  /** The record's `createdAt`/`updatedAt` instant (UTC ISO-8601). */
  now: string;
  /** The run's calendar day in the user's IANA zone (see `deriveLocalDate`). */
  localDate: string;
}

/**
 * Build the stored `Activity` for a draft (REQ-F01-2).
 *
 * `schemaVersion` is the shared `1`, `deletedAt` is `null`, every measurement and every lap is
 * copied verbatim, and `elapsedTimeS` is omitted when the draft recorded none (the shared record
 * schema makes it optional; it is not nullable).
 *
 * @throws {ZodError} when the draft or the injected deps do not satisfy the shared record schema.
 */
export function buildActivityRecord(draft: ActivityDraft, deps: ActivityRecordDeps): Activity {
  const candidate = {
    id: deps.id,
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: deps.now,
    updatedAt: deps.now,
    deletedAt: null,
    source: draft.source,
    startTime: draft.startTime,
    localDate: deps.localDate,
    distanceM: draft.distanceM,
    movingTimeS: draft.movingTimeS,
    ...(draft.elapsedTimeS === null ? {} : { elapsedTimeS: draft.elapsedTimeS }),
    avgHr: draft.avgHr,
    maxHr: draft.maxHr,
    cadence: draft.cadence,
    elevationGainM: draft.elevationGainM,
    rpe: draft.rpe,
    painFlag: draft.painFlag,
    note: draft.note,
    plannedSessionId: draft.plannedSessionId,
    fileSha256: draft.fileSha256,
    // Copied per lap so a caller mutating its draft array cannot reach a stored record.
    laps: draft.laps.map((lap) => ({ ...lap })),
  };

  return activitySchema.parse(candidate);
}

/**
 * Mint an activity id from an injected millisecond clock and byte source (REQ-F01-3).
 *
 * This is the shared pure `createUlid` and nothing else: the module never reads the clock or
 * randomness itself, and a bad clock (`RangeError`) or a short byte source (`RangeError`) is
 * propagated unchanged.
 */
export function createActivityId(
  nowMs: number,
  randomBytes: (count: number) => Uint8Array,
): string {
  return createUlid(nowMs, randomBytes);
}

/**
 * The run's local calendar day in an explicit IANA zone (REQ-F01-4).
 *
 * Wraps the shared `toLocalDate` (`Intl.DateTimeFormat` with the zone passed in), so the process
 * `TZ` never changes the answer. The caller supplies the zone (DR-75 item 6: `settings.timezone`,
 * else the runtime zone).
 *
 * Only an IANA *name* is accepted. `Intl` also resolves bare UTC offsets (`+07:00`), which are not
 * a zone a settings record may carry and which cannot describe a DST rule, so they are refused
 * before the conversion: an unusable stored zone is a fail-closed error, never a silently
 * different calendar day.
 *
 * @throws {RangeError} for a non-UTC/ malformed instant, a zone that is not an IANA name, or an
 *   unknown IANA zone.
 */
export function deriveLocalDate(startTime: string, timeZone: string): string {
  if (!isIanaZoneName(timeZone)) {
    throw new RangeError(
      'deriveLocalDate: expected an IANA timezone name, for example Asia/Jakarta',
    );
  }

  return toLocalDate(startTime, timeZone);
}

/**
 * IANA zone-name grammar (`Area/Location`, optional further segments). A leading `+`/`-` is an
 * offset, not a name; whitespace and empty strings are neither.
 */
const IANA_ZONE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/;

function isIanaZoneName(timeZone: string): boolean {
  return typeof timeZone === 'string' && IANA_ZONE_NAME_PATTERN.test(timeZone);
}
