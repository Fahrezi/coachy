import Dexie, { type Transaction } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import * as migrationsModule from './migrations';
import { STORAGE_MIGRATIONS } from './migrations';
import { applySchema, STORAGE_SCHEMA_VERSION, STORAGE_STORES_BY_VERSION } from './schema';
import {
  COLLECTION_NAMES,
  type CollectionName,
  REVIEW_COLLECTION_NAMES,
  type SyncableRecord,
} from './types';

const START_ISO = '2026-03-01T08:00:00.000Z';
const DELETED_ISO = '2026-03-02T09:30:00.000Z';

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

type StoredRow = SyncableRecord & {
  payload: { note: string; list: number[]; nested: { flag: boolean } };
};

/** Synthetic rows only: no real health data ever enters a test fixture. */
function makeRow(collection: CollectionName, suffix: string, deletedAt: string | null): StoredRow {
  return {
    id: `01ARZ3NDEKTSV4RRFFQ69G5${suffix}`,
    schemaVersion: 1,
    createdAt: START_ISO,
    updatedAt: deletedAt ?? START_ISO,
    deletedAt,
    payload: {
      note: `${collection} <script>alert(1)</script> \u0000\u001f`,
      list: [3, 1, 2],
      nested: { flag: deletedAt === null },
    },
  };
}

const V1_ROWS = Object.fromEntries(
  BASE_COLLECTIONS.map((collection) => [
    collection,
    [makeRow(collection, 'LIVE', null), makeRow(collection, 'GONE', DELETED_ISO)],
  ]),
) as Record<(typeof BASE_COLLECTIONS)[number], StoredRow[]>;

const openDbs: Dexie[] = [];

function track(db: Dexie): Dexie {
  openDbs.push(db);
  return db;
}

function newDexie(name: string, factory: IDBFactory): Dexie {
  return track(new Dexie(name, { indexedDB: factory, IDBKeyRange }));
}

afterEach(async () => {
  const dbs = openDbs.splice(0);
  // Close every connection first, then delete each database name once so a
  // reopened handle never races its predecessor's delete.
  for (const db of dbs) {
    db.close();
  }
  const deletedNames = new Set<string>();
  for (const db of dbs) {
    if (deletedNames.has(db.name)) {
      continue;
    }
    deletedNames.add(db.name);
    await db.delete();
  }
  vi.doUnmock('./migrations');
  vi.resetModules();
  vi.restoreAllMocks();
});

/** Open a genuine version-1 database (nine stores) and fill all nine collections. */
async function createVersionOneDatabase(name: string, factory: IDBFactory): Promise<void> {
  const db = newDexie(name, factory);
  db.version(1).stores({ ...STORAGE_STORES_BY_VERSION[1] });
  await db.open();

  expect(db.verno).toBe(1);
  expect(db.tables).toHaveLength(9);

  for (const collection of BASE_COLLECTIONS) {
    const table = db.table(collection);
    for (const row of V1_ROWS[collection]) {
      await table.put(row);
    }
  }

  db.close();
}

async function expectVersionOneRowsIntact(db: Dexie): Promise<void> {
  for (const collection of BASE_COLLECTIONS) {
    // IndexedDB returns rows in primary-key order, so compare key-sorted.
    const expected = [...V1_ROWS[collection]].sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
    );
    expect(await db.table(collection).toArray()).toStrictEqual(expected);
  }
}

async function expectNewTablesEmpty(db: Dexie): Promise<void> {
  for (const collection of REVIEW_COLLECTION_NAMES) {
    expect(await db.table(collection).toArray()).toStrictEqual([]);
  }
}

describe('STORAGE_MIGRATIONS', () => {
  it('AC-F02-3: registers exactly the v2 migration at schema version 2', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(2);
    expect(Object.keys(STORAGE_MIGRATIONS)).toStrictEqual(['2']);
    expect(typeof STORAGE_MIGRATIONS[2]).toBe('function');
  });

  it('AC-F02-3: is frozen so a version cannot mutate the registry at runtime', () => {
    expect(Object.isFrozen(STORAGE_MIGRATIONS)).toBe(true);
  });

  it('AC-F02-3: is typed as a version-keyed map of upgrade functions', () => {
    expectTypeOf(STORAGE_MIGRATIONS).toEqualTypeOf<
      Readonly<Record<number, (tx: Transaction) => void | Promise<void>>>
    >();
    expectTypeOf(STORAGE_MIGRATIONS[2]).toEqualTypeOf<(tx: Transaction) => void | Promise<void>>();
  });

  it('exports the registry only: applyMigrations stays private to applySchema', () => {
    expect(Object.keys(migrationsModule).sort()).toStrictEqual(['STORAGE_MIGRATIONS']);
    expect('applyMigrations' in migrationsModule).toBe(false);
  });

  it('AC-F02-4: the v2 upgrade is a data no-op — one argument, no table writes', () => {
    expect(STORAGE_MIGRATIONS[2]).toHaveLength(1);
  });
});

describe('v1 → v2 upgrade through applySchema', () => {
  it('AC-F02-4: preserves every v1 row byte-identically and adds five empty tables', async () => {
    const factory = new IDBFactory();
    const name = 'f02-upgrade-real';
    await createVersionOneDatabase(name, factory);

    const upgraded = newDexie(name, factory);
    applySchema(upgraded);
    await upgraded.open();

    expect(upgraded.verno).toBe(2);
    expect(upgraded.tables.map((table) => table.name).sort()).toStrictEqual(
      [...COLLECTION_NAMES].sort(),
    );
    expect(upgraded.tables).toHaveLength(14);
    await expectVersionOneRowsIntact(upgraded);
    await expectNewTablesEmpty(upgraded);
  });

  it('AC-F02-4: keeps the tombstones intact and readable in the new schema', async () => {
    const factory = new IDBFactory();
    const name = 'f02-upgrade-tombstones';
    await createVersionOneDatabase(name, factory);

    const upgraded = newDexie(name, factory);
    applySchema(upgraded);
    await upgraded.open();

    const tombstone = await upgraded.table('activities').get(V1_ROWS.activities[1]?.id ?? '');
    expect(tombstone).toStrictEqual(V1_ROWS.activities[1]);
    expect(tombstone?.deletedAt).toBe(DELETED_ISO);
  });

  it('AC-F02-5: runs the upgrade exactly once; a second open migrates nothing', async () => {
    const factory = new IDBFactory();
    const name = 'f02-upgrade-once';
    await createVersionOneDatabase(name, factory);

    const upgrade = vi.fn();
    vi.resetModules();
    vi.doMock('./migrations', () => ({
      STORAGE_MIGRATIONS: Object.freeze({ 2: upgrade }),
    }));
    const isolated = await import('./schema');

    const first = newDexie(name, factory);
    isolated.applySchema(first);
    await first.open();

    expect(upgrade).toHaveBeenCalledTimes(1);
    const transaction = upgrade.mock.calls[0]?.[0] as Transaction | undefined;
    expect(typeof transaction?.table).toBe('function');
    expect(first.verno).toBe(2);
    await expectVersionOneRowsIntact(first);
    await expectNewTablesEmpty(first);
    first.close();

    const second = newDexie(name, factory);
    isolated.applySchema(second);
    await second.open();

    expect(upgrade).toHaveBeenCalledTimes(1);
    expect(second.verno).toBe(2);
    await expectVersionOneRowsIntact(second);
    await expectNewTablesEmpty(second);
  });

  it('AC-F02-5: a fresh database opens directly at version 2 and runs no upgrade', async () => {
    const upgrade = vi.fn();
    vi.resetModules();
    vi.doMock('./migrations', () => ({
      STORAGE_MIGRATIONS: Object.freeze({ 2: upgrade }),
    }));
    const isolated = await import('./schema');

    const db = newDexie('f02-upgrade-fresh', new IDBFactory());
    isolated.applySchema(db);
    await db.open();

    expect(upgrade).not.toHaveBeenCalled();
    expect(db.verno).toBe(2);
    expect(db.tables).toHaveLength(14);
    await expectNewTablesEmpty(db);
  });

  it('AC-F02-4: a v2 database with rows keeps them across a reopen', async () => {
    const factory = new IDBFactory();
    const name = 'f02-upgrade-v2-rows';

    const first = newDexie(name, factory);
    applySchema(first);
    await first.open();
    const runReview = makeRow('runReviews', 'REVIEW', null);
    await first.table('runReviews').put(runReview);
    first.close();

    const second = newDexie(name, factory);
    applySchema(second);
    await second.open();

    expect(second.verno).toBe(2);
    expect(await second.table('runReviews').toArray()).toStrictEqual([runReview]);
  });
});
