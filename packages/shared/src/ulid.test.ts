import { describe, expect, it, vi } from 'vitest';

import { createUlid, isUlid, ULID_LENGTH, ulidSchema } from './ulid';

/** Crockford base32 alphabet, used only to decode ids back to their inputs. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

const VALID_ULIDS = [
  '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  '00000000000000000000000000',
  '7ZZZZZZZZZZZZZZZZZZZZZZZZZ',
  '7ZZZZZZZZZ0000000000000000',
];

const INVALID_ULIDS = [
  '01arz3ndektsv4rrffq69g5fav', // lowercase
  '01ARZ3NDEKTSV4RRFFQ69G5FA', // 25 characters
  '01ARZ3NDEKTSV4RRFFQ69G5FAVV', // 27 characters
  '01ARZ3NDEKTSV4RRFFQ69G5FAI', // I is not in the alphabet
  '01ARZ3NDEKTSV4RRFFQ69G5FAL', // L is not in the alphabet
  '01ARZ3NDEKTSV4RRFFQ69G5FAO', // O is not in the alphabet
  '01ARZ3NDEKTSV4RRFFQ69G5FAU', // U is not in the alphabet
  '81ARZ3NDEKTSV4RRFFQ69G5FAV', // first character 8 (over 48-bit timestamp)
  'ZZZZZZZZZZZZZZZZZZZZZZZZZZ', // first character Z
  ' 01ARZ3NDEKTSV4RRFFQ69G5FA', // leading space
  '01ARZ3NDEKTSV4RRFFQ69G5FA ', // trailing space
  '',
];

const NON_STRINGS: unknown[] = [42, null, undefined, {}, [], true, 10n];

function randomBytesFrom(bytes: readonly number[]): (count: number) => Uint8Array {
  return () => Uint8Array.from(bytes);
}

/** Decode the 10-character timestamp prefix back to its millisecond value. */
function decodeTimestamp(id: string): number {
  let value = 0;
  for (const char of id.slice(0, 10)) {
    const digit = CROCKFORD.indexOf(char);
    expect(digit).toBeGreaterThanOrEqual(0);
    value = value * 32 + digit;
  }
  return value;
}

/** Decode the 16-character randomness suffix back to its 10 bytes (MSB first). */
function decodeRandomBytes(id: string): number[] {
  let bits = '';
  for (const char of id.slice(10)) {
    const digit = CROCKFORD.indexOf(char);
    expect(digit).toBeGreaterThanOrEqual(0);
    bits += digit.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let index = 0; index < 10; index += 1) {
    bytes.push(Number.parseInt(bits.slice(index * 8, index * 8 + 8), 2));
  }
  return bytes;
}

describe('ulidSchema and isUlid', () => {
  it('exposes the contracted ULID length', () => {
    expect(ULID_LENGTH).toBe(26);
  });

  it.each(VALID_ULIDS)('accepts the canonical ULID %s', (value) => {
    expect(ulidSchema.safeParse(value).success).toBe(true);
    expect(isUlid(value)).toBe(true);
    expect(value).toHaveLength(ULID_LENGTH);
  });

  it.each(INVALID_ULIDS)('rejects %j', (value) => {
    expect(ulidSchema.safeParse(value).success).toBe(false);
    expect(isUlid(value)).toBe(false);
  });

  it('rejects every non-string value', () => {
    for (const value of NON_STRINGS) {
      expect(ulidSchema.safeParse(value).success).toBe(false);
      // The contract requires a runtime non-string guard; cast through unknown for the type.
      expect(isUlid(value as unknown as string)).toBe(false);
    }
  });

  it('reports a readable message on failure', () => {
    const result = ulidSchema.safeParse('not-a-ulid');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message.length ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('createUlid', () => {
  it('returns a canonical 26-character ULID', () => {
    const id = createUlid(1_700_000_000_000, randomBytesFrom([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));

    expect(id).toHaveLength(ULID_LENGTH);
    expect(ulidSchema.safeParse(id).success).toBe(true);
    expect(isUlid(id)).toBe(true);
  });

  it('encodes the millisecond timestamp in the first 10 characters', () => {
    const id = createUlid(1_700_000_000_000, randomBytesFrom([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(decodeTimestamp(id)).toBe(1_700_000_000_000);
    expect(id.slice(10)).toBe('0000000000000000');
  });

  it('encodes the 80 random bits in the last 16 characters', () => {
    const bytes = [0x00, 0xff, 0x10, 0x7f, 0x80, 0x01, 0x55, 0xaa, 0x0f, 0xf0];
    const id = createUlid(1_700_000_000_000, randomBytesFrom(bytes));
    expect(decodeRandomBytes(id)).toEqual(bytes);
  });

  it('accepts the boundary timestamps 0 and 2 ** 48 - 1', () => {
    const zero = createUlid(0, randomBytesFrom([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(zero.slice(0, 10)).toBe('0000000000');
    expect(decodeTimestamp(zero)).toBe(0);

    const max = createUlid(2 ** 48 - 1, randomBytesFrom([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(max.slice(0, 10)).toBe('7ZZZZZZZZZ');
    expect(decodeTimestamp(max)).toBe(2 ** 48 - 1);
  });

  it('is deterministic for the same clock and randomness', () => {
    const bytes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const first = createUlid(1_700_000_000_000, randomBytesFrom(bytes));
    const second = createUlid(1_700_000_000_000, randomBytesFrom(bytes));
    expect(first).toBe(second);
  });

  it('differs when the clock or the randomness differs', () => {
    const bytes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const otherBytes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11];
    const base = createUlid(1_700_000_000_000, randomBytesFrom(bytes));

    expect(createUlid(1_700_000_000_001, randomBytesFrom(bytes))).not.toBe(base);
    expect(createUlid(1_700_000_000_000, randomBytesFrom(otherBytes))).not.toBe(base);
  });

  it('orders ids by timestamp (Crockford base32 is lexicographically ordered)', () => {
    const bytes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const earlier = createUlid(1_700_000_000_000, randomBytesFrom(bytes));
    const later = createUlid(1_700_000_000_001, randomBytesFrom(bytes));
    expect(earlier.slice(0, 10) < later.slice(0, 10)).toBe(true);
  });

  it('calls randomBytes exactly once with 10', () => {
    const randomBytes = vi.fn(randomBytesFrom([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    createUlid(1_700_000_000_000, randomBytes);

    expect(randomBytes).toHaveBeenCalledTimes(1);
    expect(randomBytes).toHaveBeenCalledWith(10);
  });

  it.each([
    ['negative', -1],
    ['non-integer', 1.5],
    ['not finite', Number.POSITIVE_INFINITY],
    ['NaN', Number.NaN],
    ['over the 48-bit range', 2 ** 48],
    ['far over the 48-bit range', 2 ** 53],
  ])('throws RangeError for a %s clock value', (_label, nowMs) => {
    expect(() => createUlid(nowMs, randomBytesFrom([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toThrow(
      RangeError,
    );
  });

  it('throws RangeError when randomBytes returns fewer than 10 bytes', () => {
    for (const length of [0, 1, 9]) {
      const bytes = new Array<number>(length).fill(0);
      expect(() => createUlid(1_700_000_000_000, () => Uint8Array.from(bytes))).toThrow(RangeError);
    }
  });

  it('accepts a randomBytes callback returning more than 10 bytes', () => {
    const id = createUlid(1_700_000_000_000, () => new Uint8Array(12).fill(0x2a));
    const zeros = createUlid(1_700_000_000_000, () => new Uint8Array(10));

    expect(ulidSchema.safeParse(id).success).toBe(true);
    expect(id.slice(0, 10)).toBe(zeros.slice(0, 10));
  });

  it('propagates an error thrown by randomBytes instead of falling back', () => {
    const failure = new Error('entropy source unavailable');
    const randomBytes = (): Uint8Array => {
      throw failure;
    };

    expect(() => createUlid(1_700_000_000_000, randomBytes)).toThrow(failure);
  });

  it('throws RangeError when randomBytes does not return a byte array', () => {
    const notBytes = (): Uint8Array => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] as unknown as Uint8Array;
    expect(() => createUlid(1_700_000_000_000, notBytes)).toThrow(RangeError);
  });
});
