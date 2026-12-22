/**
 * F03 — corrupt and checksum-mismatched imports never change data (AC-F03-6,
 * REQ-F03-6, DR-68).
 *
 * Written from the card before reading the implementation: a corrupt,
 * truncated, tampered or checksum-mismatched blob is rejected **without
 * changing existing data** — proven by export equality (same checksum and same
 * canonical bytes), identical row counts and zero change events — and the
 * database stays usable afterwards.
 *
 * The only corruption here is in-memory fixture data; nothing is written to the
 * repository or to a committed file.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { exportAll, importAll } from '../../../packages/storage/src/file-export';
import type { ExportBlob, SyncableRecord } from '../../../packages/storage/src/types';
import {
  captureError,
  countsOf,
  createDexieHarnessRegistry,
  createHarnessRegistry,
  FIXED_NOW,
  independentCanonicalJson,
  independentChecksum,
  makeBlob,
  makeRecord,
  makeRecordFor,
  nameOf,
  readAdapter,
  readDb,
  seedDb,
  type AdapterHarness,
} from './f03-fixtures';

const adapterRegistry = createHarnessRegistry();
const dexieRegistry = createDexieHarnessRegistry();

afterEach(async () => {
  await adapterRegistry.disposeAll();
  await dexieRegistry.disposeAll();
});

/** A populated database: base rows, a tombstone, a review payload, a second table. */
async function seedAdapter(harness: AdapterHarness): Promise<void> {
  await harness.adapter.write('activities', makeRecord('REC-0001', { note: 'steady' }));
  await harness.adapter.write('activities', makeRecord('REC-0002'));
  await harness.adapter.write('runReviews', makeRecordFor('runReviews', 'REC-review'));
  await harness.adapter.write('settings', makeRecord('REC-settings'));
  await harness.adapter.delete('activities', 'REC-0002');
}

interface Snapshot {
  checksum: string;
  canonical: string;
  counts: ReturnType<typeof countsOf>;
  activities: SyncableRecord[];
}

async function snapshotOf(harness: AdapterHarness): Promise<Snapshot> {
  const blob = await harness.adapter.export();

  return {
    checksum: blob.checksum,
    canonical: independentCanonicalJson(blob),
    counts: countsOf(await readAdapter(harness.adapter)),
    activities: await harness.adapter.read('activities'),
  };
}

/** Every corrupt variant, built from a real export of the seeded database. */
async function corruptVariants(
  harness: AdapterHarness,
): Promise<{ label: string; blob: unknown }[]> {
  const honest = await harness.adapter.export();
  const zeroed = { ...honest, checksum: `sha256:${'0'.repeat(64)}` };
  const tampered = {
    ...honest,
    collections: {
      ...honest.collections,
      activities: honest.collections.activities.map((record) => ({
        ...record,
        note: 'tampered after the checksum was computed',
      })),
    },
  };
  const withExtraCollection = {
    ...honest,
    collections: { ...honest.collections, ghostTable: [] },
  };
  const withMissingCollection = { ...honest, collections: { ...honest.collections } };
  delete (withMissingCollection.collections as Record<string, unknown>).drafts;
  const duplicate = {
    ...honest,
    collections: {
      ...honest.collections,
      plans: [makeRecord('REC-dup'), makeRecord('REC-dup')],
    },
  };

  return [
    { label: 'a checksum replaced with zeros', blob: zeroed },
    { label: 'a body tampered after the checksum was computed', blob: tampered },
    { label: 'truncated JSON text', blob: JSON.stringify(honest).slice(0, 200) },
    { label: 'plain non-JSON text', blob: 'this is not an export file' },
    { label: 'an empty string', blob: '' },
    { label: 'a byte-mangled copy of the export', blob: `${JSON.stringify(honest)}\u0000` },
    { label: 'an export with an extra collection key', blob: withExtraCollection },
    { label: 'an export missing a collection key', blob: withMissingCollection },
    { label: 'an export with a duplicate id', blob: duplicate },
    { label: 'an export whose exportedAt was blanked', blob: { ...honest, exportedAt: null } },
    {
      label: 'a valid body restamped for a future schemaVersion',
      blob: { ...honest, schemaVersion: honest.schemaVersion + 1 },
    },
    {
      label: 'a blob whose checksum belongs to other data',
      blob: { ...honest, checksum: independentChecksum(makeBlob()) },
    },
    {
      label: 'the honest body with its checksum stripped',
      blob: { ...honest, checksum: undefined },
    },
  ];
}

describe('AC-F03-6 — a corrupt import is rejected and existing data is byte-identical', () => {
  it('rejects every corrupt variant with ImportValidationError', async () => {
    const harness = adapterRegistry.create();
    await seedAdapter(harness);

    for (const variant of await corruptVariants(harness)) {
      const error = await captureError(() =>
        harness.adapter.import(variant.blob as unknown as ExportBlob),
      );

      expect(error, `variant "${variant.label}" must reject`).toBeInstanceOf(Error);
      expect(nameOf(error), `variant "${variant.label}"`).toBe('ImportValidationError');
    }
  });

  it('leaves the export byte-identical after every rejection', async () => {
    const harness = adapterRegistry.create();
    await seedAdapter(harness);
    const before = await snapshotOf(harness);
    const events = harness.recordEvents();

    for (const variant of await corruptVariants(harness)) {
      await captureError(() => harness.adapter.import(variant.blob as unknown as ExportBlob));
    }

    const after = await snapshotOf(harness);

    expect(after.checksum).toBe(before.checksum);
    expect(after.canonical).toBe(before.canonical);
    expect(after.counts).toEqual(before.counts);
    expect(after.activities).toEqual(before.activities);
    expect(events.events).toEqual([]);
  });

  it('leaves the tombstone and the review payload untouched', async () => {
    const harness = adapterRegistry.create();
    await seedAdapter(harness);
    const before = await harness.adapter.export();
    const events = harness.recordEvents();

    for (const variant of await corruptVariants(harness)) {
      await captureError(() => harness.adapter.import(variant.blob as unknown as ExportBlob));
    }

    await expect(harness.adapter.read('activities', 'REC-0002')).resolves.toEqual(
      before.collections.activities.find((record) => record.id === 'REC-0002'),
    );
    await expect(harness.adapter.read('runReviews', 'REC-review')).resolves.toEqual(
      before.collections.runReviews.find((record) => record.id === 'REC-review'),
    );
    expect(events.events).toEqual([]);
  });

  it('leaves the database usable: a write after a rejected import still commits and emits', async () => {
    const harness = adapterRegistry.create();
    await seedAdapter(harness);
    const events = harness.recordEvents();

    for (const variant of await corruptVariants(harness)) {
      await captureError(() => harness.adapter.import(variant.blob as unknown as ExportBlob));
    }

    await harness.adapter.write('laps', makeRecord('REC-after'));
    await events.waitForCount(1);

    await expect(harness.adapter.read('laps', 'REC-after')).resolves.toEqual(
      makeRecord('REC-after'),
    );
    expect(events.events).toEqual([{ collection: 'laps', id: 'REC-after', type: 'write' }]);
  });
});

describe('AC-F03-6 — the same guarantee on the module path (plain Dexie handle)', () => {
  it('a tampered body changes no row on any of the fourteen collections', async () => {
    const harness = dexieRegistry.create();
    const seeded = Object.fromEntries(
      [...(['activities', 'plans', 'runReviews', 'drafts'] as const)].map((name) => [
        name,
        [makeRecordFor(name, `REC-${name}`)],
      ]),
    ) as Parameters<typeof seedDb>[1];
    await seedDb(harness.db, seeded);

    const before = await exportAll(harness.db, FIXED_NOW);
    const beforeRows = await readDb(harness.db);
    const tampered = {
      ...before,
      collections: {
        ...before.collections,
        activities: [...before.collections.activities, makeRecord('REC-injected')],
      },
    };

    const error = await captureError(() => importAll(harness.db, tampered));

    expect(nameOf(error)).toBe('ImportValidationError');
    expect((await exportAll(harness.db, FIXED_NOW)).checksum).toBe(before.checksum);
    expect(await readDb(harness.db)).toEqual(beforeRows);
    await expect(harness.db.table('activities').get('REC-injected')).resolves.toBeUndefined();
    for (const name of Object.keys(seeded)) {
      expect(await harness.db.table(name).count(), `${name} must keep one row`).toBe(1);
    }
  });

  it('a checksum-stripped blob writes nothing even though its body is plausible', async () => {
    const harness = dexieRegistry.create();
    await seedDb(harness.db, { activities: [makeRecord('REC-0001', { note: 'stored' })] });
    const before = await exportAll(harness.db, FIXED_NOW);
    const stripped = {
      schemaVersion: before.schemaVersion,
      exportedAt: before.exportedAt,
      collections: {
        ...before.collections,
        activities: [
          makeRecord('REC-0001', { note: 'incoming', updatedAt: '2026-12-07T00:00:00Z' }),
        ],
      },
    };

    const error = await captureError(() => importAll(harness.db, stripped));

    expect(nameOf(error)).toBe('ImportValidationError');
    await expect(harness.db.table('activities').get('REC-0001')).resolves.toEqual(
      makeRecord('REC-0001', { note: 'stored' }),
    );
  });
});
