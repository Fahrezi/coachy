import { describe, expect, expectTypeOf, it } from 'vitest';

import type { Env } from './env';

describe('Env', () => {
  it('types the D1 binding as D1Database', () => {
    expectTypeOf<Env['DB']>().toEqualTypeOf<D1Database>();

    // Stub bindings are only used to exercise the shape at runtime; no D1 call.
    const env = { DB: null } as unknown as Env;
    expect(env.DB).toBeNull();
  });
});
