/**
 * F03 — dry-run (AC-F03-4, REQ-F03-4).
 *
 * Written from the card before reading the implementation: `{ dryRun: true }`
 * returns the **same counts** as the real import with **no write**, **no schema
 * change** and **no `onChange` event**, and `export()` before and after is
 * identical (same checksum).
 *
 * The adapter and a plain `Dexie` handle share one database here, so the dry run
 * is proven through the adapter's own surface (`export`, `read`, `onChange`)
 * rather than only through the module that produced the blob.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { canonicalExportJson, importAll } from '../../../packages/storage/src/file-export';
import { STORAGE_SCHEMA_VERSION } from '../../../packages/storage/src/schema';
import {
  ALL_COLLECTIONS,
  clone,
  createDexieHarnessRegistry,
  createHarnessRegistry,
  independentCanonicalJson,
  makeBlob,
  makeRecord,
  readAdapter,
  readDb,
  recordCount,
  seedDb,
  type AdapterHarness,
  type DexieHarness,
} from './f03-fixtures';

const adapterRegistry = createHarnessRegistry();
const dexieRegistry = createDexieHarnessRegistry();

afterEach(async () => {
  await adapterRegistry.disposeAll();
  await dexieRegistry.disposeAll();
});

interface Shared {
  adapterHarness: AdapterHarness;
  dexieHarness: DexieHarness;
}

/** An adapter and a plain Dexie handle over the same database (same factory + name). */
function createShared(): Shared {
  const adapterHarness = adapterRegistry.create();
  const dexieHarness = dexieRegistry.create({
    name: adapterHarness.name,
    factory: adapterHarness.factory,
  });

  return { adapterHarness, dexieHarness };
}

const STORED_AT = '2026-12-06T09:00:00Z';
const INCOMING_AT = '2026-12-06T12:00:00Z';

/** A blob that adds, updates, deletes and skips: one row per rule. */
function mixedBlob(): ReturnType<typeof makeBlob> {
  return makeBlob({
    activities: [
      makeRecord('REC-added', { updatedAt: INCOMING_AT }),
      makeRecord('REC-updated', { updatedAt: INCOMING_AT, note: 'incoming' }),
      makeRecord('REC-deleted', { updatedAt: INCOMING_AT, deletedAt: INCOMING_AT }),
      makeRecord('REC-skipped', { updatedAt: STORED_AT, note: 'incoming' }),
    ],
    drafts: [makeRecord('REC-draft', { updatedAt: INCOMING_AT, step: 'quick' })],
  });
}

/** The matching stored state: two rows the blob updates/deletes, one it skips. */
function storedRows(): Parameters<typeof seedDb>[1] {
  return {
    activities: [
      makeRecord('REC-updated', { updatedAt: STORED_AT, note: 'stored' }),
      makeRecord('REC-deleted', { updatedAt: STORED_AT }),
      makeRecord('REC-skipped', { updatedAt: STORED_AT, note: 'stored' }),
    ],
  };
}

describe('AC-F03-4 — dry-run counts match the real import', () => {
  it('reports the same four counters as a real import of the same blob', async () => {
    const dry = createShared();
    const real = createShared();
    await seedDb(dry.dexieHarness.db, storedRows());
    await seedDb(real.dexieHarness.db, storedRows());
    const blob = mixedBlob();

    const dryResult = await importAll(dry.dexieHarness.db, blob, { dryRun: true });
    const realResult = await importAll(real.dexieHarness.db, blob, { dryRun: false });

    expect(dryResult).toEqual(realResult);
    expect(dryResult).toEqual({ added: 2, updated: 1, deleted: 1, skipped: 1 });
    expect(dryResult.added + dryResult.updated + dryResult.deleted + dryResult.skipped).toBe(
      recordCount(blob.collections),
    );
  });

  it('reports every record as added on an empty database and writes none of them', async () => {
    const shared = createShared();
    const blob = mixedBlob();

    const result = await importAll(shared.dexieHarness.db, blob, { dryRun: true });

    expect(result).toEqual({ added: 5, updated: 0, deleted: 0, skipped: 0 });
    for (const name of ALL_COLLECTIONS) {
      expect(await shared.dexieHarness.db.table(name).count(), `${name} must stay empty`).toBe(0);
      await expect(
        shared.adapterHarness.adapter.read(name),
        `${name} must stay empty`,
      ).resolves.toEqual([]);
    }
  });

  it('is repeatable and does not consume the import', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());
    const blob = mixedBlob();

    const first = await importAll(shared.dexieHarness.db, blob, { dryRun: true });
    const second = await importAll(shared.dexieHarness.db, blob, { dryRun: true });
    const real = await importAll(shared.dexieHarness.db, blob, { dryRun: false });

    expect(second).toEqual(first);
    expect(real).toEqual(first);
  });
});

describe('AC-F03-4 — a dry run writes nothing', () => {
  it('leaves the export byte-identical (same checksum and same canonical form)', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());

    const before = await shared.adapterHarness.adapter.export();
    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });
    const after = await shared.adapterHarness.adapter.export();

    expect(after.checksum).toBe(before.checksum);
    expect(after.collections).toEqual(before.collections);
    expect(canonicalExportJson(after)).toBe(canonicalExportJson(before));
    expect(independentCanonicalJson(after)).toBe(independentCanonicalJson(before));
  });

  it('leaves every stored row byte-identical', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());
    const beforeDb = clone(await readDb(shared.dexieHarness.db));
    const beforeAdapter = clone(await readAdapter(shared.adapterHarness.adapter));

    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });

    expect(await readDb(shared.dexieHarness.db)).toEqual(beforeDb);
    expect(await readAdapter(shared.adapterHarness.adapter)).toEqual(beforeAdapter);
    expect(await shared.dexieHarness.db.table('activities').count()).toBe(3);
  });

  it('does not apply a pending tombstone', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());

    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });

    const row = await shared.dexieHarness.db.table('activities').get('REC-deleted');
    expect(row.deletedAt).toBeNull();
    expect(row.updatedAt).toBe(STORED_AT);
  });

  it('changes no schema version and adds no table', async () => {
    const shared = createShared();
    const tablesBefore = shared.dexieHarness.db.tables.map((table) => table.name).sort();
    const vernoBefore = shared.dexieHarness.db.verno;

    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });

    expect(shared.dexieHarness.db.verno).toBe(vernoBefore);
    expect(shared.dexieHarness.db.verno).toBe(STORAGE_SCHEMA_VERSION);
    expect(shared.dexieHarness.db.tables.map((table) => table.name).sort()).toEqual(tablesBefore);
    expect(tablesBefore).toEqual([...ALL_COLLECTIONS].sort());
  });
});

describe('AC-F03-4 — a dry run emits no change event', () => {
  it('delivers zero onChange events to a subscriber', async () => {
    const shared = createShared();
    const events = shared.adapterHarness.recordEvents();
    await seedDb(shared.dexieHarness.db, storedRows());

    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });

    expect(events.events).toEqual([]);
  });

  it('still emits nothing when the subscriber is registered after the seed', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());
    const events = shared.adapterHarness.recordEvents();

    await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: true });
    await importAll(shared.dexieHarness.db, makeBlob(), { dryRun: true });

    expect(events.events).toEqual([]);
  });
});

describe('AC-F03-4 — the real import is the default', () => {
  it('writes when options are omitted', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());

    const result = await importAll(shared.dexieHarness.db, mixedBlob());

    expect(result).toEqual({ added: 2, updated: 1, deleted: 1, skipped: 1 });
    expect(await shared.dexieHarness.db.table('activities').get('REC-added')).toBeDefined();
  });

  it('writes when dryRun is explicitly false', async () => {
    const shared = createShared();
    await seedDb(shared.dexieHarness.db, storedRows());

    const result = await importAll(shared.dexieHarness.db, mixedBlob(), { dryRun: false });

    expect(result).toEqual({ added: 2, updated: 1, deleted: 1, skipped: 1 });
    expect(await shared.dexieHarness.db.table('drafts').get('REC-draft')).toBeDefined();
  });
});
