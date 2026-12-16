/**
 * F01 — ULID acceptance tests (REQ-F01-3, REQ-F01-4, AC-F01-2, AC-F01-3).
 *
 * Written from the feature card only. Expected values come from the
 * independent Crockford encoder/decoder in `helpers.ts`, never from the module
 * under test. Deterministic: seed supplied randomness, fixed clock values,
 * no network, no host clock.
 */
import { describe, expect, it } from 'vitest';

import { createUlid, isUlid, ulidSchema } from '../../../packages/shared/src/ulid';

import {
  CANONICAL_ULID_PATTERN,
  MAX_TIMESTAMP_MS,
  ULID_LENGTH,
  bytesToBigInt,
  canonicalUlid,
  decodeCrockford,
  deterministicBytes,
  expectedRandomSuffix,
  expectedTimestampPrefix,
  mulberry32,
} from './helpers';

const NON_STRING_VALUES: unknown[] = [
  42,
  0,
  null,
  undefined,
  {},
  [],
  ['01ARZ3NDEKTSV4RRFFQ69G5FAV'],
  true,
  false,
  10n,
  { toString: () => '01ARZ3NDEKTSV4RRFFQ69G5FAV' },
];

describe('AC-F01-2 — ulidSchema / isUlid accept canonical ULIDs', () => {
  const canonical = [
    '01ARZ3NDEKTSV4RRFFQ69G5FAV',
    '01BX5ZZKBKACTAV9WEVGEMMVRZ',
    '01J9V6M0G7Q2R5T8W3X4Y5Z6A7',
    '00000000000000000000000000',
    '7ZZZZZZZZZZZZZZZZZZZZZZZZZ',
    '7ZZZZZZZZZ0000000000000000',
    '0' + 'Z'.repeat(25),
  ];

  it.each(canonical)('accepts %s through both ulidSchema and isUlid', (value) => {
    expect(value).toHaveLength(ULID_LENGTH);
    expect(value).toMatch(CANONICAL_ULID_PATTERN);
    const parsed = ulidSchema.safeParse(value);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toBe(value);
    expect(isUlid(value)).toBe(true);
  });

  it('accepts every first-character digit 0-7 and the full Crockford alphabet', () => {
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    for (let first = 0; first <= 7; first += 1) {
      for (const tailChar of alphabet) {
        const value = `${first}${tailChar.repeat(25)}`;
        expect(isUlid(value), value).toBe(true);
        expect(ulidSchema.safeParse(value).success, value).toBe(true);
      }
    }
  });

  it('independent canonical encoder output is always accepted (200 seeded cases)', () => {
    const next = mulberry32(20260101);
    for (let index = 0; index < 200; index += 1) {
      const nowMs = Math.floor(next() * (MAX_TIMESTAMP_MS + 1));
      const value = canonicalUlid(nowMs, index + 1);
      expect(value).toMatch(CANONICAL_ULID_PATTERN);
      expect(isUlid(value), value).toBe(true);
      expect(ulidSchema.safeParse(value).success, value).toBe(true);
    }
  });
});

describe('AC-F01-2 — canonical form only: rejection vectors', () => {
  const valid = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

  const rejected: Array<[string, string]> = [
    ['lowercase', valid.toLowerCase()],
    ['mixed case', '01ARZ3NDEKTSV4RRFFQ69G5FaV'],
    ['25 chars', valid.slice(0, 25)],
    ['27 chars', `${valid}A`],
    ['first character 8', `8${valid.slice(1)}`],
    ['first character 9', `9${valid.slice(1)}`],
    ['first character Z', `Z${valid.slice(1)}`],
    ['I in payload', `01ARZ3NDEKTSV4RRFFQ69G5FAI`],
    ['L in payload', `01ARZ3NDEKTSV4RRFFQ69G5FAL`],
    ['O in payload', `01ARZ3NDEKTSV4RRFFQ69G5FAO`],
    ['U in payload', `01ARZ3NDEKTSV4RRFFQ69G5FAU`],
    ['hyphenated UUID', '018f5b4c-8f8f-7b3a-9c3e-6a1b2c3d4e5f'],
    ['leading space', ` ${valid}`],
    ['trailing space', `${valid} `],
    ['newline', `${valid}\n`],
    ['wrong-length all-zero', '0'.repeat(25)],
    ['empty', ''],
  ];

  it.each(rejected)('rejects %s through both ulidSchema and isUlid', (_label, value) => {
    const parsed = ulidSchema.safeParse(value);
    expect(parsed.success).toBe(false);
    expect(isUlid(value)).toBe(false);
  });

  it('rejects every non-string input', () => {
    for (const value of NON_STRING_VALUES) {
      expect(isUlid(value as unknown as string), String(value)).toBe(false);
      expect(ulidSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('agrees with an independent canonical check on 1,000 seeded strings', () => {
    const next = mulberry32(424242);
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
    for (let index = 0; index < 1000; index += 1) {
      const length = 25 + Math.floor(next() * 3); // 25..27
      let value = '';
      for (let pos = 0; pos < length; pos += 1) {
        value += alphabet[Math.floor(next() * alphabet.length)];
      }
      const expected = CANONICAL_ULID_PATTERN.test(value);
      expect(isUlid(value), value).toBe(expected);
      expect(ulidSchema.safeParse(value).success, value).toBe(expected);
    }
  });
});

describe('AC-F01-3 — createUlid output shape and injected inputs', () => {
  const nowMs = 1_700_000_000_000;
  const bytes = deterministicBytes(9001, 10);

  it('returns a canonical 26-character ULID', () => {
    const value = createUlid(nowMs, () => bytes);
    expect(value).toHaveLength(ULID_LENGTH);
    expect(value).toMatch(CANONICAL_ULID_PATTERN);
    expect(isUlid(value)).toBe(true);
    expect(ulidSchema.safeParse(value).success).toBe(true);
  });

  it('encodes nowMs in the first 10 characters (most significant first)', () => {
    const value = createUlid(nowMs, () => bytes);
    expect(value.slice(0, 10)).toBe(expectedTimestampPrefix(nowMs));
    expect(decodeCrockford(value.slice(0, 10))).toBe(BigInt(nowMs));
  });

  it('encodes randomBytes(10) in the trailing 16 characters (80 bits)', () => {
    const value = createUlid(nowMs, () => bytes);
    const suffix = value.slice(10);
    expect(suffix).toHaveLength(16);
    expect(suffix).toBe(expectedRandomSuffix(bytes));
    expect(decodeCrockford(suffix)).toBe(bytesToBigInt(bytes));
  });

  it('calls randomBytes exactly once with 10', () => {
    const calls: number[] = [];
    createUlid(nowMs, (count) => {
      calls.push(count);
      return bytes;
    });
    expect(calls).toEqual([10]);
  });

  it('is deterministic for the same (nowMs, randomBytes)', () => {
    const first = createUlid(nowMs, () => deterministicBytes(5, 10));
    const second = createUlid(nowMs, () => deterministicBytes(5, 10));
    expect(second).toBe(first);
  });

  it('changes when nowMs changes while randomness is identical', () => {
    const first = createUlid(nowMs, () => bytes);
    const second = createUlid(nowMs + 1, () => bytes);
    expect(second).not.toBe(first);
    expect(second.slice(0, 10)).not.toBe(first.slice(0, 10));
    expect(second.slice(10)).toBe(first.slice(10));
  });

  it('changes when the randomness changes while nowMs is identical', () => {
    const first = createUlid(nowMs, () => deterministicBytes(1, 10));
    const second = createUlid(nowMs, () => deterministicBytes(2, 10));
    expect(second).not.toBe(first);
    expect(second.slice(0, 10)).toBe(first.slice(0, 10));
    expect(second.slice(10)).not.toBe(first.slice(10));
  });

  it('accepts a Buffer / Uint8Array subclass as the byte return', () => {
    const buffer = Buffer.from(bytes);
    const fromBuffer = createUlid(nowMs, () => buffer);
    expect(fromBuffer).toBe(createUlid(nowMs, () => bytes));
    expect(isUlid(fromBuffer)).toBe(true);
  });
});

describe('AC-F01-3 — createUlid boundaries', () => {
  const bytes = deterministicBytes(1234, 10);

  it('accepts nowMs = 0 (all-zero timestamp prefix)', () => {
    const value = createUlid(0, () => bytes);
    expect(value).toBe(`0000000000${expectedRandomSuffix(bytes)}`);
    expect(isUlid(value)).toBe(true);
  });

  it('accepts nowMs = 2 ** 48 - 1 (max 48-bit timestamp)', () => {
    const value = createUlid(MAX_TIMESTAMP_MS, () => bytes);
    expect(value.startsWith('7ZZZZZZZZZ')).toBe(true);
    expect(value).toBe(`7ZZZZZZZZZ${expectedRandomSuffix(bytes)}`);
    expect(isUlid(value)).toBe(true);
  });

  it('rejects nowMs = 2 ** 48 with RangeError', () => {
    expect(() => createUlid(2 ** 48, () => bytes)).toThrow(RangeError);
  });

  const invalidClocks: Array<[string, number]> = [
    ['negative', -1],
    ['negative large', -1_700_000_000_000],
    ['fractional', 1.5],
    ['fractional just under integer', 1699999999999.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['above 48-bit range', MAX_TIMESTAMP_MS + 1],
  ];

  it.each(invalidClocks)('rejects nowMs %s with RangeError', (_label, value) => {
    expect(() => createUlid(value, () => bytes)).toThrow(RangeError);
  });

  it('rejects randomBytes returning fewer than 10 bytes with RangeError', () => {
    for (const count of [0, 1, 5, 9]) {
      expect(() => createUlid(1, () => new Uint8Array(count)), `count ${count}`).toThrow(
        RangeError,
      );
    }
  });

  it('error messages are non-empty for every rejected input', () => {
    for (const attempt of [
      () => createUlid(-1, () => bytes),
      () => createUlid(1.5, () => bytes),
      () => createUlid(MAX_TIMESTAMP_MS + 1, () => bytes),
      () => createUlid(1_700_000_000_000, () => new Uint8Array(9)),
    ]) {
      let caught: unknown;
      try {
        attempt();
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(RangeError);
      expect(String((caught as RangeError).message).trim().length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F01-3 — failure modes: randomness callback errors propagate', () => {
  it('propagates the exact error instance thrown by randomBytes (no silent fallback)', () => {
    const failure = new Error('entropy source unavailable');
    let calls = 0;
    const attempt = () =>
      createUlid(1_700_000_000_000, () => {
        calls += 1;
        throw failure;
      });

    let caught: unknown;
    try {
      attempt();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBe(failure);
    expect(calls).toBe(1);
    expect(String((caught as Error).message)).toContain('entropy source unavailable');
  });

  it('propagates a non-Error throw unchanged', () => {
    const failure = 'entropy failure string';
    let caught: unknown;
    try {
      createUlid(0, () => {
        throw failure;
      });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBe(failure);
  });
});

describe('AC-F01-3 — seeded property: round-trip, ordering, uniqueness (2,000 cases)', () => {
  it('round-trips timestamp and entropy, is canonical, deterministic and unique per input', () => {
    const next = mulberry32(777001);
    const seen = new Set<string>();
    let previousTimestamp = -1;
    let previousUlid = '';

    for (let index = 0; index < 2000; index += 1) {
      const timestamp = Math.floor(next() * (MAX_TIMESTAMP_MS + 1));
      const bytes = deterministicBytes(index + 1, 10);
      const value = createUlid(timestamp, () => bytes);

      expect(value).toMatch(CANONICAL_ULID_PATTERN);
      expect(decodeCrockford(value.slice(0, 10))).toBe(BigInt(timestamp));
      expect(decodeCrockford(value.slice(10))).toBe(bytesToBigInt(bytes));
      expect(createUlid(timestamp, () => deterministicBytes(index + 1, 10))).toBe(value);
      expect(seen.has(value)).toBe(false);
      seen.add(value);

      if (timestamp > previousTimestamp) {
        // Same 80 random bits would be needed for a strict comparison; different
        // entropy is expected to differ, so only the timestamp ordering is pinned.
        expect(decodeCrockford(value.slice(0, 10))).toBeGreaterThan(
          BigInt(previousTimestamp < 0 ? 0 : previousTimestamp),
        );
        previousTimestamp = timestamp;
        previousUlid = value;
      }
      expect(value.length).toBe(ULID_LENGTH);
    }

    expect(seen.size).toBe(2000);
    expect(previousUlid).not.toBe('');
  });

  it('timestamps are lexicographically ordered when randomness is held constant', () => {
    const bytes = deterministicBytes(31337, 10);
    let previous = '';
    for (const timestamp of [0, 1, 31, 32, 1_000, 1_700_000_000_000, MAX_TIMESTAMP_MS]) {
      const value = createUlid(timestamp, () => bytes);
      expect(value > previous, `${timestamp}: ${value} > ${previous}`).toBe(true);
      previous = value;
    }
  });
});
