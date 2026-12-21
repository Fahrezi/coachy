import Dexie from 'dexie';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';

import { STORAGE_MIGRATIONS } from './migrations';
import {
  applySchema,
  STORAGE_DB_NAME,
  STORAGE_SCHEMA_VERSION,
  STORAGE_STORES_BY_VERSION,
} from './schema';
import { COLLECTION_NAMES } from './types';

const openDbs: Dexie[] = [];

function newDb(name = 'f01-schema'): Dexie {
  const db = new Dexie(name, { indexedDB: new IDBFactory() });
  openDbs.push(db);
  return db;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await db.delete();
  }
});

const STORE_INDEX_STRING = 'id, updatedAt, deletedAt';

describe('STORAGE_DB_NAME / STORAGE_SCHEMA_VERSION', () => {
  it('pins the database name and schema version 1', () => {
    expect(STORAGE_DB_NAME).toBe('coach-app');
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
  });
});

describe('STORAGE_STORES_BY_VERSION', () => {
  it('defines version 1 as exactly the nine COLLECTION_NAMES', () => {
    expect(Object.keys(STORAGE_STORES_BY_VERSION)).toEqual(['1']);
    const stores = STORAGE_STORES_BY_VERSION[1];
    expect(stores).toBeDefined();
    expect(Object.keys(stores ?? {})).toEqual([...COLLECTION_NAMES]);
    expect(new Set(Object.keys(stores ?? {})).size).toBe(9);
  });

  it('gives every store the exact index string id, updatedAt, deletedAt', () => {
    const stores = STORAGE_STORES_BY_VERSION[1] ?? {};
    for (const collection of COLLECTION_NAMES) {
      expect(stores[collection]).toBe(STORE_INDEX_STRING);
    }
  });

  it('is frozen at both levels so a version cannot be mutated at runtime', () => {
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION)).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[1])).toBe(true);
  });

  it('does not mutate COLLECTION_NAMES (identity and order unchanged)', () => {
    expect(COLLECTION_NAMES).toEqual([
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
    ]);
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });
});

describe('applySchema', () => {
  it('registers version 1 with the nine stores and the contracted keys', async () => {
    const db = newDb();
    applySchema(db);
    await db.open();

    expect(db.verno).toBe(1);
    expect(db.tables.map((table) => table.name).sort()).toEqual([...COLLECTION_NAMES].sort());
    for (const table of db.tables) {
      expect(table.schema.primKey.keyPath).toBe('id');
      expect(table.schema.indexes.map((index) => index.keyPath)).toEqual([
        'updatedAt',
        'deletedAt',
      ]);
    }
  });

  it('is idempotent: applying it twice keeps a single version descriptor and a working db', async () => {
    const db = newDb();
    applySchema(db);
    applySchema(db);

    // Dexie keeps one version descriptor per number; a second call must merge.
    const versions = (db as unknown as { _versions: unknown[] })._versions;
    expect(versions).toHaveLength(1);

    await db.open();
    expect(db.verno).toBe(1);
    expect(db.tables).toHaveLength(9);

    const table = db.table('plans');
    await table.put({
      id: 'p1',
      schemaVersion: 1,
      createdAt: '2026-03-01T08:00:00.000Z',
      updatedAt: '2026-03-01T08:00:00.000Z',
      deletedAt: null,
    });
    expect(await table.get('p1')).toMatchObject({ id: 'p1' });
  });

  it('chains no upgrade function while the registry is empty at v1', () => {
    expect(Object.keys(STORAGE_MIGRATIONS)).toEqual([]);
    expect(() => applySchema(newDb('f01-schema-empty'))).not.toThrow();
  });
});
