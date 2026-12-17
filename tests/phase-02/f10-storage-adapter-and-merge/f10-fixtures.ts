/**
 * F10 — synthetic fixtures, a deterministic PRNG and an independent oracle for
 * `mergeRecords`.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-02/features/F10-storage-adapter-and-merge.md`), not from
 * the implementation: the oracle re-states REQ-F10-6's rules and the tests
 * compare `mergeRecords` against it.
 *
 * Deterministic: fixed seed, fixed instant table, no clock, no network, no real
 * data.
 */
import type { MergeableRecord } from '../../../packages/storage/src/types';

export type { MergeableRecord };

/** A record carrying the `MergeableRecord` minimum plus opaque extra fields. */
export interface TestRecord extends MergeableRecord {
  schemaVersion?: number;
  createdAt?: string;
  note?: string;
  payload?: unknown;
  [extra: string]: unknown;
}

/** Seconds-aligned base instant: 2026-12-06T10:00:00Z. */
export const BASE_MS = Date.UTC(2026, 11, 6, 10, 0, 0);

export const BASE_ISO = '2026-12-06T10:00:00Z';

/** One instant written in a particular ISO form; `ms` is the true instant. */
export interface InstantToken {
  text: string;
  ms: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Render a second-aligned instant as `YYYY-MM-DDTHH:MM:SS±HH:MM`.
 * Uses only UTC-based `toISOString` slices, so it never reads the host zone.
 */
export function isoWithOffset(ms: number, offsetMinutes: number): string {
  const shifted = new Date(ms + offsetMinutes * 60_000).toISOString();
  const date = shifted.slice(0, 10);
  const time = shifted.slice(11, 19);
  const sign = offsetMinutes < 0 ? '-' : '+';
  const absolute = Math.abs(offsetMinutes);

  return `${date}T${time}${sign}${pad2(Math.floor(absolute / 60))}:${pad2(absolute % 60)}`;
}

/** The same instant in five forms: bare Z, `.000Z`, +02:00, -05:00 and +05:30. */
export function instantForms(ms: number): InstantToken[] {
  const iso = new Date(ms).toISOString();

  return [
    { text: iso.replace('.000Z', 'Z'), ms },
    { text: iso, ms },
    { text: isoWithOffset(ms, 120), ms },
    { text: isoWithOffset(ms, -300), ms },
    { text: isoWithOffset(ms, 330), ms },
  ];
}

/**
 * A pool of distinct-second instants, each written in every supported form.
 * `count` instants centred on `BASE_MS` -> `count * 5` tokens.
 */
export function buildTokenPool(count: number): InstantToken[] {
  const half = Math.floor(count / 2);
  const tokens: InstantToken[] = [];

  for (let index = 0; index < count; index += 1) {
    const ms = BASE_MS + (index - half) * 1000;
    tokens.push(...instantForms(ms));
  }

  return tokens;
}

/** Deterministic xorshift32 PRNG; returns values in [0, 1). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9;

  return () => {
    state = (state ^ ((state << 13) >>> 0)) >>> 0;
    state = (state ^ (state >>> 17)) >>> 0;
    state = (state ^ ((state << 5) >>> 0)) >>> 0;
    return state / 4294967296;
  };
}

/** Pick an element of `items` using `rng` (uniform-ish, deterministic). */
export function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

export function makeRecord(overrides: Partial<TestRecord> & { id: string }): TestRecord {
  return {
    updatedAt: BASE_ISO,
    deletedAt: null,
    ...overrides,
  };
}

/** The card's rule: `isTombstone(record)` is `record.deletedAt !== null`. */
export function oracleIsTombstone(record: MergeableRecord): boolean {
  return record.deletedAt !== null;
}

function dedupeWithinInput<T extends TestRecord>(records: readonly T[]): Map<string, T> {
  const byId = new Map<string, T>();

  for (const record of records) {
    const existing = byId.get(record.id);
    if (existing === undefined) {
      byId.set(record.id, record);
      continue;
    }
    // Later updatedAt wins; a tie keeps the later array element.
    if (Date.parse(record.updatedAt) >= Date.parse(existing.updatedAt)) {
      byId.set(record.id, record);
    }
  }

  return byId;
}

function chooseWinner<T extends TestRecord>(local: T, remote: T): T {
  const localMs = Date.parse(local.updatedAt);
  const remoteMs = Date.parse(remote.updatedAt);

  if (localMs > remoteMs) {
    return local;
  }
  if (remoteMs > localMs) {
    return remote;
  }

  // Equal instants: a tombstone wins over a live record; otherwise local wins.
  const localTombstone = local.deletedAt !== null;
  const remoteTombstone = remote.deletedAt !== null;
  if (localTombstone !== remoteTombstone) {
    return remoteTombstone ? remote : local;
  }

  return local;
}

/**
 * Independent oracle for `mergeRecords` (REQ-F10-6 rules 1-6, 8), written from
 * the card. Millisecond-resolution `Date.parse` is safe here because every
 * generated fixture instant is second-aligned.
 */
export function oracleMerge<T extends TestRecord>(
  local: readonly T[],
  remote: readonly T[],
): TestRecord[] {
  const localById = dedupeWithinInput(local);
  const remoteById = dedupeWithinInput(remote);
  const ids = [...new Set([...localById.keys(), ...remoteById.keys()])].sort();

  return ids.map((id) => {
    const localRecord = localById.get(id);
    const remoteRecord = remoteById.get(id);

    if (localRecord === undefined) {
      return remoteRecord === undefined ? undefined : remoteRecord;
    }
    if (remoteRecord === undefined) {
      return localRecord;
    }

    return chooseWinner(localRecord, remoteRecord);
  }) as TestRecord[];
}

/** Recursively `Object.freeze` a value (arrays and plain objects). */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value as object)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }

  return value;
}

/** JSON snapshot used to prove an input was not mutated. */
export function snapshot(value: unknown): string {
  return JSON.stringify(value);
}

/**
 * Ids chosen to exercise code-unit ordering (digits < uppercase < `_` <
 * lowercase) — deliberately not locale-aware.
 */
export const ID_ALPHABET = [
  '0',
  'A',
  'Z',
  '_',
  'a',
  'z',
  '00',
  '0A',
  'A0',
  'AZ',
  'Aa',
  'Z0',
  'Za',
  'Zz',
  '_a',
  'a0',
  'aA',
  'aa',
  'az',
  'a_',
  'a-z',
  'a.z',
] as const;
