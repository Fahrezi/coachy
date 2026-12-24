import { describe, expect, it } from 'vitest';

import { createPrng } from './prng';

describe('demo seeded prng', () => {
  it('is deterministic for the same seed', () => {
    const first = createPrng(20261101);
    const second = createPrng(20261101);

    const firstValues = Array.from({ length: 8 }, () => first.nextUint32());
    const secondValues = Array.from({ length: 8 }, () => second.nextUint32());

    expect(firstValues).toEqual(secondValues);
  });

  it('produces a different sequence for a different seed', () => {
    const first = createPrng(1);
    const second = createPrng(2);

    expect(first.nextUint32()).not.toBe(second.nextUint32());
  });

  it('keeps nextFloat inside [0, 1) and nextUint32 inside the 32-bit range', () => {
    const prng = createPrng(7);

    for (let index = 0; index < 200; index += 1) {
      const float = prng.nextFloat();
      const uint32 = prng.nextUint32();

      expect(float).toBeGreaterThanOrEqual(0);
      expect(float).toBeLessThan(1);
      expect(Number.isInteger(uint32)).toBe(true);
      expect(uint32).toBeGreaterThanOrEqual(0);
      expect(uint32).toBeLessThanOrEqual(4_294_967_295);
    }
  });

  it('includes both ends of an inclusive nextInt range', () => {
    const prng = createPrng(11);

    expect(prng.nextInt(5, 5)).toBe(5);

    const seen = new Set<number>();
    for (let index = 0; index < 200; index += 1) {
      const value = prng.nextInt(2, 4);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(4);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([2, 3, 4]);
  });

  it('rejects degenerate arguments', () => {
    const prng = createPrng(3);

    expect(() => createPrng(1.5)).toThrow(RangeError);
    expect(() => prng.nextInt(4, 2)).toThrow(RangeError);
    expect(() => prng.pick([])).toThrow(RangeError);
    expect(() => prng.nextBytes(-1)).toThrow(RangeError);
  });

  it('returns reproducible bytes and picks', () => {
    const first = createPrng(42);
    const second = createPrng(42);

    expect(first.nextBytes(10)).toEqual(second.nextBytes(10));
    expect(first.nextBytes(10)).toHaveLength(10);
    expect(createPrng(9).pick(['a', 'b', 'c'])).toBe(createPrng(9).pick(['a', 'b', 'c']));
    expect(typeof createPrng(9).nextBoolean()).toBe('boolean');
  });
});
