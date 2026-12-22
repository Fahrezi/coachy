/**
 * F02 — collection widening (AC-F02-1, REQ-F02-1, DR-67).
 *
 * Written from the card before reading the implementation:
 *   - `COLLECTION_NAMES` is exactly the nine Phase-02 names followed by the five
 *     review names in the contracted order (14 total, frozen);
 *   - `REVIEW_COLLECTION_NAMES` is exactly those five, same order, frozen;
 *   - the barrel re-exports both, by identity, and its runtime surface grows by
 *     exactly `REVIEW_COLLECTION_NAMES` (DR-69 B: 11 → 12);
 *   - the Phase-02 names, their order and the other item types are untouched.
 */
import { describe, expect, it } from 'vitest';

import { createLocalAdapter } from '../../../packages/storage/src/local-adapter';
import * as barrel from '../../../packages/storage/src/index';
import * as types from '../../../packages/storage/src/types';
import { COLLECTION_NAMES, REVIEW_COLLECTION_NAMES } from '../../../packages/storage/src/types';
import {
  createClock,
  createFreshIndexedDB,
  EXPECTED_ALL_COLLECTIONS,
  EXPECTED_BASE_COLLECTIONS,
  EXPECTED_REVIEW_COLLECTIONS,
  nextDatabaseName,
} from './f02-fixtures';

/** The runtime surface the card predicts after F02: F01's eleven plus one. */
const CONTRACTED_RUNTIME_SURFACE = [
  'COLLECTION_NAMES',
  'LocalAdapter',
  'REVIEW_COLLECTION_NAMES',
  'STORAGE_DB_NAME',
  'STORAGE_MIGRATIONS',
  'STORAGE_SCHEMA_VERSION',
  'STORAGE_STORES_BY_VERSION',
  'applySchema',
  'createLocalAdapter',
  'isTombstone',
  'mergeRecords',
  // F03 (DR-69 B, pre-authorized, exact): `STORAGE_FILE_EXPORT_PENDING` retires
  // and the five FileExport names join, so the surface is 11 → 12 → 16.
  'ImportValidationError',
  'canonicalExportJson',
  'checksumOf',
  'exportAll',
  'importAll',
];

describe('AC-F02-1 — COLLECTION_NAMES is exactly the fourteen collections', () => {
  it('has fourteen entries in the contracted order', () => {
    expect([...COLLECTION_NAMES]).toEqual([...EXPECTED_ALL_COLLECTIONS]);
    expect(COLLECTION_NAMES).toHaveLength(14);
  });

  it('keeps the first nine Phase-02 entries byte-identical and in order', () => {
    expect([...COLLECTION_NAMES.slice(0, 9)]).toEqual([...EXPECTED_BASE_COLLECTIONS]);
  });

  it('appends the five review collections after the nine base collections', () => {
    expect([...COLLECTION_NAMES.slice(9)]).toEqual([...EXPECTED_REVIEW_COLLECTIONS]);
    expect([...COLLECTION_NAMES]).toEqual([
      ...EXPECTED_BASE_COLLECTIONS,
      ...REVIEW_COLLECTION_NAMES,
    ]);
  });

  it('has no duplicate name', () => {
    expect(new Set(COLLECTION_NAMES).size).toBe(COLLECTION_NAMES.length);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });
});

describe('AC-F02-1 — REVIEW_COLLECTION_NAMES is exactly the five review tables', () => {
  it('holds exactly the five names in the contracted order', () => {
    expect([...REVIEW_COLLECTION_NAMES]).toEqual([...EXPECTED_REVIEW_COLLECTIONS]);
    expect(REVIEW_COLLECTION_NAMES).toHaveLength(5);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(REVIEW_COLLECTION_NAMES)).toBe(true);
  });

  it('names only collections that COLLECTION_NAMES contains', () => {
    for (const collection of REVIEW_COLLECTION_NAMES) {
      expect(COLLECTION_NAMES).toContain(collection);
    }
  });

  it('is the tail of COLLECTION_NAMES, not an interleaved or reordered list', () => {
    expect([...REVIEW_COLLECTION_NAMES]).toEqual([...COLLECTION_NAMES.slice(9, 14)]);
  });
});

describe('AC-F02-1 / DR-69 B — the barrel surface grows by exactly one name', () => {
  it('exposes exactly the sixteen contracted runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual([...CONTRACTED_RUNTIME_SURFACE].sort());
    expect(Object.keys(barrel)).toHaveLength(16);
  });

  it('no longer exports the retired F01 placeholder', () => {
    expect('STORAGE_FILE_EXPORT_PENDING' in barrel).toBe(false);
  });

  it('re-exports REVIEW_COLLECTION_NAMES by identity (never re-implemented)', () => {
    expect(barrel.REVIEW_COLLECTION_NAMES).toBe(types.REVIEW_COLLECTION_NAMES);
    expect(barrel.COLLECTION_NAMES).toBe(types.COLLECTION_NAMES);
  });

  it('adds no default export and keeps PACKAGE_NAME retired', () => {
    expect('default' in barrel).toBe(false);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('still exports applyMigrations from nowhere and the nine-name helpers', () => {
    expect('applyMigrations' in barrel).toBe(false);
    expect(typeof barrel.mergeRecords).toBe('function');
    expect(typeof barrel.isTombstone).toBe('function');
  });
});

describe('AC-F02-1 — the widened collection type is usable by the adapter', () => {
  it('the types module exposes exactly the five contracted runtime names', () => {
    expect(Object.keys(types).sort()).toEqual(['COLLECTION_NAMES', 'REVIEW_COLLECTION_NAMES']);
    expect('default' in types).toBe(false);
  });

  it('every review collection is accepted by a read on a fresh database', async () => {
    const adapter = createLocalAdapter({
      name: nextDatabaseName('coach-qa-f02-collections'),
      indexedDB: createFreshIndexedDB(),
      now: createClock().now,
    });

    try {
      for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
        await expect(adapter.read(collection)).resolves.toEqual([]);
      }
    } finally {
      await adapter.close();
      await adapter.deleteDatabase();
    }
  });
});
