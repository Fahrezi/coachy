/**
 * F03 — export covers all fourteen collections (AC-F03-1, REQ-F03-1, DR-68).
 *
 * Written from the card before reading the implementation: `export()` returns an
 * `ExportBlob` with `schemaVersion === STORAGE_SCHEMA_VERSION` (2),
 * `exportedAt === now()`, a `sha256:` checksum, and `collections` holding **all
 * fourteen** `COLLECTION_NAMES` keys (empty arrays included) with every record
 * verbatim — tombstones and extra own fields kept — sorted by `id` code-unit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { exportAll } from '../../../packages/storage/src/file-export';
import { STORAGE_SCHEMA_VERSION } from '../../../packages/storage/src/schema';
import { COLLECTION_NAMES } from '../../../packages/storage/src/types';
import {
  ALL_COLLECTIONS,
  asTestRecord,
  CODE_UNIT_IDS,
  CODE_UNIT_IDS_SORTED,
  CONTROL_CHARACTERS,
  FIXED_NOW,
  LATER_MS,
  LATER_NOW,
  LONG_TEXT,
  XSS_PAYLOADS,
  CHECKSUM_PATTERN,
  independentChecksum,
  createDexieHarnessRegistry,
  createHarnessRegistry,
  makeRecord,
  makeRecordFor,
  seedDb,
  sortById,
} from './f03-fixtures';

const dexieRegistry = createDexieHarnessRegistry();
const adapterRegistry = createHarnessRegistry();

afterEach(async () => {
  await Promise.all([dexieRegistry.disposeAll(), adapterRegistry.disposeAll()]);
});

describe('AC-F03-1 — the blob envelope', () => {
  it('pins STORAGE_SCHEMA_VERSION at 2 and exports that exact version', async () => {
    const { db } = dexieRegistry.create();

    const blob = await exportAll(db, FIXED_NOW);

    expect(STORAGE_SCHEMA_VERSION).toBe(2);
    expect(blob.schemaVersion).toBe(2);
  });

  it('stamps exportedAt with the `now` argument, byte for byte', async () => {
    const { db } = dexieRegistry.create();

    expect((await exportAll(db, FIXED_NOW)).exportedAt).toBe(FIXED_NOW);
    expect((await exportAll(db, LATER_NOW)).exportedAt).toBe(LATER_NOW);
  });

  it('carries a checksum in the contracted shape', async () => {
    const { db } = dexieRegistry.create();

    const blob = await exportAll(db, FIXED_NOW);

    expect(blob.checksum).toMatch(CHECKSUM_PATTERN);
    expect(blob.checksum).toBe(independentChecksum(blob));
  });

  it('exports exactly the four contracted top-level keys and nothing else', async () => {
    const { db } = dexieRegistry.create();

    const blob = await exportAll(db, FIXED_NOW);

    expect(Object.keys(blob).sort()).toEqual([
      'checksum',
      'collections',
      'exportedAt',
      'schemaVersion',
    ]);
  });
});

describe('AC-F03-1 — all fourteen collections, empty arrays included', () => {
  it('keys collections with exactly the fourteen contracted names', async () => {
    const { db } = dexieRegistry.create();

    const blob = await exportAll(db, FIXED_NOW);

    expect(Object.keys(blob.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    expect(Object.keys(blob.collections)).toHaveLength(14);
    expect([...COLLECTION_NAMES]).toEqual([...ALL_COLLECTIONS]);
  });

  it('an empty database exports fourteen empty arrays and a valid checksum', async () => {
    const { db } = dexieRegistry.create();

    const blob = await exportAll(db, FIXED_NOW);

    for (const name of ALL_COLLECTIONS) {
      expect(blob.collections[name], `${name} must be an empty array`).toEqual([]);
    }
    expect(blob.checksum).toMatch(CHECKSUM_PATTERN);
    expect(blob.checksum).toBe(independentChecksum(blob));
  });

  it('a collection with no rows stays an empty array while its neighbours carry data', async () => {
    const { db } = dexieRegistry.create();
    await seedDb(db, {
      activities: [makeRecord('REC-0001')],
      drafts: [makeRecordFor('drafts', 'REC-0002')],
    });

    const blob = await exportAll(db, FIXED_NOW);

    expect(blob.collections.activities).toHaveLength(1);
    expect(blob.collections.runReviews).toEqual([]);
    expect(blob.collections.weeklyReviews).toEqual([]);
    expect(blob.collections.drafts).toHaveLength(1);
  });
});

describe('AC-F03-1 — records are exported verbatim', () => {
  it('keeps tombstones with their deletedAt and updatedAt', async () => {
    const harness = adapterRegistry.create();
    const seeded = makeRecord('REC-tomb', { deletedAt: null });

    await harness.adapter.write('activities', seeded);
    await harness.adapter.delete('activities', 'REC-tomb');
    const stored = await harness.adapter.read('activities', 'REC-tomb');

    const blob = await harness.adapter.export();

    expect(stored).not.toBeNull();
    expect(blob.collections.activities).toHaveLength(1);
    expect(blob.collections.activities[0]).toEqual(stored);
    expect(blob.collections.activities[0].deletedAt).toBe(FIXED_NOW);
  });

  it('keeps extra own fields, nested payloads and hostile text verbatim', async () => {
    const { db } = dexieRegistry.create();
    const hostile = makeRecordFor('runReviews', 'REC-hostile', {
      note: XSS_PAYLOADS[0],
      control: CONTROL_CHARACTERS,
      long: LONG_TEXT,
      nested: { list: [1, 'two', { three: true }], payload: XSS_PAYLOADS[1] },
      falsy: { zero: 0, empty: '', off: false, nothing: null },
    });
    await seedDb(db, { runReviews: [hostile] });

    const blob = await exportAll(db, FIXED_NOW);

    expect(blob.collections.runReviews).toHaveLength(1);
    expect(blob.collections.runReviews[0]).toEqual(hostile);
    const exported = asTestRecord(blob.collections.runReviews[0]);
    expect(exported.note).toBe(XSS_PAYLOADS[0]);
    expect(exported.long).toBe(LONG_TEXT);
    expect(exported.nested).toEqual(hostile.nested);
  });

  it('copies every record of every collection, with the payload field sets intact', async () => {
    const { db } = dexieRegistry.create();
    const seeded = Object.fromEntries(
      ALL_COLLECTIONS.map((name) => [name, [makeRecordFor(name, `REC-${name}-1`)]]),
    ) as Record<(typeof ALL_COLLECTIONS)[number], ReturnType<typeof makeRecord>[]>;
    await seedDb(db, seeded);

    const blob = await exportAll(db, FIXED_NOW);

    for (const name of ALL_COLLECTIONS) {
      expect(blob.collections[name], `${name} must carry its one record`).toEqual(seeded[name]);
    }
  });
});

describe('AC-F03-1 — records are id-sorted by code unit', () => {
  it('sorts within a collection regardless of insertion order', async () => {
    const { db } = dexieRegistry.create();
    const reversed = [...CODE_UNIT_IDS].reverse().map((id) => makeRecord(id));
    await seedDb(db, { activities: reversed });

    const blob = await exportAll(db, FIXED_NOW);

    expect(blob.collections.activities.map((record) => record.id)).toEqual([
      ...CODE_UNIT_IDS_SORTED,
    ]);
  });

  it('keeps the id order of every collection when several hold data', async () => {
    const { db } = dexieRegistry.create();
    const reversed = [...CODE_UNIT_IDS].reverse().map((id) => makeRecordFor('weeklyReviews', id));
    await seedDb(db, { activities: reversed, weeklyReviews: reversed });

    const blob = await exportAll(db, FIXED_NOW);

    expect(blob.collections.activities.map((record) => record.id)).toEqual([
      ...CODE_UNIT_IDS_SORTED,
    ]);
    expect(blob.collections.weeklyReviews.map((record) => record.id)).toEqual([
      ...CODE_UNIT_IDS_SORTED,
    ]);
  });
});

describe('AC-F03-1 — export is a read-only operation', () => {
  it('writes nothing and emits no change event', async () => {
    const harness = adapterRegistry.create();
    const events = harness.recordEvents();
    const seeded = makeRecord('REC-seeded');

    await harness.adapter.write('settings', seeded);
    await events.waitForCount(1);
    const before = await harness.adapter.read('settings');

    const blob = await harness.adapter.export();

    await expect(harness.adapter.read('settings')).resolves.toEqual(before);
    expect(blob.collections.settings).toEqual(sortById([seeded]));
    expect(events.events.map((event) => event.id)).toEqual(['REC-seeded']);
  });

  it('can be called twice with the same instant and produces the same checksum', async () => {
    const { db } = dexieRegistry.create();
    await seedDb(db, { plans: [makeRecord('REC-0002'), makeRecord('REC-0001')] });

    const first = await exportAll(db, FIXED_NOW);
    const second = await exportAll(db, FIXED_NOW);

    expect(second).toEqual(first);
  });

  it('does not depend on the clock it was not given: a later `now` changes only exportedAt', async () => {
    const { db } = dexieRegistry.create();
    await seedDb(db, { plans: [makeRecord('REC-0001')] });

    const early = await exportAll(db, FIXED_NOW);
    const late = await exportAll(db, LATER_NOW);

    expect(late.exportedAt).toBe(LATER_NOW);
    expect(late.exportedAt).not.toBe(early.exportedAt);
    expect(late.collections).toEqual(early.collections);
    expect(late.checksum).toBe(early.checksum);
    expect(LATER_MS).toBeGreaterThan(0);
  });
});
