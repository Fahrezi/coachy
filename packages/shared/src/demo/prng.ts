/**
 * Small local seeded generator for the Phase 11 demo data (F01).
 *
 * The demo dataset must be identical on every run, in every environment and in every host
 * timezone, so nothing here reads a clock or draws system randomness. `createPrng(seed)`
 * returns a deterministic mulberry32 stream plus integer, float, pick and byte helpers; the
 * same seed always produces the same sequence and a different seed produces a different one.
 *
 * Pure data and small integer arithmetic only: no imports, no I/O, no side effects.
 */

/** The maximum value of an unsigned 32-bit integer plus one. */
const UINT32_RANGE = 4_294_967_296;

/** A deterministic seeded generator with the few helpers the demo generator needs. */
export interface SeededPrng {
  /** The next unsigned 32-bit integer. */
  nextUint32(): number;
  /** The next float in `[0, 1)`. */
  nextFloat(): number;
  /** The next integer in the inclusive range `[minInclusive, maxInclusive]`. */
  nextInt(minInclusive: number, maxInclusive: number): number;
  /** True or false with equal probability. */
  nextBoolean(): boolean;
  /** One item picked from a non-empty list. */
  pick<T>(items: readonly T[]): T;
  /** `count` deterministic bytes in `[0, 255]`. */
  nextBytes(count: number): Uint8Array;
}

/** Mix a safe integer seed into a 32-bit state (both the low and high halves matter). */
function normalizeSeed(seed: number): number {
  const low = Math.trunc(seed) >>> 0;
  const high = Math.floor(Math.trunc(seed) / UINT32_RANGE) >>> 0;

  let mixed = (low ^ Math.imul(high, 0x9e3779b1)) >>> 0;
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x85ebca6b);
  mixed ^= mixed >>> 13;
  mixed = Math.imul(mixed, 0xc2b2ae35);
  mixed ^= mixed >>> 16;

  return mixed >>> 0;
}

/**
 * Create the deterministic mulberry32-based generator for `seed`.
 *
 * @throws {RangeError} when `seed` is not an integer.
 */
export function createPrng(seed: number): SeededPrng {
  if (!Number.isInteger(seed)) {
    throw new RangeError(`createPrng: seed must be an integer, received ${String(seed)}`);
  }

  let state = normalizeSeed(seed);

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  };

  const nextFloat = (): number => nextUint32() / UINT32_RANGE;

  const nextInt = (minInclusive: number, maxInclusive: number): number => {
    if (
      !Number.isInteger(minInclusive) ||
      !Number.isInteger(maxInclusive) ||
      maxInclusive < minInclusive
    ) {
      throw new RangeError(
        `nextInt: expected inclusive integers with min <= max, received ${String(minInclusive)}..${String(maxInclusive)}`,
      );
    }

    const span = maxInclusive - minInclusive + 1;

    return minInclusive + Math.floor(nextFloat() * span);
  };

  const nextBoolean = (): boolean => (nextUint32() & 1) === 1;

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new RangeError('pick: expected a non-empty list');
    }

    return items[Math.floor(nextFloat() * items.length)];
  };

  const nextBytes = (count: number): Uint8Array => {
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError(
        `nextBytes: count must be a non-negative integer, received ${String(count)}`,
      );
    }

    const bytes = new Uint8Array(count);

    for (let index = 0; index < count; index += 1) {
      bytes[index] = nextUint32() & 0xff;
    }

    return bytes;
  };

  return { nextUint32, nextFloat, nextInt, nextBoolean, pick, nextBytes };
}
