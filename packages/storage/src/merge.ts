import type { MergeableRecord } from './types';

const INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;
const MILLIS_PER_MINUTE = 60_000;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

function invalidInstant(id: string, value: string, reason: string): RangeError {
  return new RangeError(
    `mergeRecords: invalid updatedAt ${JSON.stringify(value)} for record "${id}" (${reason})`,
  );
}

/**
 * Parse an ISO-8601 instant with an explicit designator (`Z` or a numeric
 * offset) into epoch milliseconds. Pure: uses UTC getters/setters only, so the
 * host timezone cannot affect the result. Rejects date-only strings, naive
 * timestamps and impossible calendar components.
 */
function parseInstantMs(value: string, id: string): number {
  const match = INSTANT_PATTERN.exec(value);
  if (match === null) {
    throw invalidInstant(id, value, 'expected an ISO-8601 instant with timezone designator');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);

  if (month < 1 || month > 12) {
    throw invalidInstant(id, value, 'month out of range');
  }
  if (day < 1 || day > daysInMonth(year, month)) {
    throw invalidInstant(id, value, 'day out of range');
  }
  if (hour > 23 || minute > 59 || second > 59) {
    throw invalidInstant(id, value, 'time component out of range');
  }

  const designator = match[8] ?? '';
  let offsetMinutes = 0;
  if (designator !== 'Z') {
    const offsetHour = Number(designator.slice(1, 3));
    const offsetMinute = Number(designator.slice(4, 6));
    if (offsetHour > 23 || offsetMinute > 59) {
      throw invalidInstant(id, value, 'timezone offset out of range');
    }
    const sign = designator.startsWith('-') ? -1 : 1;
    offsetMinutes = sign * (offsetHour * 60 + offsetMinute);
  }

  const fraction = match[7] ?? '';
  const millisecond = fraction === '' ? 0 : Number(`${fraction}000`.slice(0, 3));

  const instant = new Date(0);
  instant.setUTCFullYear(year, month - 1, day);
  instant.setUTCHours(hour, minute, second, millisecond);

  return instant.getTime() - offsetMinutes * MILLIS_PER_MINUTE;
}

/** True when the record carries a deletion tombstone (`deletedAt !== null`). */
export function isTombstone(record: MergeableRecord): boolean {
  return record.deletedAt !== null;
}

interface SidedEntry<T> {
  record: T;
  ms: number;
}

/**
 * Resolve duplicates inside one input array: later `updatedAt` wins; on an
 * equal instant the later array element wins. Validates every record's
 * `updatedAt` (unparseable throws RangeError naming the id).
 */
function pickLatestWithin<T extends MergeableRecord>(records: T[]): Map<string, SidedEntry<T>> {
  const picked = new Map<string, SidedEntry<T>>();
  for (const record of records) {
    const ms = parseInstantMs(record.updatedAt, record.id);
    const existing = picked.get(record.id);
    if (existing === undefined || ms >= existing.ms) {
      picked.set(record.id, { record, ms });
    }
  }
  return picked;
}

function pickWinner<T extends MergeableRecord>(local: SidedEntry<T>, remote: SidedEntry<T>): T {
  if (local.ms > remote.ms) {
    return local.record;
  }
  if (remote.ms > local.ms) {
    return remote.record;
  }
  const localTombstone = isTombstone(local.record);
  const remoteTombstone = isTombstone(remote.record);
  if (localTombstone !== remoteTombstone) {
    return localTombstone ? local.record : remote.record;
  }
  return local.record;
}

/**
 * Last-writer-wins merge per record `id`, honoring tombstones.
 *
 * - union by `id` including tombstones; one-sided records kept as-is;
 * - later `updatedAt` instant wins; equal instants → tombstone wins over live,
 *   otherwise `local` wins;
 * - output sorted by `id` ascending (code-unit order);
 * - pure, deterministic, never mutates the inputs; an unparseable `updatedAt`
 *   throws `RangeError` naming the offending record id.
 */
export function mergeRecords<T extends MergeableRecord>(local: T[], remote: T[]): T[] {
  const localById = pickLatestWithin(local);
  const remoteById = pickLatestWithin(remote);

  const merged: T[] = [];
  for (const [id, localEntry] of localById) {
    const remoteEntry = remoteById.get(id);
    merged.push(
      remoteEntry === undefined ? localEntry.record : pickWinner(localEntry, remoteEntry),
    );
  }
  for (const [id, remoteEntry] of remoteById) {
    if (!localById.has(id)) {
      merged.push(remoteEntry.record);
    }
  }

  merged.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return merged;
}
