/**
 * F01 — Record envelope and ULID: QA acceptance helpers.
 *
 * Independent of the implementation under test: the Crockford base32
 * encoder/decoder here is written from the feature card's contract (REQ-F01-4:
 * "10 characters of the 48-bit millisecond timestamp (Crockford base32, most
 * significant first) followed by 16 characters (80 bits) encoded from
 * randomBytes(10)"), so no output vector is copied from the code.
 *
 * Deterministic: a seeded PRNG (`mulberry32`) supplies synthetic entropy, no
 * clock, no network, no repository writes.
 */

export const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** AC-F01-2 canonical form: 26 chars, first char 0-7, no I/L/O/U. */
export const CANONICAL_ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

export const ULID_LENGTH = 26;
export const TIMESTAMP_CHARS = 10;
export const RANDOM_CHARS = 16;
export const MAX_TIMESTAMP_MS = 2 ** 48 - 1;

/** Encode a non-negative BigInt as fixed-width Crockford base32 (independent encoder). */
export function encodeCrockford(value: bigint, width: number): string {
  let remaining = value;
  const chars: string[] = [];
  for (let index = 0; index < width; index += 1) {
    chars.unshift(CROCKFORD_ALPHABET[Number(remaining % 32n)]);
    remaining /= 32n;
  }
  if (remaining !== 0n) {
    throw new Error(`value ${value} does not fit in ${width} Crockford chars`);
  }
  return chars.join('');
}

/** Decode Crockford base32 text to a BigInt (independent decoder). */
export function decodeCrockford(text: string): bigint {
  let value = 0n;
  for (const char of text) {
    const digit = CROCKFORD_ALPHABET.indexOf(char);
    if (digit < 0) {
      throw new Error(`not a Crockford base32 character: ${char}`);
    }
    value = value * 32n + BigInt(digit);
  }
  return value;
}

/** Interpret bytes as a big-endian unsigned integer. */
export function bytesToBigInt(bytes: Uint8Array): bigint {
  let value = 0n;
  for (const byte of bytes) {
    value = (value << 8n) | BigInt(byte);
  }
  return value;
}

/** Expected 10-char timestamp prefix for `nowMs`, per REQ-F01-4. */
export function expectedTimestampPrefix(nowMs: number): string {
  return encodeCrockford(BigInt(nowMs), TIMESTAMP_CHARS);
}

/** Expected suffix for `bytes`, per REQ-F01-4 (80 bits = 10 bytes, big-endian). */
export function expectedRandomSuffix(bytes: Uint8Array): string {
  const used = bytes.slice(0, 10);
  return encodeCrockford(bytesToBigInt(used), RANDOM_CHARS);
}

/** Deterministic PRNG (mulberry32) so every "random" vector is reproducible. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Synthetic byte source for `createUlid`: deterministic, never `crypto`. */
export function deterministicBytes(seed: number, count = 10): Uint8Array {
  const next = mulberry32(seed);
  const bytes = new Uint8Array(count);
  for (let index = 0; index < count; index += 1) {
    bytes[index] = Math.floor(next() * 256) % 256;
  }
  return bytes;
}

/** A deterministic, canonical 26-character ULID built from an independent encoder. */
export function canonicalUlid(nowMs: number, seed: number): string {
  return `${expectedTimestampPrefix(nowMs)}${expectedRandomSuffix(deterministicBytes(seed, 10))}`;
}
