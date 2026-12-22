/**
 * F03 — export → empty database → import reproduces the data exactly (AC-F03-8,
 * REQ-F03-7, DR-68).
 *
 * Written from the card before reading the implementation: `export()` →
 * `deleteDatabase()` → import → `export()` yields the same `checksum` and
 * deep-equal `collections` across all fourteen collections, tombstones and review
 * payloads (nested arrays and hostile text) included.
 *
 * The clock is advanced between the two adapter exports, so the equality cannot
 * be an artefact of an identical `exportedAt`.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  canonicalExportJson,
  exportAll,
  importAll,
} from '../../../packages/storage/src/file-export';
import type { LocalAdapter } from '../../../packages/storage/src/local-adapter';
import type { CollectionName, SyncableRecord } from '../../../packages/storage/src/types';
import {
  ALL_COLLECTIONS,
  asTestRecord,
  CONTROL_CHARACTERS,
  createDexieHarnessRegistry,
  createHarnessRegistry,
  FIXED_NOW,
  LATER_NOW,
  LONG_TEXT,
  makeRecordFor,
  nextDatabaseName,
  readAdapter,
  readDb,
  seedDb,
  XSS_PAYLOADS,
} from './f03-fixtures';

const adapterRegistry = createHarnessRegistry();
const dexieRegistry = createDexieHarnessRegistry();

afterEach(async () => {
  await adapterRegistry.disposeAll();
  await dexieRegistry.disposeAll();
});

const TOMBSTONE_AT = '2026-12-06T11:00:00Z';
const RECORDS_PER_COLLECTION = 3;
const TOTAL_RECORDS = RECORDS_PER_COLLECTION * ALL_COLLECTIONS.length;

/**
 * Three records in every one of the fourteen collections: a live row, a
 * tombstone, and a hostile/oversized payload row.
 */
function dataset(): Partial<Record<CollectionName, SyncableRecord[]>> {
  const partial: Partial<Record<CollectionName, SyncableRecord[]>> = {};

  for (const name of ALL_COLLECTIONS) {
    partial[name] = [
      makeRecordFor(name, `REC-${name}-1`),
      makeRecordFor(name, `REC-${name}-2`, {
        updatedAt: TOMBSTONE_AT,
        deletedAt: TOMBSTONE_AT,
      }),
      makeRecordFor(name, `REC-${name}-3`, {
        note: XSS_PAYLOADS[0],
        control: CONTROL_CHARACTERS,
        long: LONG_TEXT,
        nested: { list: [1, 2, 3], deep: { a: true, b: null } },
      }),
    ];
  }

  return partial;
}

function byId(left: { id: string }, right: { id: string }): number {
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

/** Seed all fourteen collections through the adapter's own write path. */
async function seedThroughAdapter(adapter: LocalAdapter): Promise<void> {
  const rows = dataset();

  for (const name of ALL_COLLECTIONS) {
    for (const record of rows[name] ?? []) {
      await adapter.write(name, record);
    }
  }
}

describe('AC-F03-8 — export → deleteDatabase → import → export (adapter surface)', () => {
  it('restores all fourteen collections with the same checksum and deep-equal data', async () => {
    const harness = adapterRegistry.create();
    await seedThroughAdapter(harness.adapter);
    const first = await harness.adapter.export();

    await harness.adapter.deleteDatabase();

    const emptied = await harness.adapter.export();
    for (const name of ALL_COLLECTIONS) {
      expect(emptied.collections[name], `${name} must be empty after deleteDatabase`).toEqual([]);
    }

    const restored = await harness.adapter.import(first);

    // A later instant on the second export: the checksum excludes exportedAt, so
    // equality here is about the data, not the timestamp.
    harness.clock.advance(3_600_000);
    const second = await harness.adapter.export();

    expect(restored).toEqual({ added: TOTAL_RECORDS, updated: 0, deleted: 0, skipped: 0 });
    expect(second.exportedAt).not.toBe(first.exportedAt);
    expect(second.checksum).toBe(first.checksum);
    expect(second.collections).toEqual(first.collections);
    expect(canonicalExportJson(second)).toBe(canonicalExportJson(first));
  });

  it('keeps every collection populated with its own records', async () => {
    const harness = adapterRegistry.create();
    await seedThroughAdapter(harness.adapter);
    const first = await harness.adapter.export();

    await harness.adapter.deleteDatabase();
    await harness.adapter.import(first);

    const restored = await readAdapter(harness.adapter);
    for (const name of ALL_COLLECTIONS) {
      expect(restored[name], `${name} must round-trip`).toHaveLength(RECORDS_PER_COLLECTION);
      expect(restored[name]).toEqual(first.collections[name]);
    }
  });

  it('keeps tombstones and hostile payloads byte-identical', async () => {
    const harness = adapterRegistry.create();
    await seedThroughAdapter(harness.adapter);
    const first = await harness.adapter.export();

    await harness.adapter.deleteDatabase();
    await harness.adapter.import(first);
    const second = await harness.adapter.export();

    const tombstone = second.collections.activities.find(
      (record) => record.id === 'REC-activities-2',
    );
    const hostileRecord = second.collections.runReviews.find(
      (record) => record.id === 'REC-runReviews-3',
    );
    const hostile = hostileRecord === undefined ? undefined : asTestRecord(hostileRecord);

    expect(tombstone?.deletedAt).toBe(TOMBSTONE_AT);
    expect(tombstone?.updatedAt).toBe(TOMBSTONE_AT);
    expect(hostile?.note).toBe(XSS_PAYLOADS[0]);
    expect(hostile?.control).toBe(CONTROL_CHARACTERS);
    expect(hostile?.long).toBe(LONG_TEXT);
    expect(hostile?.nested).toEqual({ list: [1, 2, 3], deep: { a: true, b: null } });
  });
});

describe('AC-F03-8 — exportAll → empty database → importAll → exportAll', () => {
  it('reproduces the data on a database that never held it', async () => {
    const source = dexieRegistry.create();
    await seedDb(source.db, dataset());
    const first = await exportAll(source.db, FIXED_NOW);
    const sourceRows = await readDb(source.db);

    const target = dexieRegistry.create();
    const result = await importAll(target.db, first);
    const second = await exportAll(target.db, LATER_NOW);

    expect(result).toEqual({ added: TOTAL_RECORDS, updated: 0, deleted: 0, skipped: 0 });
    expect(second.checksum).toBe(first.checksum);
    expect(second.collections).toEqual(first.collections);
    expect(second.collections).toEqual(
      Object.fromEntries(
        ALL_COLLECTIONS.map((name) => [name, [...(sourceRows[name] ?? [])].sort(byId)]),
      ),
    );
    expect(await readDb(target.db)).toEqual(sourceRows);
  });

  it('reproduces the data after the source database is deleted', async () => {
    const source = dexieRegistry.create();
    await seedDb(source.db, dataset());
    const first = await exportAll(source.db, FIXED_NOW);
    const name = nextDatabaseName('coach-qa-f03-restored');

    await source.dispose();

    const target = dexieRegistry.create({ name });
    await importAll(target.db, first);
    const second = await exportAll(target.db, FIXED_NOW);

    expect(second.checksum).toBe(first.checksum);
    expect(second.collections).toEqual(first.collections);
  });

  it('a second import into the restored database skips everything (idempotent)', async () => {
    const source = dexieRegistry.create();
    await seedDb(source.db, dataset());
    const first = await exportAll(source.db, FIXED_NOW);

    const target = dexieRegistry.create();
    await importAll(target.db, first);
    const again = await importAll(target.db, first);
    const second = await exportAll(target.db, FIXED_NOW);

    expect(again).toEqual({ added: 0, updated: 0, deleted: 0, skipped: TOTAL_RECORDS });
    expect(second.checksum).toBe(first.checksum);
  });
});
