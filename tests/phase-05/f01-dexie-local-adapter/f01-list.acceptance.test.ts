/**
 * F01 — `list` filter/paging acceptance tests (AC-F01-9, AC-F01-10, `DR-66`).
 *
 * Contract under test: `ids` (set membership, `[]` → empty), `updatedSince`
 * (inclusive, compared as instants), `includeDeleted` (default **false**),
 * `limit` (integer `0..10_000`) and `offset` (integer `>= 0`); order is `id`
 * code-unit ascending, **then** `offset`, **then** `limit`. An invalid value or
 * an unknown key is a `RangeError` naming `query.<field>`/`query.<key>`.
 */
import { afterEach, describe, expect, it } from 'vitest';

import type { LocalAdapter } from '../../../packages/storage/src/local-adapter';
import type { ListQuery } from '../../../packages/storage/src/types';
import { captureError, createHarnessRegistry, FIXED_MS, iso, makeRecord } from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

/**
 * Six rows in one collection: ids chosen for code-unit order and `updatedAt`
 * spread around `FIXED_MS`; `a` is a tombstone.
 */
const SEEDED_LIVE_IDS = ['0', 'A', 'Z', '_', 'b'];
const SEEDED_ALL_IDS = ['0', 'A', 'Z', '_', 'a', 'b'];

async function seed(adapter: LocalAdapter): Promise<void> {
  const rows: { id: string; offsetMs: number; tombstone?: boolean }[] = [
    { id: 'b', offsetMs: 4 },
    { id: 'A', offsetMs: 0 },
    { id: '0', offsetMs: 5 },
    { id: '_', offsetMs: 2 },
    { id: 'Z', offsetMs: 3 },
    { id: 'a', offsetMs: 1, tombstone: true },
  ];

  for (const row of rows) {
    const instant = iso(FIXED_MS + row.offsetMs);
    await adapter.write(
      'activities',
      makeRecord(row.id, {
        updatedAt: instant,
        deletedAt: row.tombstone === true ? instant : null,
      }),
    );
  }
}

describe('AC-F01-9 — no query returns every live record sorted by id', () => {
  it('omits tombstones and sorts by id code-unit ascending', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities')).map((record) => record.id);

    expect(ids).toEqual(SEEDED_LIVE_IDS);
  });

  it('an empty query object behaves like no query', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    await expect(adapter.list('activities', {})).resolves.toEqual(await adapter.list('activities'));
  });
});

describe('AC-F01-9 — includeDeleted', () => {
  it('defaults to false (tombstones excluded)', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities', { includeDeleted: false })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(SEEDED_LIVE_IDS);
  });

  it('true includes tombstones, still sorted by id', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities', { includeDeleted: true })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(SEEDED_ALL_IDS);
  });
});

describe('AC-F01-9 — ids filter', () => {
  it('filters by set membership, sorted by id', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities', { ids: ['b', '0', 'Z'] })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['0', 'Z', 'b']);
  });

  it('an empty ids array is an empty result', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    await expect(adapter.list('activities', { ids: [] })).resolves.toEqual([]);
  });

  it('unknown ids are ignored', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities', { ids: ['A', 'nope'] })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['A']);
  });

  it('a listed tombstone still obeys includeDeleted', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    await expect(adapter.list('activities', { ids: ['a'] })).resolves.toEqual([]);
    await expect(adapter.list('activities', { ids: ['a'], includeDeleted: true })).resolves.toEqual(
      [makeRecord('a', { updatedAt: iso(FIXED_MS + 1), deletedAt: iso(FIXED_MS + 1) })],
    );
  });
});

describe('AC-F01-9 — updatedSince is inclusive and compared as instants', () => {
  it('includes a record whose updatedAt equals updatedSince exactly', async () => {
    const { adapter } = registry.create();
    const instant = iso(FIXED_MS + 2);

    await adapter.write('activities', makeRecord('equal', { updatedAt: instant }));

    const ids = (await adapter.list('activities', { updatedSince: instant })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['equal']);
  });

  it('excludes a record 1 ms earlier than updatedSince', async () => {
    const { adapter } = registry.create();
    const instant = iso(FIXED_MS + 2);

    await adapter.write('activities', makeRecord('earlier', { updatedAt: iso(FIXED_MS + 1) }));
    await adapter.write('activities', makeRecord('boundary', { updatedAt: instant }));

    const ids = (await adapter.list('activities', { updatedSince: instant })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['boundary']);
  });

  it('treats a second-precision boundary and a millisecond-precision row as the same instant', async () => {
    const { adapter } = registry.create();

    await adapter.write('activities', makeRecord('row', { updatedAt: '2026-12-06T10:00:00.000Z' }));

    const ids = (await adapter.list('activities', { updatedSince: '2026-12-06T10:00:00Z' })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['row']);
  });

  it('compares instants, not raw strings (a later wall-clock offset string can be earlier)', async () => {
    const { adapter } = registry.create();

    // 09:00+07:00 is 02:00Z, i.e. earlier than 03:00Z, although the raw string sorts later.
    await adapter.write(
      'activities',
      makeRecord('offset-row', { updatedAt: '2026-12-06T09:00:00+07:00' }),
    );

    const ids = (await adapter.list('activities', { updatedSince: '2026-12-06T03:00:00Z' })).map(
      (record) => record.id,
    );

    expect(ids).toEqual([]);
  });

  it('includes an offset form that names the same instant as the boundary', async () => {
    const { adapter } = registry.create();

    // 17:00+07:00 is 10:00Z.
    await adapter.write(
      'activities',
      makeRecord('same-instant', { updatedAt: '2026-12-06T17:00:00+07:00' }),
    );

    const ids = (await adapter.list('activities', { updatedSince: '2026-12-06T10:00:00Z' })).map(
      (record) => record.id,
    );

    expect(ids).toEqual(['same-instant']);
  });

  it('combines with includeDeleted: the fresh tombstone appears only when requested', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const since = iso(FIXED_MS + 1);

    await expect(adapter.list('activities', { updatedSince: since })).resolves.toEqual([
      makeRecord('0', { updatedAt: iso(FIXED_MS + 5) }),
      makeRecord('Z', { updatedAt: iso(FIXED_MS + 3) }),
      makeRecord('_', { updatedAt: iso(FIXED_MS + 2) }),
      makeRecord('b', { updatedAt: iso(FIXED_MS + 4) }),
    ]);

    const withDeleted = (
      await adapter.list('activities', { updatedSince: since, includeDeleted: true })
    ).map((record) => record.id);

    expect(withDeleted).toEqual(['0', 'Z', '_', 'a', 'b']);
  });
});

describe('AC-F01-9 — limit and offset boundaries', () => {
  it('limit 0 is an empty result', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    await expect(adapter.list('activities', { limit: 0 })).resolves.toEqual([]);
    await expect(adapter.list('activities', { limit: 0, includeDeleted: true })).resolves.toEqual(
      [],
    );
  });

  it('limit 1 returns the first id-sorted record', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const ids = (await adapter.list('activities', { limit: 1 })).map((record) => record.id);

    expect(ids).toEqual(['0']);
  });

  it('limit 10 000 is accepted and returns every live record', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const rows = await adapter.list('activities', { limit: 10_000 });

    expect(rows.map((record) => record.id)).toEqual(SEEDED_LIVE_IDS);
  });

  it('offset beyond the result size is an empty array (size and size + 1)', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    await expect(adapter.list('activities', { offset: SEEDED_LIVE_IDS.length })).resolves.toEqual(
      [],
    );
    await expect(
      adapter.list('activities', { offset: SEEDED_LIVE_IDS.length + 1 }),
    ).resolves.toEqual([]);
  });

  it('applies offset on the id-sorted list, then limit', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const page = (await adapter.list('activities', { offset: 1, limit: 2 })).map(
      (record) => record.id,
    );

    expect(page).toEqual(SEEDED_LIVE_IDS.slice(1, 3));
  });

  it('applies offset and limit after the other filters', async () => {
    const { adapter } = registry.create();
    await seed(adapter);

    const since = iso(FIXED_MS + 1);
    const page = (
      await adapter.list('activities', { updatedSince: since, offset: 1, limit: 2 })
    ).map((record) => record.id);

    expect(page).toEqual(['Z', '_']);
  });

  it('pages a 500-row collection consistently with slices', async () => {
    const { adapter } = registry.create();
    const ids = Array.from(
      { length: 500 },
      (_value, index) => `REC-${String(index).padStart(4, '0')}`,
    );

    for (const id of ids) {
      await adapter.write('activities', makeRecord(id));
    }

    await expect(adapter.list('activities', { limit: 100, offset: 400 })).resolves.toEqual(
      ids.slice(400, 500).map((id) => makeRecord(id)),
    );
    await expect(adapter.list('activities', { offset: 500 })).resolves.toEqual([]);
  });
});

describe('AC-F01-10 — invalid queries are RangeErrors naming query.<field>', () => {
  const INVALID_QUERIES: { label: string; field: string; query: unknown }[] = [
    { label: 'limit -1', field: 'query.limit', query: { limit: -1 } },
    { label: 'limit 1.5', field: 'query.limit', query: { limit: 1.5 } },
    { label: 'limit 10 001', field: 'query.limit', query: { limit: 10_001 } },
    { label: 'limit NaN', field: 'query.limit', query: { limit: Number.NaN } },
    { label: 'limit Infinity', field: 'query.limit', query: { limit: Number.POSITIVE_INFINITY } },
    { label: "limit '5'", field: 'query.limit', query: { limit: '5' } },
    { label: 'limit null', field: 'query.limit', query: { limit: null } },
    { label: 'offset -1', field: 'query.offset', query: { offset: -1 } },
    { label: 'offset 1.5', field: 'query.offset', query: { offset: 1.5 } },
    { label: "offset 'x'", field: 'query.offset', query: { offset: 'x' } },
    { label: 'updatedSince garbage', field: 'query.updatedSince', query: { updatedSince: 'nope' } },
    {
      label: 'updatedSince empty string',
      field: 'query.updatedSince',
      query: { updatedSince: '' },
    },
    {
      label: 'updatedSince calendar-impossible',
      field: 'query.updatedSince',
      query: { updatedSince: '2026-02-30T10:00:00Z' },
    },
    {
      label: 'updatedSince date-only',
      field: 'query.updatedSince',
      query: { updatedSince: '2026-12-06' },
    },
    { label: 'ids as a string', field: 'query.ids', query: { ids: 'REC-1' } },
    { label: 'ids containing a number', field: 'query.ids', query: { ids: ['REC-1', 2] } },
    {
      label: 'includeDeleted as a string',
      field: 'query.includeDeleted',
      query: { includeDeleted: 'yes' },
    },
    { label: 'an unknown key', field: 'query.foo', query: { foo: 1 } },
    {
      label: 'an unknown key named like a record field',
      field: 'query.id',
      query: { id: 'REC-1' },
    },
  ];

  it.each(INVALID_QUERIES)(
    'rejects $label with a RangeError naming $field',
    async ({ field, query }) => {
      const harness = registry.create();
      await seed(harness.adapter);

      const error = await captureError(() =>
        harness.adapter.list('activities', query as unknown as ListQuery),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain(field);
    },
  );

  it('a rejected query leaves the collection unchanged', async () => {
    const harness = registry.create();
    await seed(harness.adapter);

    await captureError(() => harness.adapter.list('activities', { limit: -1 }));

    const ids = (await harness.adapter.list('activities')).map((record) => record.id);

    expect(ids).toEqual(SEEDED_LIVE_IDS);
  });

  it('limit 10 000 and offset 0 are inside the accepted range', async () => {
    const harness = registry.create();
    await seed(harness.adapter);

    await expect(
      harness.adapter.list('activities', { limit: 10_000, offset: 0 }),
    ).resolves.toHaveLength(SEEDED_LIVE_IDS.length);
  });
});
