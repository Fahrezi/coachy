import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';

import {
  canonicalExportJson,
  checksumOf,
  exportAll,
  importAll,
  ImportValidationError,
} from './file-export';
import { applySchema } from './schema';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type SyncableRecord,
} from './types';

const NOW = '2026-03-01T08:00:00.000Z';
const LATER = '2026-03-01T09:00:00.000Z';
const LATER_STILL = '2026-03-02T08:00:00.000Z';

const opened: Dexie[] = [];

/**
 * Test harness DB. `IDBKeyRange` is test-only (`fake-indexeddb`): the tests use
 * `Table.toArray()`/`count()` for assertions. The production paths under test
 * (`exportAll`, `importAll`) never need a key range, and `local-adapter.test.ts`
 * proves the same code with an injected `IDBFactory` only.
 */
function newDb(name: string): Dexie {
  const db = new Dexie(name, { indexedDB: new IDBFactory(), IDBKeyRange });
  applySchema(db);
  opened.push(db);
  return db;
}

afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await db.delete();
  }
});

function makeRecord(overrides: Partial<SyncableRecord> & { id: string }): SyncableRecord {
  return {
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

function emptyCollections(): Record<CollectionName, SyncableRecord[]> {
  const collections = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    collections[name] = [];
  }
  return collections;
}

function withRecords(
  entries: Partial<Record<CollectionName, SyncableRecord[]>>,
): Record<CollectionName, SyncableRecord[]> {
  return { ...emptyCollections(), ...entries };
}

/** A blob with a correct checksum, for import-side tests. */
async function signed(
  collections: Record<CollectionName, SyncableRecord[]>,
  overrides: Partial<ExportBlob> = {},
): Promise<ExportBlob> {
  const schemaVersion = overrides.schemaVersion ?? 2;
  return {
    schemaVersion,
    exportedAt: overrides.exportedAt ?? NOW,
    checksum: overrides.checksum ?? (await checksumOf({ schemaVersion, collections })),
    collections,
  };
}

async function seed(
  db: Dexie,
  collection: CollectionName,
  ...rows: SyncableRecord[]
): Promise<void> {
  for (const row of rows) {
    await db.table<SyncableRecord, string>(collection).put(row);
  }
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
    return null;
  } catch (caught: unknown) {
    return caught;
  }
}

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Independent SHA-256 of a caller-supplied string (the documented formula). */
async function sha256Hex(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

describe('exportAll', () => {
  it('AC-F03-1: exports the fourteen empty collections with version, instant and checksum', async () => {
    const db = newDb('f03-empty');

    const blob = await exportAll(db, NOW);

    expect(Object.keys(blob.collections)).toEqual([...COLLECTION_NAMES]);
    expect(Object.keys(blob.collections)).toHaveLength(14);
    for (const name of COLLECTION_NAMES) {
      expect(blob.collections[name]).toEqual([]);
    }
    expect(blob.schemaVersion).toBe(2);
    expect(blob.exportedAt).toBe(NOW);
    expect(blob.checksum).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(blob.checksum).toBe(await checksumOf(blob));
  });

  it('AC-F03-1: keeps tombstones and extra fields verbatim and sorts records by id', async () => {
    const db = newDb('f03-populated');
    const review = {
      ...makeRecord({ id: 'r2', updatedAt: LATER, deletedAt: LATER }),
      notes: '<script>alert(1)</script>',
      nested: { list: [1, 2, 3] },
    };
    await db.table<SyncableRecord, string>('runReviews').put(review);
    await seed(db, 'plans', makeRecord({ id: 'p3' }), makeRecord({ id: 'p1' }));

    const blob = await exportAll(db, LATER_STILL);

    expect(blob.collections.plans.map((row) => row.id)).toEqual(['p1', 'p3']);
    expect(blob.collections.runReviews[0]).toEqual(review);
    expect(blob.collections.profile).toEqual([]);
    expect(blob.exportedAt).toBe(LATER_STILL);
  });
});

describe('canonicalExportJson / checksumOf', () => {
  it('AC-F03-2: canonical JSON sorts keys recursively, keeps array order and no whitespace', () => {
    const record = makeRecord({ id: 'a1' });
    const collections = {
      advice: [record],
      plans: [],
    } as unknown as Record<CollectionName, SyncableRecord[]>;

    const canonical = canonicalExportJson({ schemaVersion: 2, collections });

    expect(canonical).toBe(
      '{"collections":{"advice":[{"createdAt":"2026-03-01T08:00:00.000Z","deletedAt":null,' +
        '"id":"a1","schemaVersion":1,"updatedAt":"2026-03-01T08:00:00.000Z"}],"plans":[]},' +
        '"schemaVersion":2}',
    );
    // No whitespace anywhere, so the byte form is unambiguous.
    expect(JSON.stringify(JSON.parse(canonical))).toBe(canonical);
  });

  it('AC-F03-2: matches an independently computed SHA-256 of the canonical JSON', async () => {
    const db = newDb('f03-checksum-formula');
    await seed(db, 'activities', makeRecord({ id: 'a1' }));
    const blob = await exportAll(db, NOW);

    const expected = `sha256:${await sha256Hex(canonicalExportJson(blob))}`;

    expect(blob.checksum).toBe(expected);
  });

  it('AC-F03-2: is permutation-invariant in record order and object key order', async () => {
    const first = makeRecord({ id: 'p1' });
    const second = makeRecord({ id: 'p2' });
    const reordered = {
      updatedAt: second.updatedAt,
      id: second.id,
      deletedAt: null,
      createdAt: second.createdAt,
      schemaVersion: 1,
    };

    const a = await checksumOf({
      schemaVersion: 2,
      collections: withRecords({ plans: [first, second] }),
    });
    const b = await checksumOf({
      schemaVersion: 2,
      collections: withRecords({ plans: [first, reordered] }),
    });

    expect(a).toBe(b);
  });

  it('AC-F03-2: changes on any field or schemaVersion change and ignores exportedAt/checksum', async () => {
    const base = withRecords({ plans: [makeRecord({ id: 'p1' })] });
    const changedField = withRecords({ plans: [makeRecord({ id: 'p1', updatedAt: LATER })] });

    const baseChecksum = await checksumOf({ schemaVersion: 2, collections: base });

    expect(await checksumOf({ schemaVersion: 1, collections: base })).not.toBe(baseChecksum);
    expect(await checksumOf({ schemaVersion: 2, collections: changedField })).not.toBe(
      baseChecksum,
    );

    const db = newDb('f03-checksum-instant');
    await seed(db, 'plans', makeRecord({ id: 'p1' }));
    const early = await exportAll(db, NOW);
    const late = await exportAll(db, LATER_STILL);

    expect(late.exportedAt).not.toBe(early.exportedAt);
    expect(late.checksum).toBe(early.checksum);
  });

  it('AC-F03-2: emits exactly "sha256:" plus 64 lowercase hex characters', async () => {
    const db = newDb('f03-checksum-shape');
    const blob = await exportAll(db, NOW);

    expect(blob.checksum.startsWith('sha256:')).toBe(true);
    expect(blob.checksum.slice('sha256:'.length)).toMatch(/^[0-9a-f]{64}$/);
    expect(blob.checksum).toHaveLength('sha256:'.length + 64);
  });
});

describe('importAll counters', () => {
  it('AC-F03-3: follows add/update/delete/skip rules exactly', async () => {
    const db = newDb('f03-counters');
    await seed(
      db,
      'plans',
      makeRecord({ id: 'p-newer', updatedAt: NOW }),
      makeRecord({ id: 'p-older', updatedAt: LATER }),
      makeRecord({ id: 'p-equal', updatedAt: NOW }),
      makeRecord({ id: 'p-tomb', updatedAt: NOW, deletedAt: NOW }),
      makeRecord({ id: 'p-live-over-tomb', updatedAt: NOW, deletedAt: NOW }),
    );

    const blob = await signed(
      withRecords({
        plans: [
          makeRecord({ id: 'p-missing' }),
          makeRecord({ id: 'p-newer', updatedAt: LATER }),
          makeRecord({ id: 'p-older', updatedAt: NOW }),
          makeRecord({ id: 'p-equal', updatedAt: NOW }),
          makeRecord({ id: 'p-tomb', updatedAt: LATER, deletedAt: LATER }),
          makeRecord({ id: 'p-tomb-missing', deletedAt: NOW }),
          makeRecord({ id: 'p-live-over-tomb', updatedAt: LATER }),
        ],
      }),
    );

    const result = await importAll(db, blob);

    expect(result).toEqual({ added: 2, updated: 2, deleted: 1, skipped: 2 });
    expect(result.added + result.updated + result.deleted + result.skipped).toBe(7);
    expect((await db.table('plans').get('p-tomb'))?.deletedAt).toBe(LATER);
    expect(await db.table('plans').get('p-tomb-missing')).toMatchObject({ deletedAt: NOW });
    expect((await db.table('plans').get('p-older'))?.updatedAt).toBe(LATER);
  });

  it('AC-F03-3: imports into an empty database as all-new records', async () => {
    const source = newDb('f03-source');
    await seed(source, 'plans', makeRecord({ id: 'p1' }), makeRecord({ id: 'p2' }));
    const blob = await exportAll(source, NOW);

    const target = newDb('f03-target');
    const result: ImportResult = await importAll(target, blob);

    expect(result).toEqual({ added: 2, updated: 0, deleted: 0, skipped: 0 });
    expect(await target.table('plans').toArray()).toHaveLength(2);
  });

  it('AC-F03-3: counts records in every collection of a populated blob', async () => {
    const db = newDb('f03-all-collections');
    const collections = emptyCollections();
    for (const name of COLLECTION_NAMES) {
      collections[name] = [makeRecord({ id: `${name}-1` })];
    }
    const blob = await signed(collections);

    await expect(importAll(db, blob)).resolves.toEqual({
      added: 14,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
  });
});

describe('dry run', () => {
  it('AC-F03-4: returns the same counters, writes nothing and keeps the export identical', async () => {
    const db = newDb('f03-dry-run');
    await seed(db, 'plans', makeRecord({ id: 'p1' }));
    const before = await exportAll(db, NOW);
    const blob = await signed(
      withRecords({
        plans: [makeRecord({ id: 'p1', updatedAt: LATER }), makeRecord({ id: 'p2' })],
        laps: [makeRecord({ id: 'l1' })],
      }),
    );

    const dry: ImportResult = await importAll(db, blob, { dryRun: true });

    expect(dry).toEqual({ added: 2, updated: 1, deleted: 0, skipped: 0 });
    expect(db.verno).toBe(2);
    expect(db.tables).toHaveLength(14);
    expect(await db.table('plans').get('p1')).toMatchObject({ updatedAt: NOW });
    expect(await db.table('plans').get('p2')).toBeUndefined();
    expect(await db.table('laps').count()).toBe(0);
    expect((await exportAll(db, NOW)).checksum).toBe(before.checksum);

    const real = await importAll(db, blob);
    expect(real).toEqual(dry);
  });

  it('AC-F03-4: a dry run on an empty database reports every record as added', async () => {
    const db = newDb('f03-dry-run-empty');
    const blob = await signed(withRecords({ drafts: [makeRecord({ id: 'd1' })] }));

    await expect(importAll(db, blob, { dryRun: true })).resolves.toEqual({
      added: 1,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
    expect(await db.table('drafts').count()).toBe(0);
  });
});

describe('validation (fail closed, before any write)', () => {
  it('AC-F03-5: rejects non-object input with the "blob" path', async () => {
    const db = newDb('f03-validation-shape');
    for (const input of [null, [], 'text', 42, '{"schemaVersion":2}']) {
      const error = await captureError(() => importAll(db, input));
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toEqual(['blob']);
      expect((error as Error).name).toBe('ImportValidationError');
    }
  });

  it('AC-F03-5: rejects a bad, missing, too-new or downgraded schemaVersion', async () => {
    const db = newDb('f03-validation-version');
    const valid = await signed(withRecords({}));

    for (const schemaVersion of [undefined, '2', 1.5, 0, 3, -1]) {
      const candidate = { ...valid, schemaVersion } as unknown;
      const error = await captureError(() => importAll(db, candidate));
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toContain('schemaVersion');
    }
  });

  it('AC-F03-5: rejects a v1-shaped blob by the missing collection keys', async () => {
    const db = newDb('f03-validation-v1');
    const collections = emptyCollections();
    for (const name of [
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ] as const) {
      delete (collections as Partial<Record<CollectionName, SyncableRecord[]>>)[name];
    }
    const blob = await signed(collections);

    const error = await captureError(() => importAll(db, blob));

    expect(error).toBeInstanceOf(ImportValidationError);
    expect((error as ImportValidationError).issues).toEqual([
      'collections.runReviews',
      'collections.strengthReviews',
      'collections.followUps',
      'collections.weeklyReviews',
      'collections.drafts',
    ]);
  });

  it('AC-F03-5: rejects malformed and mismatched checksums', async () => {
    const db = newDb('f03-validation-checksum');
    const valid = await signed(withRecords({ plans: [makeRecord({ id: 'p1' })] }));

    for (const checksum of [
      undefined,
      42,
      'sha256:xyz',
      'a'.repeat(64),
      'sha256:' + 'A'.repeat(64),
    ]) {
      const error = await captureError(() => importAll(db, { ...valid, checksum } as unknown));
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toContain('checksum');
    }

    const tampered = { ...valid, collections: withRecords({ plans: [makeRecord({ id: 'p9' })] }) };
    const mismatch = await captureError(() => importAll(db, tampered));
    expect(mismatch).toBeInstanceOf(ImportValidationError);
    expect((mismatch as ImportValidationError).issues).toEqual(['checksum']);
  });

  it('AC-F03-5: rejects an invalid exportedAt instant', async () => {
    const db = newDb('f03-validation-instant');
    const valid = await signed(withRecords({}));

    for (const exportedAt of [undefined, '2026-03-01', 'yesterday', '2026-02-30T00:00:00.000Z']) {
      const error = await captureError(() => importAll(db, { ...valid, exportedAt } as unknown));
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toContain('exportedAt');
    }
  });

  it('AC-F03-5: rejects a missing/extra collection key and a non-array collection', async () => {
    const db = newDb('f03-validation-collections');
    const valid = await signed(withRecords({}));

    const missing = { ...emptyCollections() } as Partial<Record<CollectionName, SyncableRecord[]>>;
    delete missing.activities;
    const missingError = await captureError(() =>
      importAll(db, { ...valid, collections: missing } as unknown),
    );
    expect((missingError as ImportValidationError).issues).toEqual(['collections.activities']);

    const extraError = await captureError(() =>
      importAll(db, { ...valid, collections: { ...emptyCollections(), bogus: [] } } as unknown),
    );
    expect((extraError as ImportValidationError).issues).toEqual(['collections.bogus']);

    const nonArrayError = await captureError(() =>
      importAll(db, { ...valid, collections: { ...emptyCollections(), plans: 'no' } } as unknown),
    );
    expect((nonArrayError as ImportValidationError).issues).toEqual(['collections.plans']);

    const noCollectionsError = await captureError(() =>
      importAll(db, { ...valid, collections: undefined } as unknown),
    );
    expect((noCollectionsError as ImportValidationError).issues).toEqual(['collections']);
  });

  it('AC-F03-5: rejects a non-object record and names only its index path', async () => {
    const db = newDb('f03-validation-record');

    for (const row of [null, [], 'record', 7]) {
      const error = await captureError(() =>
        importAll(db, {
          ...withRecords({ plans: [] }),
          schemaVersion: 2,
          exportedAt: NOW,
          checksum: `sha256:${'0'.repeat(64)}`,
          collections: { ...emptyCollections(), plans: [row] },
        } as unknown),
      );
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toEqual(['collections.plans[0]']);
    }
  });

  it('AC-F03-5: rejects every F01 envelope violation by field path, never by value', async () => {
    const db = newDb('f03-validation-envelope');
    const secret = 'PRIVATE-HEALTH-DATA-42';
    const cases: Array<[SyncableRecord, string]> = [
      [makeRecord({ id: '' }), 'collections.plans[0].id'],
      [{ ...makeRecord({ id: 'p1' }), schemaVersion: 0 }, 'collections.plans[0].schemaVersion'],
      [{ ...makeRecord({ id: 'p1' }), createdAt: secret }, 'collections.plans[0].createdAt'],
      [
        { ...makeRecord({ id: 'p1' }), updatedAt: '2026-13-01T00:00:00.000Z' },
        'collections.plans[0].updatedAt',
      ],
      [{ ...makeRecord({ id: 'p1' }), deletedAt: secret }, 'collections.plans[0].deletedAt'],
      [
        { id: 'p1', schemaVersion: 1, createdAt: NOW, updatedAt: NOW } as unknown as SyncableRecord,
        'collections.plans[0].deletedAt',
      ],
    ];

    for (const [record, path] of cases) {
      const blob = await signed(withRecords({ plans: [record] }));
      const error = await captureError(() => importAll(db, blob));
      expect(error).toBeInstanceOf(ImportValidationError);
      expect((error as ImportValidationError).issues).toEqual([path]);
      expect((error as ImportValidationError).message).not.toContain(secret);
      expect(JSON.stringify((error as ImportValidationError).issues)).not.toContain(secret);
    }
  });

  it('AC-F03-5: rejects a duplicate id inside one collection', async () => {
    const db = newDb('f03-validation-duplicate');
    const blob = await signed(
      withRecords({ plans: [makeRecord({ id: 'dup' }), makeRecord({ id: 'dup' })] }),
    );

    const error = await captureError(() => importAll(db, blob));

    expect(error).toBeInstanceOf(ImportValidationError);
    expect((error as ImportValidationError).issues).toEqual(['collections.plans[1].id']);
  });

  it('AC-F03-6: a rejected file leaves existing data byte-identical', async () => {
    const db = newDb('f03-reject-no-change');
    await seed(db, 'plans', makeRecord({ id: 'kept' }), makeRecord({ id: 'p2' }));
    const before = await exportAll(db, NOW);

    const corrupt = [
      null,
      '{"schemaVersion":2,"collections":',
      { ...before, checksum: `sha256:${'f'.repeat(64)}` },
      { ...before, schemaVersion: 3 },
      { ...before, exportedAt: 'later' },
    ];
    for (const input of corrupt) {
      await expect(importAll(db, input)).rejects.toBeInstanceOf(ImportValidationError);
      expect(await exportAll(db, NOW)).toEqual(before);
    }
  });
});

describe('atomicity', () => {
  it('AC-F03-7: a write-phase failure rolls the whole import back and re-throws', async () => {
    const db = newDb('f03-atomicity');
    await seed(db, 'plans', makeRecord({ id: 'existing' }));
    const before = await exportAll(db, NOW);

    // Fail the *second* put of the import, so the first record is already written
    // when the transaction aborts (`AC-F03-7` "injected on the n-th record").
    const error = new Error('injected write-phase failure');
    const table = db.table<SyncableRecord, string>('plans');
    const originalPut = table.put.bind(table);
    let puts = 0;
    (table as unknown as { put: (record: SyncableRecord) => Promise<string> }).put = async (
      record: SyncableRecord,
    ): Promise<string> => {
      puts += 1;
      if (puts === 2) {
        throw error;
      }
      return originalPut(record);
    };

    const blob = await signed(
      withRecords({
        plans: [makeRecord({ id: 'a1' }), makeRecord({ id: 'b2' }), makeRecord({ id: 'c3' })],
      }),
    );

    const thrown = await captureError(() => importAll(db, blob));

    expect(thrown).toBe(error);
    expect(puts).toBe(2);
    expect(await table.get('a1')).toBeUndefined();
    expect(await table.get('c3')).toBeUndefined();
    expect(await table.count()).toBe(1);
    expect(await exportAll(db, NOW)).toEqual(before);
  });

  it('AC-F03-6: a non-cloneable record aborts the import instead of storing part of it', async () => {
    const db = newDb('f03-atomicity-clone');
    const before = await exportAll(db, NOW);

    // A function-valued own field survives validation but cannot be structured-cloned.
    const poisoned = {
      ...makeRecord({ id: 'b2' }),
      broken: () => undefined,
    } as unknown as SyncableRecord;
    const blob = await signed(
      withRecords({ plans: [makeRecord({ id: 'a1' }), poisoned, makeRecord({ id: 'c3' })] }),
    );

    const thrown = await captureError(() => importAll(db, blob));

    expect(thrown).not.toBeNull();
    expect(thrown).not.toBeInstanceOf(ImportValidationError);
    expect(await db.table('plans').count()).toBe(0);
    expect(await exportAll(db, NOW)).toEqual(before);
  });
});

describe('round trip', () => {
  it('AC-F03-8: export -> deleteDatabase -> import -> export is checksum- and data-identical', async () => {
    const db = newDb('f03-round-trip');
    await seed(
      db,
      'weeklyReviews',
      makeRecord({ id: 'w1', updatedAt: LATER }),
      makeRecord({ id: 'w2', updatedAt: LATER, deletedAt: LATER }),
    );
    const hostile = {
      ...makeRecord({ id: 'r1' }),
      notes: '<script>alert("x")</script></script>',
      control: 'a\u0000b\u001fc',
      long: 'x'.repeat(5_000),
      nested: { list: [1, 'two', { three: 3 }] },
    } as unknown as SyncableRecord;
    await db.table<SyncableRecord, string>('runReviews').put(hostile);

    const before = await exportAll(db, NOW);
    db.close();
    await db.delete();

    const reopened = newDb('f03-round-trip');
    const imported = await importAll(reopened, before);
    const after = await exportAll(reopened, NOW);

    expect(imported).toEqual({ added: 3, updated: 0, deleted: 0, skipped: 0 });
    expect(after.checksum).toBe(before.checksum);
    expect(after.collections).toEqual(before.collections);
    expect(Object.keys(after.collections)).toHaveLength(14);
    expect(after.collections.runReviews[0]).toEqual(hostile);
  });

  it('AC-F03-11: 500 records in each of the fourteen collections export, dry-run and import', async () => {
    const source = newDb('f03-volume-source');
    for (const name of COLLECTION_NAMES) {
      const rows: SyncableRecord[] = [];
      for (let index = 0; index < 500; index += 1) {
        rows.push(makeRecord({ id: `${name}-${String(index).padStart(4, '0')}` }));
      }
      await putAll(source, name, rows);
    }

    const blob = await exportAll(source, NOW);
    expect(blob.collections.plans).toHaveLength(500);

    const target = newDb('f03-volume-target');
    await expect(importAll(target, blob, { dryRun: true })).resolves.toEqual({
      added: 7_000,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
    await expect(importAll(target, blob)).resolves.toEqual({
      added: 7_000,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });

    const after = await exportAll(target, NOW);
    expect(after.checksum).toBe(blob.checksum);
    expect(after.collections.plans).toHaveLength(500);
    // 7 000 writes through fake-indexeddb: a volume boundary, not a slow assertion.
  }, 30_000);

  it('AC-F03-8: an empty database round-trips to the same checksum', async () => {
    const db = newDb('f03-empty-round-trip');
    const before = await exportAll(db, NOW);

    const other = newDb('f03-empty-round-trip-2');
    await importAll(other, before);

    expect((await exportAll(other, LATER_STILL)).checksum).toBe(before.checksum);
  });
});

/** Bulk insert helper kept out of the assertion bodies. */
async function putAll(
  db: Dexie,
  collection: CollectionName,
  rows: SyncableRecord[],
): Promise<void> {
  const table = db.table<SyncableRecord, string>(collection);
  await db.transaction('rw', COLLECTION_NAMES, async () => {
    for (const row of rows) {
      await table.put(row);
    }
  });
}
