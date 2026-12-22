/**
 * F03 — import counters (AC-F03-3, REQ-F03-3, DR-68).
 *
 * Written from the card before reading the implementation:
 *   - no existing row with that id -> `added`;
 *   - existing row and incoming `updatedAt` **later** -> `deleted` when the
 *     incoming record is a tombstone, otherwise `updated`;
 *   - existing row and incoming `updatedAt` earlier or **equal** -> `skipped`;
 *   - `added + updated + deleted + skipped` equals the number of records in the
 *     blob.
 *
 * Instants are compared as instants (the storage layer's contract, `DR-66`), so
 * the numeric-offset and millisecond-vs-second cases below are a bite control
 * against a lexicographic string comparison.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { importAll } from '../../../packages/storage/src/file-export';
import {
  ALL_COLLECTIONS,
  createDexieHarnessRegistry,
  type DexieHarness,
  makeBlob,
  makeRecord,
  makeRecordFor,
  recordCount,
  seedDb,
} from './f03-fixtures';

const registry = createDexieHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

const EARLY = '2026-12-06T09:30:00Z';
const LATE = '2026-12-06T10:30:00Z';

interface Row {
  id: string;
  stored: ReturnType<typeof makeRecord> | null;
  incoming: ReturnType<typeof makeRecord>;
}

/** The full add/update/delete/skip matrix of REQ-F03-3, one row per rule. */
const MATRIX: Row[] = [
  {
    id: 'REC-add-live',
    stored: null,
    incoming: makeRecord('REC-add-live', { updatedAt: LATE }),
  },
  {
    id: 'REC-add-tombstone',
    stored: null,
    incoming: makeRecord('REC-add-tombstone', { updatedAt: LATE, deletedAt: LATE }),
  },
  {
    id: 'REC-update-live',
    stored: makeRecord('REC-update-live', { updatedAt: EARLY, note: 'stored' }),
    incoming: makeRecord('REC-update-live', { updatedAt: LATE, note: 'incoming' }),
  },
  {
    id: 'REC-delete-live',
    stored: makeRecord('REC-delete-live', { updatedAt: EARLY }),
    incoming: makeRecord('REC-delete-live', { updatedAt: LATE, deletedAt: LATE }),
  },
  {
    id: 'REC-tombstone-to-live',
    stored: makeRecord('REC-tombstone-to-live', { updatedAt: EARLY, deletedAt: EARLY }),
    incoming: makeRecord('REC-tombstone-to-live', { updatedAt: LATE }),
  },
  {
    id: 'REC-tombstone-to-tombstone',
    stored: makeRecord('REC-tombstone-to-tombstone', { updatedAt: EARLY, deletedAt: EARLY }),
    incoming: makeRecord('REC-tombstone-to-tombstone', { updatedAt: LATE, deletedAt: LATE }),
  },
  {
    id: 'REC-skip-earlier',
    stored: makeRecord('REC-skip-earlier', { updatedAt: LATE, note: 'stored' }),
    incoming: makeRecord('REC-skip-earlier', { updatedAt: EARLY, note: 'incoming' }),
  },
  {
    id: 'REC-skip-equal',
    stored: makeRecord('REC-skip-equal', { updatedAt: LATE, note: 'stored' }),
    incoming: makeRecord('REC-skip-equal', { updatedAt: LATE, note: 'incoming' }),
  },
  {
    id: 'REC-skip-equal-tombstone',
    stored: makeRecord('REC-skip-equal-tombstone', { updatedAt: LATE }),
    incoming: makeRecord('REC-skip-equal-tombstone', { updatedAt: LATE, deletedAt: LATE }),
  },
  {
    id: 'REC-skip-earlier-tombstone',
    stored: makeRecord('REC-skip-earlier-tombstone', { updatedAt: LATE, deletedAt: LATE }),
    incoming: makeRecord('REC-skip-earlier-tombstone', { updatedAt: EARLY }),
  },
];

async function seedAndImport(
  harness: DexieHarness,
  rows: Row[],
): Promise<Awaited<ReturnType<typeof importAll>>> {
  const stored = rows
    .map((row) => row.stored)
    .filter((record): record is NonNullable<Row['stored']> => record !== null);
  await seedDb(harness.db, { activities: stored });

  const blob = makeBlob({ activities: rows.map((row) => row.incoming) });

  return importAll(harness.db, blob);
}

describe('AC-F03-3 — the add/update/delete/skip matrix', () => {
  it('counts exactly added 2, updated 2, deleted 2, skipped 4', async () => {
    const harness = registry.create();

    const result = await seedAndImport(harness, MATRIX);

    expect(result).toEqual({ added: 2, updated: 2, deleted: 2, skipped: 4 });
  });

  it('returns exactly the four contracted counters and nothing else', async () => {
    const harness = registry.create();

    const result = await seedAndImport(harness, MATRIX);

    expect(Object.keys(result).sort()).toEqual(['added', 'deleted', 'skipped', 'updated']);
    for (const value of Object.values(result)) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it('the four counters sum to the number of records in the blob', async () => {
    const harness = registry.create();
    const blob = makeBlob({ activities: MATRIX.map((row) => row.incoming) });

    const result = await importAll(harness.db, blob);

    expect(result.added + result.updated + result.deleted + result.skipped).toBe(
      recordCount(blob.collections),
    );
    expect(recordCount(blob.collections)).toBe(MATRIX.length);
  });

  it('applies added, updated and deleted rows, and leaves skipped rows untouched', async () => {
    const harness = registry.create();

    await seedAndImport(harness, MATRIX);

    const byId = new Map(MATRIX.map((row) => [row.id, row]));
    for (const id of byId.keys()) {
      const storedRow = await harness.db.table('activities').get(id);
      expect(storedRow, `${id} must exist`).toBeDefined();
    }

    expect(await harness.db.table('activities').get('REC-add-live')).toEqual(
      byId.get('REC-add-live')?.incoming,
    );
    expect(await harness.db.table('activities').get('REC-add-tombstone')).toEqual(
      byId.get('REC-add-tombstone')?.incoming,
    );
    expect(await harness.db.table('activities').get('REC-update-live')).toEqual(
      byId.get('REC-update-live')?.incoming,
    );
    expect(await harness.db.table('activities').get('REC-delete-live')).toEqual(
      byId.get('REC-delete-live')?.incoming,
    );
    expect(await harness.db.table('activities').get('REC-tombstone-to-live')).toEqual(
      byId.get('REC-tombstone-to-live')?.incoming,
    );
    expect(await harness.db.table('activities').get('REC-tombstone-to-tombstone')).toEqual(
      byId.get('REC-tombstone-to-tombstone')?.incoming,
    );

    // Skipped rows keep every stored byte, including the payload the blob tried
    // to overwrite (a skip that still wrote would flip `note`).
    for (const id of [
      'REC-skip-earlier',
      'REC-skip-equal',
      'REC-skip-equal-tombstone',
      'REC-skip-earlier-tombstone',
    ]) {
      expect(await harness.db.table('activities').get(id), `${id} must be the stored row`).toEqual(
        byId.get(id)?.stored,
      );
    }
  });
});

describe('AC-F03-3 — boundaries', () => {
  it('a tombstone for a missing id counts as added', async () => {
    const harness = registry.create();

    const result = await importAll(
      harness.db,
      makeBlob({
        activities: [makeRecord('REC-ghost', { updatedAt: LATE, deletedAt: LATE })],
      }),
    );

    expect(result).toEqual({ added: 1, updated: 0, deleted: 0, skipped: 0 });
    expect(await harness.db.table('activities').get('REC-ghost')).toEqual(
      makeRecord('REC-ghost', { updatedAt: LATE, deletedAt: LATE }),
    );
  });

  it('an empty blob counts nothing and writes nothing', async () => {
    const harness = registry.create();

    const result = await importAll(harness.db, makeBlob());

    expect(result).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 0 });
    for (const name of ALL_COLLECTIONS) {
      expect(await harness.db.table(name).count()).toBe(0);
    }
  });

  it('importing the same blob twice skips every record the second time', async () => {
    const harness = registry.create();
    const blob = makeBlob({
      activities: [
        makeRecord('REC-0001', { updatedAt: LATE }),
        makeRecord('REC-0002', { updatedAt: LATE, deletedAt: LATE }),
      ],
    });

    await expect(importAll(harness.db, blob)).resolves.toEqual({
      added: 2,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
    await expect(importAll(harness.db, blob)).resolves.toEqual({
      added: 0,
      updated: 0,
      deleted: 0,
      skipped: 2,
    });
  });

  it('handles one record in each of the fourteen collections', async () => {
    const harness = registry.create();
    const partial = Object.fromEntries(
      ALL_COLLECTIONS.map((name) => [name, [makeRecordFor(name, `REC-${name}`)]]),
    ) as Parameters<typeof makeBlob>[0];

    const result = await importAll(harness.db, makeBlob(partial));

    expect(result).toEqual({ added: 14, updated: 0, deleted: 0, skipped: 0 });
    for (const name of ALL_COLLECTIONS) {
      expect(await harness.db.table(name).count(), `${name} must hold its row`).toBe(1);
    }
  });

  it('counts the same ids independently in different collections', async () => {
    const harness = registry.create();
    const shared = makeRecord('REC-shared', { updatedAt: LATE });

    const result = await importAll(harness.db, makeBlob({ activities: [shared], plans: [shared] }));

    expect(result).toEqual({ added: 2, updated: 0, deleted: 0, skipped: 0 });
  });
});

describe('AC-F03-3 — instants are compared as instants, not as strings', () => {
  it('treats a numerically later local time in an earlier offset as earlier (skipped)', async () => {
    const harness = registry.create();
    // 11:00+02:00 == 09:00Z, i.e. strictly earlier than the stored 10:00Z even
    // though the string sorts after it.
    await seedDb(harness.db, {
      activities: [makeRecord('REC-offset-early', { updatedAt: '2026-12-06T10:00:00Z' })],
    });

    const result = await importAll(
      harness.db,
      makeBlob({
        activities: [makeRecord('REC-offset-early', { updatedAt: '2026-12-06T11:00:00+02:00' })],
      }),
    );

    expect(result).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 1 });
  });

  it('treats a numerically earlier local time in a later offset as later (updated)', async () => {
    const harness = registry.create();
    // 09:00-05:00 == 14:00Z, i.e. strictly later than the stored 10:00Z even
    // though the string sorts before it.
    await seedDb(harness.db, {
      activities: [makeRecord('REC-offset-late', { updatedAt: '2026-12-06T10:00:00Z' })],
    });

    const result = await importAll(
      harness.db,
      makeBlob({
        activities: [makeRecord('REC-offset-late', { updatedAt: '2026-12-06T09:00:00-05:00' })],
      }),
    );

    expect(result).toEqual({ added: 0, updated: 1, deleted: 0, skipped: 0 });
  });

  it('treats second precision and millisecond precision of the same instant as equal (skipped)', async () => {
    const harness = registry.create();
    await seedDb(harness.db, {
      activities: [makeRecord('REC-precision', { updatedAt: '2026-12-06T10:00:00.000Z' })],
    });

    const result = await importAll(
      harness.db,
      makeBlob({
        activities: [makeRecord('REC-precision', { updatedAt: '2026-12-06T10:00:00Z' })],
      }),
    );

    expect(result).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 1 });
  });

  it('an equal instant never overwrites a tombstone with a live record', async () => {
    const harness = registry.create();
    const stored = makeRecord('REC-tie', { updatedAt: LATE, deletedAt: LATE });
    await seedDb(harness.db, { activities: [stored] });

    const result = await importAll(
      harness.db,
      makeBlob({ activities: [makeRecord('REC-tie', { updatedAt: LATE })] }),
    );

    expect(result).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 1 });
    expect(await harness.db.table('activities').get('REC-tie')).toEqual(stored);
  });
});
