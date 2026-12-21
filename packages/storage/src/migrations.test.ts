import { describe, expect, expectTypeOf, it } from 'vitest';

import type { Transaction } from 'dexie';

import * as migrationsModule from './migrations';
import { STORAGE_MIGRATIONS } from './migrations';
import { STORAGE_SCHEMA_VERSION } from './schema';

describe('STORAGE_MIGRATIONS', () => {
  it('is an empty registry at schema version 1', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
    expect(STORAGE_MIGRATIONS).toEqual({});
    expect(Object.keys(STORAGE_MIGRATIONS)).toHaveLength(0);
  });

  it('is frozen so a version cannot mutate the registry at runtime', () => {
    expect(Object.isFrozen(STORAGE_MIGRATIONS)).toBe(true);
  });

  it('is typed as a version-keyed map of upgrade functions', () => {
    expectTypeOf(STORAGE_MIGRATIONS).toEqualTypeOf<
      Readonly<Record<number, (tx: Transaction) => void | Promise<void>>>
    >();
  });

  it('exports the registry only: applyMigrations stays private to applySchema', () => {
    expect(Object.keys(migrationsModule).sort()).toEqual(['STORAGE_MIGRATIONS']);
    expect('applyMigrations' in migrationsModule).toBe(false);
  });
});
