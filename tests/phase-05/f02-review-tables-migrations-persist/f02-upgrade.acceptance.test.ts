/**
 * F02 — a genuine v1 database upgraded to v2 (AC-F02-4, AC-F02-5, REQ-F02-4).
 *
 * Written from the card before reading the implementation:
 *   - a database that already exists at version 1 (nine stores, rows in every
 *     collection including tombstones) reopened through `applySchema` yields
 *     version 2 with fourteen tables, every v1 row byte-identical and the five
 *     new tables empty;
 *   - a second open performs no migration and changes nothing;
 *   - a fresh database opens directly at version 2;
 *   - an already-v2 database with review rows survives a reopen unchanged.
 *
 * Bite controls: the seeded database is asserted to really be version 1 with
 * nine tables and no review store, so this suite cannot pass by seeding a v2
 * database; and the upgraded tables are compared by value *and* by serialized
 * form, so a dropped, reordered or rewritten row fails.
 */
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';

import { applySchema, STORAGE_STORES_BY_VERSION } from '../../../packages/storage/src/schema';
import type { CollectionName } from '../../../packages/storage/src/types';
import {
  createFreshIndexedDB,
  dexieDeps,
  EXPECTED_ALL_COLLECTIONS,
  EXPECTED_BASE_COLLECTIONS,
  EXPECTED_REVIEW_COLLECTIONS,
  FIXED_NOW,
  makeRecord,
  makeReviewRecord,
  nextDatabaseName,
} from './f02-fixtures';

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

/** Rows seeded into the v1 database, per collection, `id`-sorted. */
type RowSnapshot = Record<string, Record<string, unknown>[]>;

function sortById(rows: unknown[]): Record<string, unknown>[] {
  return [...(rows as Record<string, unknown>[])].sort((left, right) =>
    String(left.id) < String(right.id) ? -1 : String(left.id) > String(right.id) ? 1 : 0,
  );
}

/**
 * Open a genuine version-1 database (nine stores from the card's v1 map) with
 * rows in every collection — including tombstones and nested payloads — and
 * return the rows as they were stored.
 */
async function seedVersionOneDatabase(name: string, factory: IDBFactory): Promise<RowSnapshot> {
  const v1 = new Dexie(name, dexieDeps(factory));

  // A plain copy of the card's immutable v1 map: Dexie never mutates the caller's
  // object, but a frozen input would make that an untestable assumption.
  v1.version(1).stores({ ...STORAGE_STORES_BY_VERSION[1] });
  databases.push(v1);
  await v1.open();

  // Bite control: it must really be the nine-store v1 database. If the schema
  // module ever declared the review tables on version 1, this fails loudly.
  expect(v1.verno).toBe(1);
  expect(v1.tables.map((table) => table.name)).toEqual([...EXPECTED_BASE_COLLECTIONS]);

  const tombstones: readonly string[] = ['strength', 'advice', 'syncQueue'];
  const snapshot: RowSnapshot = {};

  for (const collection of EXPECTED_BASE_COLLECTIONS) {
    const rows = [
      makeRecord(`REC-${collection}-1`, {
        payload: { nested: { list: [1, 2, 3], label: `v1 ${collection}` } },
      }),
      makeRecord(`REC-${collection}-0`, { note: `second v1 row of ${collection}` }),
    ];

    if (tombstones.includes(collection)) {
      rows.push(
        makeRecord(`REC-${collection}-2`, {
          updatedAt: '2026-12-05T08:00:00Z',
          deletedAt: '2026-12-05T08:00:00Z',
        }),
      );
    }

    for (const row of rows) {
      await v1.table(collection).put(row);
    }

    snapshot[collection] = sortById(await v1.table(collection).toArray());
  }

  v1.close();
  return snapshot;
}

describe('AC-F02-4 — v1 → v2 preserves every row', () => {
  it('reopens at version 2 with the fourteen tables and identical v1 rows', async () => {
    const name = nextDatabaseName('coach-qa-f02-upgrade');
    const factory = createFreshIndexedDB();
    const snapshot = await seedVersionOneDatabase(name, factory);

    const upgraded = new Dexie(name, dexieDeps(factory));
    databases.push(upgraded);
    applySchema(upgraded);
    await upgraded.open();

    expect(upgraded.verno).toBe(2);
    expect(upgraded.tables.map((table) => table.name)).toEqual([...EXPECTED_ALL_COLLECTIONS]);

    for (const collection of EXPECTED_BASE_COLLECTIONS) {
      const rows = sortById(await upgraded.table(collection).toArray());

      expect(rows, `${collection} rows`).toEqual(snapshot[collection]);
      expect(JSON.stringify(rows), `${collection} byte-identical rows`).toBe(
        JSON.stringify(snapshot[collection]),
      );
    }
  });

  it('leaves the five new tables empty and writable after the upgrade', async () => {
    const name = nextDatabaseName('coach-qa-f02-upgrade');
    const factory = createFreshIndexedDB();
    await seedVersionOneDatabase(name, factory);

    const upgraded = new Dexie(name, dexieDeps(factory));
    databases.push(upgraded);
    applySchema(upgraded);
    await upgraded.open();

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      await expect(upgraded.table(collection).count(), `${collection} empty`).resolves.toBe(0);
    }

    const record = makeReviewRecord('runReviews', 'REVIEW-1');
    await upgraded.table('runReviews').put(record);

    await expect(upgraded.table('runReviews').get('REVIEW-1')).resolves.toEqual(record);
    await expect(upgraded.table('strengthReviews').count()).resolves.toBe(0);
    await expect(upgraded.table('profile').count()).resolves.toBe(2);
  });

  it('keeps a tombstone a tombstone (deletedAt survives verbatim)', async () => {
    const name = nextDatabaseName('coach-qa-f02-upgrade');
    const factory = createFreshIndexedDB();
    await seedVersionOneDatabase(name, factory);

    const upgraded = new Dexie(name, dexieDeps(factory));
    databases.push(upgraded);
    applySchema(upgraded);
    await upgraded.open();

    const tombstone = (await upgraded.table('advice').get('REC-advice-2')) as {
      deletedAt: string | null;
      updatedAt: string;
    };

    expect(tombstone.deletedAt).toBe('2026-12-05T08:00:00Z');
    expect(tombstone.updatedAt).toBe('2026-12-05T08:00:00Z');
  });
});

describe('AC-F02-5 — the second open performs no migration and changes nothing', () => {
  it('reopening the upgraded database leaves every row and the version unchanged', async () => {
    const name = nextDatabaseName('coach-qa-f02-upgrade');
    const factory = createFreshIndexedDB();
    const snapshot = await seedVersionOneDatabase(name, factory);

    const first = new Dexie(name, dexieDeps(factory));
    databases.push(first);
    applySchema(first);
    await first.open();
    expect(first.verno).toBe(2);
    first.close();

    const second = new Dexie(name, dexieDeps(factory));
    databases.push(second);
    applySchema(second);
    await second.open();

    expect(second.verno).toBe(2);
    expect(second.tables).toHaveLength(14);

    for (const collection of EXPECTED_BASE_COLLECTIONS) {
      expect(JSON.stringify(sortById(await second.table(collection).toArray()))).toBe(
        JSON.stringify(snapshot[collection]),
      );
    }
    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      await expect(second.table(collection).count(), `${collection} stays empty`).resolves.toBe(0);
    }
  });

  it('a database already at v2 with review rows survives a reopen unchanged', async () => {
    const name = nextDatabaseName('coach-qa-f02-upgrade');
    const factory = createFreshIndexedDB();

    const first = new Dexie(name, dexieDeps(factory));
    databases.push(first);
    applySchema(first);
    await first.open();

    const rows: Record<string, ReturnType<typeof makeReviewRecord>> = {};
    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      const record = makeReviewRecord(collection, `KEEP-${collection}`);
      rows[collection] = record;
      await first.table(collection).put(record);
    }

    const before = JSON.stringify(
      await Promise.all(
        EXPECTED_REVIEW_COLLECTIONS.map(async (collection) => {
          const stored = await first.table(collection).toArray();

          return sortById(stored);
        }),
      ),
    );
    first.close();

    const second = new Dexie(name, dexieDeps(factory));
    databases.push(second);
    applySchema(second);
    await second.open();

    expect(second.verno).toBe(2);
    const after = JSON.stringify(
      await Promise.all(
        EXPECTED_REVIEW_COLLECTIONS.map(async (collection) =>
          sortById(await second.table(collection).toArray()),
        ),
      ),
    );

    expect(after).toBe(before);
    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      await expect(second.table(collection).get(`KEEP-${collection}`)).resolves.toEqual(
        rows[collection],
      );
    }
  });
});

describe('AC-F02-5 — a fresh database opens directly at version 2', () => {
  it('creates the fourteen tables and runs no data migration', async () => {
    const name = nextDatabaseName('coach-qa-f02-fresh');
    const db = new Dexie(name, dexieDeps(createFreshIndexedDB()));
    databases.push(db);

    applySchema(db);
    await db.open();

    expect(db.verno).toBe(2);
    expect(db.tables.map((table) => table.name)).toEqual([...EXPECTED_ALL_COLLECTIONS]);

    for (const collection of EXPECTED_ALL_COLLECTIONS) {
      await expect(db.table(collection).count(), `${collection} starts empty`).resolves.toBe(0);
    }
  });

  it('a fresh database is writable in the five review tables immediately', async () => {
    const name = nextDatabaseName('coach-qa-f02-fresh');
    const db = new Dexie(name, dexieDeps(createFreshIndexedDB()));
    databases.push(db);
    applySchema(db);
    await db.open();

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      const record = makeRecord(`FRESH-${collection}`, { updatedAt: FIXED_NOW });

      await db.table(collection as CollectionName).put(record);
      await expect(db.table(collection).get(record.id)).resolves.toEqual(record);
    }
  });
});
