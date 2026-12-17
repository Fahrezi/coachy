import { z } from 'zod';

/**
 * Canonical ULID length: 10 timestamp characters plus 16 randomness characters.
 *
 * The implementation is in-house and pure (DR-15): the clock and the randomness are
 * parameters, so this module never reads the clock and never draws randomness itself.
 */
export const ULID_LENGTH = 26;

/** Crockford base32 alphabet: digits plus the 22 letters without I, L, O and U. */
const ENCODING = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ENCODING_BASE = 32;

const TIME_LENGTH = 10;
const RANDOM_LENGTH = 16;
/** 80 bits of randomness = 10 bytes. */
const RANDOM_BYTE_LENGTH = 10;

/** A 48-bit millisecond timestamp is the largest instant a ULID can carry. */
const MAX_TIMESTAMP_MS = 2 ** 48 - 1;

const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

const ULID_MESSAGE =
  'Expected a canonical 26-character ULID (Crockford base32, first character 0-7)';

/** Canonical ULID only: uppercase Crockford base32, 26 characters, 48-bit timestamp first. */
export const ulidSchema: z.ZodString = z.string().regex(ULID_PATTERN, ULID_MESSAGE);

/** Runtime ULID check; non-string values are rejected as well. */
export function isUlid(value: string): boolean {
  if (typeof value !== 'string') {
    return false;
  }

  return ULID_PATTERN.test(value);
}

/**
 * Build a canonical ULID from an injected millisecond clock and an injected byte source.
 *
 * @param nowMs Milliseconds since the Unix epoch, integer in `[0, 2 ** 48 - 1]`.
 * @param randomBytes Called exactly once with `10`; must return at least 10 bytes.
 * @throws RangeError for an invalid clock value or a byte source that returns too few bytes.
 */
export function createUlid(nowMs: number, randomBytes: (count: number) => Uint8Array): string {
  if (!Number.isInteger(nowMs) || nowMs < 0 || nowMs > MAX_TIMESTAMP_MS) {
    throw new RangeError(
      `createUlid: nowMs must be an integer between 0 and ${MAX_TIMESTAMP_MS}, got ${String(nowMs)}`,
    );
  }

  const bytes = randomBytes(RANDOM_BYTE_LENGTH);
  if (!(bytes instanceof Uint8Array) || bytes.length < RANDOM_BYTE_LENGTH) {
    const received = bytes instanceof Uint8Array ? `${bytes.length} bytes` : typeof bytes;
    throw new RangeError(
      `createUlid: randomBytes(${RANDOM_BYTE_LENGTH}) must return a Uint8Array of at least ` +
        `${RANDOM_BYTE_LENGTH} bytes, got ${received}`,
    );
  }

  return encodeTime(nowMs) + encodeRandomness(bytes);
}

/** Encode the 48-bit timestamp as 10 Crockford base32 characters, most significant first. */
function encodeTime(nowMs: number): string {
  let remaining = nowMs;
  let encoded = '';

  for (let position = 0; position < TIME_LENGTH; position += 1) {
    const digit = remaining % ENCODING_BASE;
    encoded = ENCODING[digit] + encoded;
    remaining = (remaining - digit) / ENCODING_BASE;
  }

  return encoded;
}

/** Encode the leading 80 bits of the byte array as 16 Crockford base32 characters. */
function encodeRandomness(bytes: Uint8Array): string {
  let encoded = '';

  for (let group = 0; group < RANDOM_LENGTH; group += 1) {
    encoded += ENCODING[fiveBitGroup(bytes, group)];
  }

  return encoded;
}

/** Read bits `group * 5 .. group * 5 + 4` of the byte array, most significant bit first. */
function fiveBitGroup(bytes: Uint8Array, group: number): number {
  let value = 0;

  for (let bit = 0; bit < 5; bit += 1) {
    const bitIndex = group * 5 + bit;
    const byte = bytes[bitIndex >> 3];
    const shift = 7 - (bitIndex & 7);
    value = (value << 1) | ((byte >> shift) & 1);
  }

  return value;
}
