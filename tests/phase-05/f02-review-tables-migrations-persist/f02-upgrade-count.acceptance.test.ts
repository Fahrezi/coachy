/**
 * F02 — the upgrade function runs exactly once (AC-F02-4/AC-F02-5, REQ-F02-4).
 *
 * "Runs exactly once" is not observable from the frozen production registry
 * (nothing can wrap a frozen record's function), so this suite mocks
 * `./migrations` with a spy as the version-2 migration and then drives real
 * Dexie databases through the real `applySchema`:
 *   - a genuine version-1 database → the spy runs once, during the upgrade;
 *   - reopening the same (now v2) database → no second migration;
 *   - a database created fresh at version 2 → the migration never runs.
 */
import Dexie from 'dexie';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createFreshIndexedDB,
  dexieDeps,
  EXPECTED_BASE_COLLECTIONS,
  makeRecord,
  nextDatabaseName,
} from './f02-fixtures';

const MIGRATIONS_MODULE = '../../../packages/storage/src/migrations';
const SCHEMA_MODULE = '../../../packages/storage/src/schema';

const databases: Dexie[] = [];

afterEach(async () => {
  vi.resetModules();
  vi.doUnmock(MIGRATIONS_MODULE);
  vi.restoreAllMocks();

  const open = databases.splice(0);
  for (const db of open) {
    db.close();
  }
  for (const db of open) {
    await db.delete();
  }
});

/** Import `schema.ts` with the version-2 migration replaced by `spy`. */
async function schemaWithSpyMigration(): Promise<{
  schema: typeof import('../../../packages/storage/src/schema');
  spy: ReturnType<typeof vi.fn>;
}> {
  const spy = vi.fn();
  vi.resetModules();
  vi.doMock(MIGRATIONS_MODULE, () => ({ STORAGE_MIGRATIONS: Object.freeze({ 2: spy }) }));

  const schema = await import(SCHEMA_MODULE);
  return { schema, spy };
}

/** Create a genuine version-1 database with one row in every base collection. */
async function seedVersionOneDatabase(name: string, factory: IDBFactory): Promise<void> {
  const v1 = new Dexie(name, dexieDeps(factory));

  // The v1 store map is the card's own immutable `STORAGE_STORES_BY_VERSION[1]`
  // contract; writing it literally keeps this fixture independent of the module
  // whose version-2 behaviour is under test.
  const stores: Record<string, string> = {};
  for (const collection of EXPECTED_BASE_COLLECTIONS) {
    stores[collection] = 'id, updatedAt, deletedAt';
  }

  v1.version(1).stores(stores);
  databases.push(v1);
  await v1.open();

  for (const collection of EXPECTED_BASE_COLLECTIONS) {
    await v1.table(collection).put(makeRecord(`V1-${collection}`));
  }

  expect(v1.verno).toBe(1);
  expect(v1.tables).toHaveLength(9);

  v1.close();
}

describe('AC-F02-4/AC-F02-5 — the v2 migration runs exactly once', () => {
  it('runs once when a genuine version-1 database is upgraded through applySchema', async () => {
    const { schema, spy } = await schemaWithSpyMigration();
    const name = nextDatabaseName('coach-qa-f02-upgrade-count');
    // One factory per scenario: a fresh `IDBFactory` is an independent database
    // universe, so the seeded v1 data and every reopen must share it.
    const factory = createFreshIndexedDB();
    await seedVersionOneDatabase(name, factory);

    const upgraded = new Dexie(name, dexieDeps(factory));
    databases.push(upgraded);
    schema.applySchema(upgraded);
    await upgraded.open();

    expect(upgraded.verno).toBe(2);
    expect(spy).toHaveBeenCalledTimes(1);
    // Dexie hands the migration its transaction.
    expect(spy.mock.calls[0].length).toBeGreaterThanOrEqual(1);
    expect(spy.mock.calls[0][0]).toBeDefined();
  });

  it('does not run again when the upgraded database is reopened', async () => {
    const { schema, spy } = await schemaWithSpyMigration();
    const name = nextDatabaseName('coach-qa-f02-upgrade-count');
    const factory = createFreshIndexedDB();
    await seedVersionOneDatabase(name, factory);

    const first = new Dexie(name, dexieDeps(factory));
    databases.push(first);
    schema.applySchema(first);
    await first.open();
    await first.table('runReviews').put(makeRecord('AFTER-UPGRADE'));
    first.close();

    expect(spy).toHaveBeenCalledTimes(1);

    const second = new Dexie(name, dexieDeps(factory));
    databases.push(second);
    schema.applySchema(second);
    await second.open();

    expect(second.verno).toBe(2);
    expect(spy).toHaveBeenCalledTimes(1);
    await expect(second.table('runReviews').count()).resolves.toBe(1);
  });

  it('never runs for a database created fresh at version 2', async () => {
    const { schema, spy } = await schemaWithSpyMigration();
    const name = nextDatabaseName('coach-qa-f02-upgrade-count');
    const fresh = new Dexie(name, dexieDeps(createFreshIndexedDB()));
    databases.push(fresh);

    schema.applySchema(fresh);
    await fresh.open();

    expect(fresh.verno).toBe(2);
    expect(fresh.tables).toHaveLength(14);
    expect(spy).not.toHaveBeenCalled();
  });

  it('the spy is the function applySchema registers as the version-2 upgrade (bite control)', async () => {
    const { schema, spy } = await schemaWithSpyMigration();
    const registered: { version: number; upgrades: unknown[] }[] = [];

    const recording = {
      version(versionNumber: number): unknown {
        const entry = { version: versionNumber, upgrades: [] as unknown[] };
        registered.push(entry);
        const api = {
          stores(): unknown {
            return api;
          },
          upgrade(migration: unknown): unknown {
            entry.upgrades.push(migration);
            return api;
          },
        };

        return api;
      },
    };

    schema.applySchema(recording as unknown as Dexie);

    const versionTwo = registered.find((entry) => entry.version === 2);
    expect(versionTwo).toBeDefined();
    expect(versionTwo?.upgrades).toEqual([spy]);
  });
});
