/**
 * F02 — schema version 2 (AC-F02-2, REQ-F02-2, DR-67).
 *
 * Written from the card:
 *   - `STORAGE_SCHEMA_VERSION` is exactly `2`;
 *   - `STORAGE_STORES_BY_VERSION` gains key `2` = all fourteen collections, each
 *     store string exactly `'id, updatedAt, deletedAt'`;
 *   - the `1` entry stays byte-identical to the nine Phase-02 collections;
 *   - a real database opened through `applySchema` creates exactly fourteen
 *     stores, contract order, with the `id` primary key and both indexes.
 */
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';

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
  EXPECTED_ALL_COLLECTIONS,
  EXPECTED_BASE_COLLECTIONS,
  EXPECTED_REVIEW_COLLECTIONS,
  makeReviewRecord,
  nextDatabaseName,
  STORE_INDEX_STRING,
} from './f02-fixtures';

interface OpenDatabase {
  db: Dexie;
  name: string;
}

const databases: OpenDatabase[] = [];

function openSchemaDatabase(name: string = nextDatabaseName('coach-qa-f02-schema')): Dexie {
  const factory = createFreshIndexedDB();
  const db = new Dexie(name, dexieDeps(factory));
  applySchema(db);
  databases.push({ db, name });
  return db;
}

afterEach(async () => {
  const open = databases.splice(0);
  for (const { db } of open) {
    db.close();
  }
  for (const { db } of open) {
    await db.delete();
  }
});

describe('AC-F02-2 — the declared schema version is 2', () => {
  it('STORAGE_SCHEMA_VERSION is exactly the number 2', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(2);
    expect(Number.isInteger(STORAGE_SCHEMA_VERSION)).toBe(true);
    expect(typeof STORAGE_SCHEMA_VERSION).toBe('number');
  });

  it('keeps the database name unchanged', () => {
    expect(STORAGE_DB_NAME).toBe('coach-app');
  });

  it('declares exactly the versions 1 and 2', () => {
    expect(Object.keys(STORAGE_STORES_BY_VERSION).map(Number)).toEqual([1, 2]);
  });

  it('the declared version is the highest registered store map', () => {
    const versions = Object.keys(STORAGE_STORES_BY_VERSION).map(Number);

    expect(Math.max(...versions)).toBe(STORAGE_SCHEMA_VERSION);
  });

  it('keeps the schema module surface unchanged (four runtime names)', () => {
    expect(Object.keys(schemaModule).sort()).toEqual([
      'STORAGE_DB_NAME',
      'STORAGE_SCHEMA_VERSION',
      'STORAGE_STORES_BY_VERSION',
      'applySchema',
    ]);
    expect('default' in schemaModule).toBe(false);
  });
});

describe('AC-F02-2 — the v1 store map is unchanged', () => {
  it('declares exactly the nine Phase-02 collections in order', () => {
    const stores = STORAGE_STORES_BY_VERSION[1];

    expect(Object.keys(stores)).toEqual([...EXPECTED_BASE_COLLECTIONS]);
    expect(Object.keys(stores)).toHaveLength(9);
  });

  it('carries no review table at version 1 (they belong to v2)', () => {
    const names = Object.keys(STORAGE_STORES_BY_VERSION[1]);

    for (const reviewCollection of EXPECTED_REVIEW_COLLECTIONS) {
      expect(names).not.toContain(reviewCollection);
    }
  });

  it(`every v1 store string is exactly '${STORE_INDEX_STRING}'`, () => {
    const stores = STORAGE_STORES_BY_VERSION[1];

    for (const collection of EXPECTED_BASE_COLLECTIONS) {
      expect(stores[collection], `store string for ${collection}`).toBe(STORE_INDEX_STRING);
    }
    expect(new Set(Object.values(stores))).toEqual(new Set([STORE_INDEX_STRING]));
  });
});

describe('AC-F02-2 — the v2 store map is all fourteen collections', () => {
  it('declares exactly the fourteen collections in the contracted order', () => {
    const stores = STORAGE_STORES_BY_VERSION[2];

    expect(Object.keys(stores)).toEqual([...EXPECTED_ALL_COLLECTIONS]);
    expect(Object.keys(stores)).toEqual([...COLLECTION_NAMES]);
    expect(Object.keys(stores)).toHaveLength(14);
  });

  it(`every v2 store string is exactly '${STORE_INDEX_STRING}'`, () => {
    const stores = STORAGE_STORES_BY_VERSION[2];

    for (const collection of EXPECTED_ALL_COLLECTIONS) {
      expect(stores[collection], `store string for ${collection}`).toBe(STORE_INDEX_STRING);
    }
    expect(new Set(Object.values(stores))).toEqual(new Set([STORE_INDEX_STRING]));
  });

  it('the registry and both version maps are frozen', () => {
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION)).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[1])).toBe(true);
    expect(Object.isFrozen(STORAGE_STORES_BY_VERSION[2])).toBe(true);
  });
});

describe('AC-F02-2 — a real database opened through applySchema is at version 2', () => {
  it('reports verno 2 and creates exactly the fourteen stores in order', async () => {
    const db = openSchemaDatabase();

    await db.open();

    expect(db.isOpen()).toBe(true);
    expect(db.verno).toBe(2);
    expect(db.tables.map((table) => table.name)).toEqual([...EXPECTED_ALL_COLLECTIONS]);
    expect(db.tables).toHaveLength(14);
  });

  it('each review store has the id primary key and the updatedAt/deletedAt indexes', async () => {
    const db = openSchemaDatabase();

    await db.open();

    for (const collection of [...EXPECTED_REVIEW_COLLECTIONS, 'profile']) {
      const table = db.table(collection);
      const indexNames = table.schema.indexes.map((index) => index.name);

      expect(table.schema.primKey.name, `${collection} primary key`).toBe('id');
      expect(indexNames, `${collection} indexes`).toEqual(
        expect.arrayContaining(['updatedAt', 'deletedAt']),
      );
    }
  });

  it('the review store’s updatedAt index is queryable (the date-range path)', async () => {
    const db = openSchemaDatabase();

    await db.open();
    await db.table('runReviews').put(makeReviewRecord('runReviews', 'REC-1'));

    const rows = await db
      .table('runReviews')
      .where('updatedAt')
      .aboveOrEqual('2026-12-06T09:30:00Z')
      .toArray();

    expect(rows).toHaveLength(1);
    expect((rows[0] as { id: string }).id).toBe('REC-1');
  });

  it('the five review stores accept a review-shaped write and a read back', async () => {
    const db = openSchemaDatabase();

    await db.open();

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      const record = makeReviewRecord(collection, `REC-${collection}`);

      await db.table(collection).put(record);
      await expect(db.table(collection).get(record.id)).resolves.toEqual(record);
    }
  });
});
