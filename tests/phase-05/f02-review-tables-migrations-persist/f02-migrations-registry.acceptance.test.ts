/**
 * F02 — the upgrade registry (AC-F02-3, REQ-F02-3, DR-67).
 *
 * Written from the card:
 *   - `STORAGE_MIGRATIONS` has exactly key `2`, a function, frozen;
 *   - every key is an integer `> 1` and `<= STORAGE_SCHEMA_VERSION`;
 *   - `applySchema` registers version 1 then version 2 in ascending order, chains
 *     `.upgrade(...)` exactly once and only on version 2, and registers the very
 *     function the registry holds;
 *   - a second `applySchema` on the same instance registers nothing twice.
 *
 * Bite controls: version 1 must not carry an upgrade function and must not
 * declare a review store, so "the v2 tables were registered on v1" fails here.
 * The `RangeError` for a registry entry above the schema version is proven
 * behaviourally in `f02-migrations-guard.acceptance.test.ts` (the registry is a
 * module singleton with no injection seam, so that suite mocks the module).
 */
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';

import * as migrationsModule from '../../../packages/storage/src/migrations';
import { STORAGE_MIGRATIONS } from '../../../packages/storage/src/migrations';
import {
  applySchema,
  STORAGE_SCHEMA_VERSION,
  STORAGE_STORES_BY_VERSION,
} from '../../../packages/storage/src/schema';
import {
  createFreshIndexedDB,
  dexieDeps,
  EXPECTED_ALL_COLLECTIONS,
  EXPECTED_REVIEW_COLLECTIONS,
  nextDatabaseName,
} from './f02-fixtures';

interface VersionCall {
  version: number;
  stores: Record<string, string>;
  upgrades: unknown[];
}

interface RecordingDexie {
  dexie: Dexie;
  calls: VersionCall[];
}

/** A structural `Dexie` double that records every `version(...)` registration. */
function createRecordingDexie(): RecordingDexie {
  const calls: VersionCall[] = [];

  const dexie = {
    version(versionNumber: number): unknown {
      const record: VersionCall = { version: versionNumber, stores: {}, upgrades: [] };
      calls.push(record);

      const api = {
        stores(schema: Record<string, string>): unknown {
          record.stores = { ...schema };
          return api;
        },
        upgrade(migration: unknown): unknown {
          record.upgrades.push(migration);
          return api;
        },
      };

      return api;
    },
  };

  return { dexie: dexie as unknown as Dexie, calls };
}

const databases: Dexie[] = [];

afterEach(async () => {
  const open = databases.splice(0);
  for (const db of open) {
    db.close();
  }
  for (const db of open) {
    await db.delete();
  }
});

describe('AC-F02-3 — the registry holds exactly version 2', () => {
  it('has exactly the key 2', () => {
    expect(Object.keys(STORAGE_MIGRATIONS)).toEqual(['2']);
    expect(Object.keys(STORAGE_MIGRATIONS).map(Number)).toEqual([2]);
  });

  it('maps version 2 to a function', () => {
    expect(typeof STORAGE_MIGRATIONS[2]).toBe('function');
  });

  it('the registry and its entries are usable as a frozen record', () => {
    expect(Object.isFrozen(STORAGE_MIGRATIONS)).toBe(true);
  });

  it('every registered key is an integer > 1 and <= STORAGE_SCHEMA_VERSION', () => {
    const keys = Object.keys(STORAGE_MIGRATIONS).map(Number);

    for (const key of keys) {
      expect(Number.isInteger(key), `key ${key} must be an integer`).toBe(true);
      expect(key, `key ${key} must be > 1`).toBeGreaterThan(1);
      expect(key, `key ${key} must be <= ${STORAGE_SCHEMA_VERSION}`).toBeLessThanOrEqual(
        STORAGE_SCHEMA_VERSION,
      );
    }
  });

  it('exports no applyMigrations helper (the registry is consumed by applySchema)', () => {
    expect(Object.keys(migrationsModule).sort()).toEqual(['STORAGE_MIGRATIONS']);
    expect('applyMigrations' in migrationsModule).toBe(false);
  });

  it('the v2 migration is registered with the contracted one-argument shape', () => {
    // `(tx: Transaction) => void | Promise<void>`; a data no-op may leave the
    // parameter unused, so the arity pin is `<= 1` rather than `1`.
    expect(STORAGE_MIGRATIONS[2].length).toBeLessThanOrEqual(1);
  });
});

describe('AC-F02-3 — applySchema chains v1 then v2 in ascending order', () => {
  it('registers version 1 and then version 2, with their contracted store maps', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.calls.map((call) => call.version)).toEqual([1, 2]);
    expect(recording.calls[0].stores).toEqual(STORAGE_STORES_BY_VERSION[1]);
    expect(recording.calls[1].stores).toEqual(STORAGE_STORES_BY_VERSION[2]);
  });

  it('chains exactly one upgrade, on version 2, and it is the registry function', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.calls[1].upgrades).toHaveLength(1);
    expect(recording.calls[1].upgrades[0]).toBe(STORAGE_MIGRATIONS[2]);
  });

  it('chains no upgrade on version 1 (the tables are created by the declaration)', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.calls[0].upgrades).toEqual([]);
  });

  it('declares no review store on version 1 (bite control)', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    const v1Names = Object.keys(recording.calls[0].stores);
    for (const reviewCollection of EXPECTED_REVIEW_COLLECTIONS) {
      expect(v1Names).not.toContain(reviewCollection);
    }
    expect(v1Names).toHaveLength(9);
    expect(Object.keys(recording.calls[1].stores)).toEqual([...EXPECTED_ALL_COLLECTIONS]);
  });

  it('registers each version exactly once when called twice on the same instance', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);
    applySchema(recording.dexie);

    expect(recording.calls.map((call) => call.version)).toEqual([1, 2]);
  });

  it('opens a real database at version 2 through the same chain', async () => {
    const name = nextDatabaseName('coach-qa-f02-registry');
    const db = new Dexie(name, dexieDeps(createFreshIndexedDB()));
    databases.push(db);

    applySchema(db);
    await db.open();

    expect(db.verno).toBe(2);
    expect(db.tables).toHaveLength(14);
  });
});
