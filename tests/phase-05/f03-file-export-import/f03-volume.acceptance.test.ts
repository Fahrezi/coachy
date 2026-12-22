/**
 * F03 — volume and empty-database boundaries (AC-F03-11, card §Required Test
 * Coverage).
 *
 * Written from the card before reading the implementation: "500 records in each
 * of 14 collections export + dry-run + import correctly; an empty database
 * exports fourteen empty arrays with a valid checksum".
 *
 * Rows are seeded with `bulkPut` inside the harness (insertion order, no change
 * events), so the suite measures the export/import path and not the adapter's
 * serialized write queue.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { exportAll, importAll } from '../../../packages/storage/src/file-export';
import {
  ALL_COLLECTIONS,
  CHECKSUM_PATTERN,
  createDexieHarnessRegistry,
  FIXED_NOW,
  independentCanonicalJson,
  independentChecksum,
  makeIdSeries,
  makeRecordFor,
  readDb,
  seedDb,
} from './f03-fixtures';

const registry = createDexieHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

const PER_COLLECTION = 500;
const TOTAL = PER_COLLECTION * ALL_COLLECTIONS.length;

/** 500 rows in every collection: `REC-<collection>-0000` … `-0499`. */
function volumeDataset(): Parameters<typeof seedDb>[1] {
  const partial: Parameters<typeof seedDb>[1] = {};

  for (const name of ALL_COLLECTIONS) {
    partial[name] = makeIdSeries(PER_COLLECTION, `REC-${name}`).map((id, index) =>
      makeRecordFor(name, id, {
        updatedAt: new Date(Date.UTC(2026, 11, 6, 10, 0, index % 60)).toISOString(),
      }),
    );
  }

  return partial;
}

describe('AC-F03-11 — 500 records in each of fourteen collections', () => {
  it('exports every record of every collection', async () => {
    const harness = registry.create();
    await seedDb(harness.db, volumeDataset());

    const blob = await exportAll(harness.db, FIXED_NOW);

    expect(Object.keys(blob.collections)).toHaveLength(14);
    for (const name of ALL_COLLECTIONS) {
      expect(blob.collections[name], `${name} must export 500 records`).toHaveLength(
        PER_COLLECTION,
      );
      expect(blob.collections[name][0].id).toBe(`REC-${name}-0000`);
      expect(blob.collections[name][PER_COLLECTION - 1].id).toBe(
        `REC-${name}-${String(PER_COLLECTION - 1).padStart(4, '0')}`,
      );
    }
    expect(blob.checksum).toMatch(CHECKSUM_PATTERN);
    expect(blob.checksum).toBe(independentChecksum(blob));
  });

  it('reports every record as added in a dry run and writes nothing', async () => {
    const source = registry.create();
    await seedDb(source.db, volumeDataset());
    const blob = await exportAll(source.db, FIXED_NOW);
    const target = registry.create();

    const result = await importAll(target.db, blob, { dryRun: true });

    expect(result).toEqual({ added: TOTAL, updated: 0, deleted: 0, skipped: 0 });
    expect(await readDb(target.db)).toEqual(
      Object.fromEntries(ALL_COLLECTIONS.map((name) => [name, []])),
    );
  });

  it('imports all seven thousand records and re-exports identical data', async () => {
    const source = registry.create();
    await seedDb(source.db, volumeDataset());
    const first = await exportAll(source.db, FIXED_NOW);
    const sourceRows = await readDb(source.db);
    const target = registry.create();

    const result = await importAll(target.db, first);
    const second = await exportAll(target.db, FIXED_NOW);

    expect(result).toEqual({ added: TOTAL, updated: 0, deleted: 0, skipped: 0 });
    expect(second.checksum).toBe(first.checksum);
    expect(independentCanonicalJson(second)).toBe(independentCanonicalJson(first));
    expect(await readDb(target.db)).toEqual(sourceRows);
    expect(await target.db.table('activities').count()).toBe(PER_COLLECTION);
  });

  it('skips all seven thousand records on an immediate re-import', async () => {
    const harness = registry.create();
    await seedDb(harness.db, volumeDataset());
    const blob = await exportAll(harness.db, FIXED_NOW);

    await expect(importAll(harness.db, blob)).resolves.toEqual({
      added: 0,
      updated: 0,
      deleted: 0,
      skipped: TOTAL,
    });
  });
});

describe('AC-F03-11 — the empty database boundary', () => {
  it('exports fourteen empty arrays with a valid checksum', async () => {
    const harness = registry.create();

    const blob = await exportAll(harness.db, FIXED_NOW);

    expect(Object.keys(blob.collections)).toHaveLength(14);
    for (const name of ALL_COLLECTIONS) {
      expect(Array.isArray(blob.collections[name])).toBe(true);
      expect(blob.collections[name]).toHaveLength(0);
    }
    expect(blob.checksum).toMatch(CHECKSUM_PATTERN);
    expect(blob.checksum).toBe(independentChecksum(blob));
  });

  it('imports an empty export without writing anything', async () => {
    const source = registry.create();
    const empty = await exportAll(source.db, FIXED_NOW);
    const target = registry.create();
    await seedDb(target.db, { activities: [makeRecordFor('activities', 'REC-keep')] });

    const result = await importAll(target.db, empty);

    expect(result).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 0 });
    expect(await target.db.table('activities').count()).toBe(1);
    expect((await exportAll(target.db, FIXED_NOW)).checksum).toBe(
      independentChecksum(await exportAll(target.db, FIXED_NOW)),
    );
  });

  it('round-trips the single-record boundary', async () => {
    const source = registry.create();
    await seedDb(source.db, { advice: [makeRecordFor('advice', 'REC-only')] });
    const first = await exportAll(source.db, FIXED_NOW);
    const target = registry.create();

    await importAll(target.db, first);
    const second = await exportAll(target.db, FIXED_NOW);

    expect(second.checksum).toBe(first.checksum);
    expect(second.collections.advice).toHaveLength(1);
    expect(second.collections.profile).toEqual([]);
  });
});
