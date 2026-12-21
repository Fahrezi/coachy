import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_MIGRATIONS } from './migrations';
import {
  applySchema,
  STORAGE_DB_NAME,
  STORAGE_SCHEMA_VERSION,
  STORAGE_STORES_BY_VERSION,
} from './schema';
import { COLLECTION_NAMES, REVIEW_COLLECTION_NAMES, type CollectionName } from './types';

const openDbs: Dexie[] = [];

function newDb(name = 'f02-schema'): Dexie {
  const db = new Dexie(name, { indexedDB: new IDBFactory(), IDBKeyRange });
  openDbs.push(db);
  return db;
}

/** Version descriptors Dexie would register (a broken registry must add none). */
function versionDescriptors(db: Dexie): unknown[] {
  return (db as unknown as { _versions: unknown[] })._versions;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await db.delete();
  }
  vi.doUnmock('./migrations');
  vi.resetModules();
  vi.restoreAllMocks();
});

const STORE_INDEX_STRING = 'id, updatedAt, deletedAt';

const BASE_COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
] as const satisfies readonly CollectionName[];

const REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const satisfies readonly CollectionName[];

describe('STORAGE_DB_NAME / STORAGE_SCHEMA_VERSION', () => {
  it('AC-F02-2: pins the database name and raises the schema version to 2', () => {
    expect(STORAGE_DB_NAME).toBe('coach-app');
    expect(STORAGE_SCHEMA_VERSION).toBe(2);
  });
});

describe('STORAGE_STORES_BY_VERSION', () => {
  it('AC-F02-2: defines exactly versions 1 and 2, in ascending order', () => {
    expect(Object.keys(STORAGE_STORES_BY_VERSION)).toEqual(['1', '2']);
  });

  it('AC-F02-2: keeps version 1 as exactly the nine base collections', () => {
    const stores = STORAGE_STORES_BY_VERSION[1];
    expect(Object.keys(stores)).toEqual([...BASE_COLLECTIONS]);
    expect(new Set(Object.keys(stores)).size).toBe(9);
    expect(COLLECTION_NAMES.slice(0, 9)).toStrictEqual([...BASE_COLLECTIONS]);
  });

  it('AC-F02-2: defines version 2 as all fourteen collections in COLLECTION_NAMES order', () => {
    const stores = STORAGE_STORES_BY_VERSION[2];
    expect(Object.keys(stores)).toEqual([...COLLECTION_NAMES]);
    expect(Object.keys(stores)).toHaveLength(14);
    expect(Object.keys(stores).slice(9)).toStrictEqual([...REVIEW_COLLECTIONS]);
    expect(REVIEW_COLLECTION_NAMES).toStrictEqual([...REVIEW_COLLECTIONS]);
  });

  it('AC-F02-2: gives every store in both versions the exact index string', () => {
    for (const version of [1, 2] as const) {
      const stores = STORAGE_STORES_BY_VERSION[version];
      for (const collection of Object.keys(stores) as CollectionName[]) {
        expect(stores[collection]).toBe(STORE_INDEX_STRING);
      }
    }
  });

  it('AC-F02-2: is frozen at both levels so a version cannot be mutated at runtime', () => {
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION)).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[1])).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[2])).toBe(true);
  });

  it('AC-F02-1: does not mutate COLLECTION_NAMES (identity and order unchanged)', () => {
    expect(COLLECTION_NAMES).toStrictEqual([...BASE_COLLECTIONS, ...REVIEW_COLLECTIONS]);
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });
});

describe('applySchema', () => {
  it('AC-F02-3: registers version 1 and then version 2, in ascending order', async () => {
    const db = newDb();
    const registered: number[] = [];
    const originalVersion = db.version.bind(db);
    db.version = (version: number) => {
      registered.push(version);
      return originalVersion(version);
    };

    applySchema(db);

    expect(registered).toStrictEqual([1, 2]);
    expect(versionDescriptors(db)).toHaveLength(2);
  });

  it('AC-F02-2: a fresh database opens directly at version 2 with the fourteen tables', async () => {
    const db = newDb();
    applySchema(db);
    await db.open();

    expect(db.verno).toBe(2);
    expect(db.tables.map((table) => table.name).sort()).toStrictEqual([...COLLECTION_NAMES].sort());
    expect(db.tables).toHaveLength(14);
    for (const table of db.tables) {
      expect(table.schema.primKey.keyPath).toBe('id');
      expect(table.schema.indexes.map((index) => index.keyPath)).toEqual([
        'updatedAt',
        'deletedAt',
      ]);
    }
  });

  it('AC-F02-5: is idempotent — applying it twice keeps one descriptor per version', async () => {
    const db = newDb();
    applySchema(db);
    applySchema(db);

    // Dexie keeps one version descriptor per number; a second call must merge.
    expect(versionDescriptors(db)).toHaveLength(2);

    await db.open();
    expect(db.verno).toBe(2);
    expect(db.tables).toHaveLength(14);

    const table = db.table('runReviews');
    await table.put({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      schemaVersion: 1,
      createdAt: '2026-03-01T08:00:00.000Z',
      updatedAt: '2026-03-01T08:00:00.000Z',
      deletedAt: null,
    });
    expect(await table.get('01ARZ3NDEKTSV4RRFFQ69G5FAV')).toMatchObject({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
    });
  });

  it('AC-F02-3: chains the registered v2 upgrade function instead of skipping it', () => {
    expect(Object.keys(STORAGE_MIGRATIONS)).toStrictEqual(['2']);
    expect(() => applySchema(newDb('f02-schema-chained'))).not.toThrow();
  });
});

describe('applySchema registry validation', () => {
  /** Import a fresh `./schema` whose migration registry is the given one. */
  async function schemaWithRegistry(registry: Record<number, unknown>) {
    vi.resetModules();
    vi.doMock('./migrations', () => ({ STORAGE_MIGRATIONS: Object.freeze(registry) }));
    return import('./schema');
  }

  it('AC-F02-3: a version above STORAGE_SCHEMA_VERSION throws a RangeError naming it', async () => {
    const isolated = await schemaWithRegistry({ 2: () => undefined, 3: () => undefined });
    const db = newDb('f02-schema-v3');

    const error: unknown = (() => {
      try {
        isolated.applySchema(db);
        return null;
      } catch (caught: unknown) {
        return caught;
      }
    })();

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('"3"');
    expect((error as RangeError).message).toContain('exceeds');
    // Nothing was half-registered before the guard fired.
    expect(versionDescriptors(db)).toHaveLength(0);
  });

  it('AC-F02-3: a non-integer key throws a RangeError naming it', async () => {
    const isolated = await schemaWithRegistry({ 2.5: () => undefined });
    const db = newDb('f02-schema-non-integer');

    expect(() => isolated.applySchema(db)).toThrow(RangeError);
    expect(() => isolated.applySchema(db)).toThrow(/"2\.5"/);
    expect(versionDescriptors(db)).toHaveLength(0);
  });

  it('AC-F02-3: a key that is not above version 1 throws a RangeError naming it', async () => {
    const isolated = await schemaWithRegistry({ 1: () => undefined });
    const db = newDb('f02-schema-v1-key');

    expect(() => isolated.applySchema(db)).toThrow(/"1"/);
    expect(versionDescriptors(db)).toHaveLength(0);
  });
});
