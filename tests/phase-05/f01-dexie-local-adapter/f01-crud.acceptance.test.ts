/**
 * F01 — CRUD / read / upsert acceptance tests (AC-F01-4, AC-F01-5, AC-F01-7).
 *
 * Written from the feature card before the implementation existed:
 *   - write → `read(collection, id)` deep-equal, in all nine collections;
 *   - `read(collection)` returns every row of that collection sorted by `id`
 *     code-unit ascending, tombstones included;
 *   - a missing id reads `null`; an unknown collection throws a `RangeError`
 *     naming `collection` (never a silent `[]`/`null`);
 *   - upsert by `id` (one row per id) and extra own fields preserved verbatim.
 */
import { afterEach, describe, expect, it } from 'vitest';

import type { CollectionName } from '../../../packages/storage/src/types';
import {
  captureError,
  CODE_UNIT_IDS,
  CODE_UNIT_IDS_SORTED,
  CONTROL_CHARACTERS,
  createHarnessRegistry,
  EXPECTED_COLLECTIONS,
  LONG_TEXT,
  makeIdSeries,
  makeRecord,
  XSS_PAYLOADS,
} from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F01-4 — CRUD round-trip in all nine collections', () => {
  it.each([...EXPECTED_COLLECTIONS])(
    'write then read round-trips a record in the %s collection',
    async (collection) => {
      const { adapter } = registry.create();
      const record = makeRecord('REC-0001');

      await expect(adapter.write(collection, record)).resolves.toBeUndefined();

      await expect(adapter.read(collection, 'REC-0001')).resolves.toEqual(record);
      await expect(adapter.read(collection)).resolves.toEqual([record]);
      await expect(adapter.list(collection)).resolves.toEqual([record]);
    },
  );

  it('writes to all nine collections are independent and all readable', async () => {
    const { adapter } = registry.create();

    await Promise.all(
      EXPECTED_COLLECTIONS.map((collection) =>
        adapter.write(collection, makeRecord(`REC-${collection}`)),
      ),
    );

    for (const collection of EXPECTED_COLLECTIONS) {
      const rows = await adapter.read(collection);

      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe(`REC-${collection}`);
    }
  });

  it('read(collection) returns every row sorted by id code-unit ascending', async () => {
    const { adapter } = registry.create();

    for (const collection of EXPECTED_COLLECTIONS) {
      for (const id of CODE_UNIT_IDS) {
        await adapter.write(collection, makeRecord(id));
      }
    }

    for (const collection of EXPECTED_COLLECTIONS) {
      const ids = (await adapter.read(collection)).map((record) => record.id);

      expect(ids, collection).toEqual([...CODE_UNIT_IDS_SORTED]);
    }
  });

  it('read(collection) of an empty collection is an empty array', async () => {
    const { adapter } = registry.create();

    await expect(adapter.read('activities')).resolves.toEqual([]);
    await expect(adapter.read('syncQueue')).resolves.toEqual([]);
  });

  it('a stored record keeps all five envelope fields on read', async () => {
    const { adapter } = registry.create();
    const record = makeRecord('REC-0002');

    await adapter.write('profile', record);
    const stored = await adapter.read('profile', 'REC-0002');

    expect(Object.keys(stored ?? {}).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'id',
      'schemaVersion',
      'updatedAt',
    ]);
    expect(stored).toEqual(record);
  });
});

describe('AC-F01-5 — read of a missing id and tombstones', () => {
  it('read of a missing id is null', async () => {
    const { adapter } = registry.create();

    await expect(adapter.read('activities', 'REC-missing')).resolves.toBeNull();

    await adapter.write('activities', makeRecord('REC-0001'));

    await expect(adapter.read('activities', 'REC-missing')).resolves.toBeNull();
    await expect(adapter.read('activities', 'REC-0001')).resolves.not.toBeNull();
  });

  it('a tombstone is readable through read(collection, id)', async () => {
    const { adapter } = registry.create();
    const seeded = makeRecord('REC-0003', {
      updatedAt: '2026-12-06T10:00:00.000Z',
      deletedAt: '2026-12-06T10:00:00.000Z',
    });

    await adapter.write('activities', seeded);

    await expect(adapter.read('activities', 'REC-0003')).resolves.toEqual(seeded);
  });

  it('read(collection) includes tombstones (tombstones are sync data)', async () => {
    const { adapter } = registry.create();
    const live = makeRecord('REC-0001');
    const tombstone = makeRecord('REC-0002', { deletedAt: '2026-12-06T10:00:00.000Z' });

    await adapter.write('activities', live);
    await adapter.write('activities', tombstone);

    await expect(adapter.read('activities')).resolves.toEqual([live, tombstone]);
  });
});

describe('AC-F01-5 — an unknown collection fails closed', () => {
  const unknownCollection = 'notACollection' as unknown as CollectionName;

  it('read(collection, id) and read(collection) throw a RangeError naming collection', async () => {
    const { adapter } = registry.create();

    const single = await captureError(() => adapter.read(unknownCollection, 'REC-1'));
    const all = await captureError(() => adapter.read(unknownCollection));

    for (const error of [single, all]) {
      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain('collection');
      expect((error as RangeError).message).toContain('notACollection');
    }
  });

  it('list, write and delete also throw a RangeError naming collection (fail-closed)', async () => {
    const { adapter } = registry.create();

    const cases = [
      await captureError(() => adapter.list(unknownCollection)),
      await captureError(() => adapter.write(unknownCollection, makeRecord('REC-1'))),
      await captureError(() => adapter.delete(unknownCollection, 'REC-1')),
    ];

    for (const error of cases) {
      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain('collection');
    }
  });

  it('the failed call writes nothing into any valid collection', async () => {
    const { adapter } = registry.create();

    await captureError(() => adapter.write(unknownCollection, makeRecord('REC-1')));

    for (const collection of EXPECTED_COLLECTIONS) {
      await expect(adapter.read(collection)).resolves.toEqual([]);
    }
  });
});

describe('AC-F01-7 — upsert by id', () => {
  it('a second write with the same id replaces the row in place', async () => {
    const { adapter } = registry.create();
    const first = makeRecord('REC-0001', { updatedAt: '2026-12-06T09:30:00.000Z', note: 'first' });
    const second = makeRecord('REC-0001', {
      updatedAt: '2026-12-06T11:00:00.000Z',
      createdAt: '2026-12-06T08:00:00.000Z',
      note: 'second',
    });

    await adapter.write('activities', first);
    await adapter.write('activities', second);

    const rows = await adapter.read('activities');

    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual(second);
    await expect(adapter.read('activities', 'REC-0001')).resolves.toEqual(second);
  });

  it('upsert keeps other rows of the collection untouched', async () => {
    const { adapter } = registry.create();
    const keep = makeRecord('REC-0001');
    const replace = makeRecord('REC-0002', { note: 'before' });

    await adapter.write('activities', keep);
    await adapter.write('activities', replace);
    await adapter.write('activities', { ...replace, note: 'after' });

    const rows = await adapter.read('activities');

    expect(rows.map((record) => record.id)).toEqual(['REC-0001', 'REC-0002']);
    expect(rows[0]).toEqual(keep);
    expect(rows[1]).toEqual({ ...replace, note: 'after' });
  });
});

describe('AC-F01-7 — extra own fields round-trip verbatim', () => {
  it('preserves nested objects, arrays, numbers, booleans and nulls', async () => {
    const { adapter } = registry.create();
    const record = makeRecord('REC-0004', {
      note: 'synthetic',
      payload: { nested: { list: [1, 2, 3], flag: false, empty: null }, text: 'x' },
      tags: ['a', 'b'],
      rpe: 7,
      done: true,
      optional: null,
    });

    await adapter.write('strength', record);

    await expect(adapter.read('strength', 'REC-0004')).resolves.toEqual(record);
    await expect(adapter.read('strength')).resolves.toEqual([record]);
  });

  it('round-trips script payloads byte-identically as inert data (security)', async () => {
    const { adapter } = registry.create();

    for (const [index, payload] of XSS_PAYLOADS.entries()) {
      const id = `REC-xss-${index}`;
      const record = makeRecord(id, { note: payload });

      await adapter.write('advice', record);
      const stored = await adapter.read('advice', id);

      expect(stored?.note).toBe(payload);
      expect(JSON.stringify(stored?.note)).toBe(JSON.stringify(payload));
      // Stored as data only: nothing is parsed, so the value cannot become markup.
      expect(typeof stored?.note).toBe('string');
    }

    await expect(adapter.read('advice')).resolves.toHaveLength(XSS_PAYLOADS.length);
  });

  it('round-trips control characters verbatim', async () => {
    const { adapter } = registry.create();
    const record = makeRecord('REC-0005', { note: CONTROL_CHARACTERS });

    await adapter.write('advice', record);

    await expect(adapter.read('advice', 'REC-0005')).resolves.toEqual(record);
    expect((await adapter.read('advice', 'REC-0005'))?.note).toBe(CONTROL_CHARACTERS);
  });

  it('round-trips a 5 000-character free-text value', async () => {
    const { adapter } = registry.create();
    const record = makeRecord('REC-0006', { note: LONG_TEXT });

    await adapter.write('advice', record);
    const stored = await adapter.read('advice', 'REC-0006');

    expect(stored?.note).toBe(LONG_TEXT);
    expect(String(stored?.note)).toHaveLength(5000);
  });
});

describe('AC-F01-4 — batch reads (500 rows) with list paging', () => {
  it('stores and reads back 500 rows sorted by id', async () => {
    const { adapter } = registry.create();
    const ids = makeIdSeries(500);

    for (const id of ids) {
      await adapter.write('activities', makeRecord(id));
    }

    const rows = await adapter.read('activities');

    expect(rows).toHaveLength(500);
    expect(rows.map((record) => record.id)).toEqual([...ids].sort());
  });

  it('pages a 500-row collection with limit and offset', async () => {
    const { adapter } = registry.create();
    const ids = [...makeIdSeries(500)].sort();

    for (const id of ids) {
      await adapter.write('activities', makeRecord(id));
    }

    await expect(adapter.list('activities', { limit: 10, offset: 0 })).resolves.toHaveLength(10);
    await expect(adapter.list('activities', { limit: 10, offset: 0 })).resolves.toEqual(
      ids.slice(0, 10).map((id) => makeRecord(id)),
    );
    await expect(adapter.list('activities', { limit: 10, offset: 495 })).resolves.toEqual(
      ids.slice(495, 500).map((id) => makeRecord(id)),
    );
    await expect(adapter.list('activities', { limit: 0 })).resolves.toEqual([]);
  });

  it('bulk writes across two collections stay independent', async () => {
    const { adapter } = registry.create();

    await Promise.all([
      ...makeIdSeries(50, 'ACT').map((id) => adapter.write('activities', makeRecord(id))),
      ...makeIdSeries(50, 'LAP').map((id) => adapter.write('laps', makeRecord(id))),
    ]);

    await expect(adapter.list('activities')).resolves.toHaveLength(50);
    await expect(adapter.list('laps')).resolves.toHaveLength(50);
  });
});
