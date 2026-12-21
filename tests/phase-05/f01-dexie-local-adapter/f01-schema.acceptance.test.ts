/**
 * F01 — Dexie schema acceptance tests (AC-F01-2, AC-F01-3, `DR-66`).
 *
 * Written from the F01 feature card, then re-pinned by F02 (DR-69 B,
 * pre-authorized, exact) for the two contracted changes only:
 * `STORAGE_SCHEMA_VERSION` 1 → 2 and the `STORAGE_MIGRATIONS` key `2` — the v1
 * store map stays the nine Phase-4 collections while `COLLECTION_NAMES` widens to
 * fourteen, so the two sides must now differ:
 *   - `STORAGE_DB_NAME = 'coach-app'`, `STORAGE_SCHEMA_VERSION = 2`;
 *   - `STORAGE_STORES_BY_VERSION[1]` is exactly the nine Phase-4 collections, each
 *     with the store string `'id, updatedAt, deletedAt'`, in the Phase-02 order;
 *     `[2]` is all fourteen;
 *   - `STORAGE_MIGRATIONS` holds exactly key `2` and `applyMigrations` is not
 *     exported;
 *   - `applySchema` registers every version ascending (1 then 2), registers each
 *     once (idempotent on the same `Dexie`), and chains the upgrade exactly on the
 *     version that has one.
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
  ALL_COLLECTIONS,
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

  it('STORAGE_SCHEMA_VERSION is exactly the number 2 (F02 bump)', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(2);
    expect(Number.isInteger(STORAGE_SCHEMA_VERSION)).toBe(true);
    expect(typeof STORAGE_SCHEMA_VERSION).toBe('number');
  });

  it('the declared version matches the highest registered store map', () => {
    const versions = Object.keys(STORAGE_STORES_BY_VERSION).map(Number);

    expect(versions).toEqual([1, 2]);
    expect(Math.max(...versions)).toBe(STORAGE_SCHEMA_VERSION);
    expect(versions).toHaveLength(STORAGE_SCHEMA_VERSION);
  });
});

describe('AC-F01-2 — STORAGE_STORES_BY_VERSION v1 is the nine collections', () => {
  it('v1 declares exactly the nine contracted collections, in the Phase-02 order', () => {
    const stores = STORAGE_STORES_BY_VERSION[1];

    expect(stores).toBeDefined();
    expect(Object.keys(stores)).toEqual([...EXPECTED_COLLECTIONS]);
    // The v1 map is deliberately not `COLLECTION_NAMES` any more: it is the first
    // nine names only, so a later reorder/appendix cannot redefine version 1.
    expect([...COLLECTION_NAMES].slice(0, EXPECTED_COLLECTIONS.length)).toEqual([
      ...EXPECTED_COLLECTIONS,
    ]);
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

describe('REQ-F01-1 / REQ-F02-3 — STORAGE_MIGRATIONS carries exactly the v2 upgrade', () => {
  it('holds exactly key 2 (the v2 upgrade) and no other key', () => {
    // F02 (DR-69 B, exact): the registry is no longer empty — it holds key 2 only.
    expect(Object.keys(STORAGE_MIGRATIONS)).toEqual(['2']);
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

    expect(recording.calls.map((call) => call.version)).toEqual([1, 2]);
    expect(recording.calls[0].stores).toEqual(STORAGE_STORES_BY_VERSION[1]);
    expect(recording.calls[1].stores).toEqual(STORAGE_STORES_BY_VERSION[2]);
  });

  it('registers each version exactly once when called twice on the same instance', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);
    applySchema(recording.dexie);

    expect(recording.calls.map((call) => call.version)).toEqual([1, 2]);
  });

  it('chains the upgrade on version 2 only (v1 has no migration)', () => {
    const recording = createRecordingDexie();

    applySchema(recording.dexie);

    expect(recording.upgradeVersions).toEqual([2]);
    expect(recording.calls.map((call) => call.upgradeCount)).toEqual([0, 1]);
  });

  it('leaves COLLECTION_NAMES untouched in identity, order and content', () => {
    const before = [...COLLECTION_NAMES];
    const recording = createRecordingDexie();

    applySchema(recording.dexie);
    applySchema(recording.dexie);

    expect([...COLLECTION_NAMES]).toEqual(before);
    expect([...COLLECTION_NAMES]).toEqual([...ALL_COLLECTIONS]);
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

  it('creates exactly the fourteen stores, in the contracted order', async () => {
    const db = openSchemaDatabase();

    await db.open();

    expect(db.tables.map((table) => table.name)).toEqual([...ALL_COLLECTIONS]);
    expect(db.tables).toHaveLength(14);
  });

  it('each store has the primary key id and the updatedAt/deletedAt indexes', async () => {
    const db = openSchemaDatabase();

    await db.open();

    for (const collection of ALL_COLLECTIONS) {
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
