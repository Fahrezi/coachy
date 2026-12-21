/**
 * F01 — Dexie schema acceptance tests (AC-F01-2, AC-F01-3, `DR-66`).
 *
 * Written from the feature card:
 *   - `STORAGE_DB_NAME = 'coach-app'`, `STORAGE_SCHEMA_VERSION = 1`;
 *   - `STORAGE_STORES_BY_VERSION[1]` is exactly the nine collections, each with
 *     the store string `'id, updatedAt, deletedAt'`, in the Phase-02 order;
 *   - `STORAGE_MIGRATIONS` is an empty frozen registry at v1 and
 *     `applyMigrations` is not exported;
 *   - `applySchema` registers every version ascending, registers version 1 once
 *     (idempotent on the same `Dexie`), and chains `.upgrade` only when a
 *     migration exists — which at v1 means never.
 */
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';

import * as migrationsModule from '../../../packages/storage/src/migrations';
import { STORAGE_MIGRATIONS } from '../../../packages/storage/src/migrations';
import * as schemaModule from '../../../packages/storage/src/schema';
import {
  applySchema,
  STORAGE_DB_NAME,
  STORAGE_SCHEMA_VERSION,
  STORAGE_STORES_BY_VERSION,
} from '../../../packages/storage/src/schema';
import { COLLECTION_NAMES } from '../../../packages/storage/src/types';
import {
  createFreshIndexedDB,
  dexieDeps,
  EXPECTED_COLLECTIONS,
  FIXED_NOW,
  makeRecord,
  nextDatabaseName,
  STORE_INDEX_STRING,
} from './f01-fixtures';

/** A structural `Dexie` double that records every `version(...)` registration. */
interface VersionCall {
  version: number;
  stores: Record<string, string>;
  upgradeCount: number;
}

interface RecordingDexie {
  dexie: Dexie;
  calls: VersionCall[];
  upgradeVersions: number[];
}

function createRecordingDexie(): RecordingDexie {
  const calls: VersionCall[] = [];
  const upgradeVersions: number[] = [];

  const dexie = {
    version(versionNumber: number): unknown {
      const record: VersionCall = { version: versionNumber, stores: {}, upgradeCount: 0 };
      calls.push(record);

      const api = {
        stores(schema: Record<string, string>): unknown {
          record.stores = { ...schema };
          return api;
        },
        upgrade(migration: unknown): unknown {
          record.upgradeCount += 1;
          upgradeVersions.push(versionNumber);
          expect(typeof migration).toBe('function');
          return api;
        },
      };

      return api;
    },
  };

  return { dexie: dexie as unknown as Dexie, calls, upgradeVersions };
}

interface OpenDatabase {
  db: Dexie;
  name: string;
  factory: IDBFactory;
}

const databases: OpenDatabase[] = [];

function openSchemaDatabase(name: string = nextDatabaseName('coach-qa-f01-schema')): Dexie {
  const factory = createFreshIndexedDB();
  const db = new Dexie(name, dexieDeps(factory));
  applySchema(db);
  databases.push({ db, name, factory });
  return db;
}

afterEach(async () => {
  const open = databases.splice(0);
  // Close every instance before deleting: the static `Dexie.delete(name, deps)`
  // form does not exist (it takes only a name and reads `Dexie.dependencies`),
  // so teardown uses the instance form, which reads the instance's own
  // `indexedDB` factory. Closing all instances first keeps a second open
  // connection from blocking the delete.
  for (const { db } of open) {
    db.close();
  }
  for (const { db } of open) {
    await db.delete();
  }
});

describe('AC-F01-2 — STORAGE_DB_NAME and STORAGE_SCHEMA_VERSION', () => {
  it("STORAGE_DB_NAME is exactly 'coach-app'", () => {
    expect(STORAGE_DB_NAME).toBe('coach-app');
    expect(typeof STORAGE_DB_NAME).toBe('string');
  });

  it('STORAGE_SCHEMA_VERSION is exactly the number 1', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
    expect(Number.isInteger(STORAGE_SCHEMA_VERSION)).toBe(true);
    expect(typeof STORAGE_SCHEMA_VERSION).toBe('number');
  });

  it('the declared version matches the highest registered store map', () => {
    const versions = Object.keys(STORAGE_STORES_BY_VERSION).map(Number);

    expect(versions).toEqual([1]);
    expect(Math.max(...versions)).toBe(STORAGE_SCHEMA_VERSION);
    expect(versions).toHaveLength(STORAGE_SCHEMA_VERSION);
  });
});

describe('AC-F01-2 — STORAGE_STORES_BY_VERSION v1 is the nine collections', () => {
  it('v1 declares exactly the nine contracted collections, in the Phase-02 order', () => {
    const stores = STORAGE_STORES_BY_VERSION[1];

    expect(stores).toBeDefined();
    expect(Object.keys(stores)).toEqual([...EXPECTED_COLLECTIONS]);
    expect(Object.keys(stores)).toEqual([...COLLECTION_NAMES]);
    expect(Object.keys(stores)).toHaveLength(9);
  });

  it(`every v1 store string is exactly '${STORE_INDEX_STRING}'`, () => {
    const stores = STORAGE_STORES_BY_VERSION[1];

    for (const collection of EXPECTED_COLLECTIONS) {
      expect(stores[collection], `store string for ${collection}`).toBe(STORE_INDEX_STRING);
    }
    expect(new Set(Object.values(stores))).toEqual(new Set([STORE_INDEX_STRING]));
  });

  it('the registry and the v1 map are frozen (REQ-F01-1)', () => {
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION)).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[1])).toBe(true);
  });

  it('the schema module exports exactly the four contracted runtime names', () => {
    expect(Object.keys(schemaModule).sort()).toEqual([
      'STORAGE_DB_NAME',
      'STORAGE_SCHEMA_VERSION',
      'STORAGE_STORES_BY_VERSION',
      'applySchema',
    ]);
    expect('default' in schemaModule).toBe(false);
    expect(typeof applySchema).toBe('function');
  });
});

describe('REQ-F01-1 — STORAGE_MIGRATIONS is an empty frozen registry at v1', () => {
  it('holds no version key at v1', () => {
    expect(Object.keys(STORAGE_MIGRATIONS)).toEqual([]);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(STORAGE_MIGRATIONS)).toBe(true);
  });

  it('does not export applyMigrations (the registry is consumed by applySchema)', () => {
    expect(Object.keys(migrationsModule).sort()).toEqual(['STORAGE_MIGRATIONS']);
    expect('applyMigrations' in migrationsModule).toBe(false);
  });
});

describe('AC-F01-3 — applySchema registration', () => {
  it('registers every version ascending, starting with version 1', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.calls.map((call) => call.version)).toEqual([1]);
    expect(recording.calls[0].stores).toEqual(STORAGE_STORES_BY_VERSION[1]);
  });

  it('registers version 1 exactly once when called twice on the same instance', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);
    applySchema(recording.dexie);

    expect(recording.calls.map((call) => call.version)).toEqual([1]);
  });

  it('chains no upgrade function at v1 (STORAGE_MIGRATIONS is empty)', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.upgradeVersions).toEqual([]);
    expect(recording.calls.every((call) => call.upgradeCount === 0)).toBe(true);
  });

  it('leaves COLLECTION_NAMES untouched in identity, order and content', () => {
    const before = [...COLLECTION_NAMES];
    const recording = createRecordingDexie();

    applySchema(recording.dexie);
    applySchema(recording.dexie);

    expect([...COLLECTION_NAMES]).toEqual(before);
    expect([...COLLECTION_NAMES]).toEqual([...EXPECTED_COLLECTIONS]);
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });
});

describe('AC-F01-2 / AC-F01-3 — applySchema against a real Dexie + fake-indexeddb', () => {
  it('is idempotent: applying twice then opening a real database works', async () => {
    const name = nextDatabaseName('coach-qa-f01-schema');
    const factory = createFreshIndexedDB();
    const db = new Dexie(name, dexieDeps(factory));

    applySchema(db);
    applySchema(db);
    databases.push({ db, name, factory });

    await db.open();

    expect(db.isOpen()).toBe(true);
    expect(db.verno).toBe(STORAGE_SCHEMA_VERSION);
  });

  it('creates exactly the nine stores, in the contracted order', async () => {
    const db = openSchemaDatabase();

    await db.open();

    expect(db.tables.map((table) => table.name)).toEqual([...EXPECTED_COLLECTIONS]);
    expect(db.tables).toHaveLength(9);
  });

  it('each store has the primary key id and the updatedAt/deletedAt indexes', async () => {
    const db = openSchemaDatabase();

    await db.open();

    for (const collection of EXPECTED_COLLECTIONS) {
      const table = db.table(collection);
      const indexNames = table.schema.indexes.map((index) => index.name);

      expect(table.schema.primKey.name, `${collection} primary key`).toBe('id');
      expect(indexNames, `${collection} indexes`).toEqual(
        expect.arrayContaining(['updatedAt', 'deletedAt']),
      );
    }
  });

  it('the updatedAt index is queryable (the date-range path the adapter needs)', async () => {
    const db = openSchemaDatabase();

    await db.open();
    await db.table('activities').put({ ...makeRecord('REC-1'), updatedAt: FIXED_NOW });

    const rows = await db.table('activities').where('updatedAt').aboveOrEqual(FIXED_NOW).toArray();

    expect(rows).toHaveLength(1);
    expect((rows[0] as { id: string }).id).toBe('REC-1');
  });

  it('a second Dexie instance on the same name sees the same stores after applySchema', async () => {
    const name = nextDatabaseName('coach-qa-f01-schema');
    const factory = createFreshIndexedDB();
    const first = new Dexie(name, dexieDeps(factory));
    applySchema(first);
    databases.push({ db: first, name, factory });

    await first.table('profile').put({ ...makeRecord('REC-1') });
    first.close();

    const second = new Dexie(name, dexieDeps(factory));
    applySchema(second);
    databases.push({ db: second, name, factory });

    expect(await second.table('profile').count()).toBe(1);
  });
});
