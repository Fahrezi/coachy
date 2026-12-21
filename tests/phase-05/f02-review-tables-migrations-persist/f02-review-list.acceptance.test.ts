/**
 * F02 — review `list` filters, ordering and invalid queries (AC-F02-6, DR-66).
 *
 * The card fixes "identical filters, ordering, tombstone and event rules" for the
 * five review tables: `ids`, inclusive `updatedSince`, `includeDeleted` (default
 * false), `limit` `0..10 000`, `offset` `>= 0`, `id` code-unit order, then
 * offset, then limit; an invalid field or unknown key is a `RangeError` naming
 * `query.<field>` and changes nothing.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  captureError,
  CODE_UNIT_IDS,
  CODE_UNIT_IDS_SORTED,
  createHarnessRegistry,
  EXPECTED_REVIEW_COLLECTIONS,
  FIXED_MS,
  iso,
  makeReviewRecord,
} from './f02-fixtures';
import type { ListQuery } from '../../../packages/storage/src/types';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F02-6 — list semantics hold in every review collection', () => {
  for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
    describe(collection, () => {
      it('sorted by id code unit, then offset, then limit', async () => {
        const { adapter } = registry.create();

        for (const id of CODE_UNIT_IDS) {
          await adapter.write(collection, makeReviewRecord(collection, id));
        }

        const all = (await adapter.list(collection)).map((record) => record.id);
        expect(all).toEqual([...CODE_UNIT_IDS_SORTED]);

        const page = (await adapter.list(collection, { offset: 1, limit: 2 })).map(
          (record) => record.id,
        );
        expect(page).toEqual(['A', 'Z']);
      });

      it('ids filter selects exactly the requested subset', async () => {
        const { adapter } = registry.create();

        for (const id of ['A', 'B', 'C']) {
          await adapter.write(collection, makeReviewRecord(collection, id));
        }

        const rows = await adapter.list(collection, { ids: ['A', 'C'] });

        expect(rows.map((record) => record.id)).toEqual(['A', 'C']);
        await expect(adapter.list(collection, { ids: [] })).resolves.toEqual([]);
      });

      it('updatedSince is inclusive and compared as instants', async () => {
        const { adapter } = registry.create();
        const boundary = iso(FIXED_MS);

        await adapter.write(
          collection,
          makeReviewRecord(collection, 'EARLY', { updatedAt: iso(FIXED_MS - 1) }),
        );
        await adapter.write(
          collection,
          makeReviewRecord(collection, 'ON', { updatedAt: boundary }),
        );
        await adapter.write(
          collection,
          makeReviewRecord(collection, 'LATE', { updatedAt: iso(FIXED_MS + 1) }),
        );

        const rows = await adapter.list(collection, { updatedSince: boundary });

        expect(rows.map((record) => record.id)).toEqual(['LATE', 'ON']);
      });

      it('includeDeleted defaults to false and includes tombstones when true', async () => {
        const { adapter } = registry.create();

        await adapter.write(collection, makeReviewRecord(collection, 'LIVE'));
        await adapter.write(collection, makeReviewRecord(collection, 'GONE'));
        await adapter.delete(collection, 'GONE');

        const visible = await adapter.list(collection);
        expect(visible.map((record) => record.id)).toEqual(['LIVE']);

        const all = await adapter.list(collection, { includeDeleted: true });
        expect(all.map((record) => record.id)).toEqual(['GONE', 'LIVE']);
      });

      it('limit 0 returns nothing, limit 10 000 is accepted, offset past the end is empty', async () => {
        const { adapter } = registry.create();
        await adapter.write(collection, makeReviewRecord(collection, 'REV-1'));

        await expect(adapter.list(collection, { limit: 0 })).resolves.toEqual([]);
        await expect(adapter.list(collection, { limit: 10_000 })).resolves.toHaveLength(1);
        await expect(adapter.list(collection, { offset: 1 })).resolves.toEqual([]);
        await expect(adapter.list(collection, { offset: 2 })).resolves.toEqual([]);
      });

      it('pages a 200-row collection consistently with slices', async () => {
        const { adapter } = registry.create();
        const ids = Array.from(
          { length: 200 },
          (_value, index) => `REC-${String(index).padStart(4, '0')}`,
        );

        for (const id of ids) {
          await adapter.write(collection, makeReviewRecord(collection, id));
        }

        const page = (await adapter.list(collection, { offset: 150, limit: 50 })).map(
          (record) => record.id,
        );
        expect(page).toEqual(ids.slice(150));
        await expect(adapter.list(collection, { offset: 200 })).resolves.toEqual([]);
      });
    });
  }
});

describe('AC-F02-6 — invalid review queries fail closed and change nothing', () => {
  const INVALID_QUERIES: { label: string; field: string; query: unknown }[] = [
    { label: 'limit -1', field: 'query.limit', query: { limit: -1 } },
    { label: 'limit 1.5', field: 'query.limit', query: { limit: 1.5 } },
    { label: 'limit 10 001', field: 'query.limit', query: { limit: 10_001 } },
    { label: "limit '5'", field: 'query.limit', query: { limit: '5' } },
    { label: 'offset -1', field: 'query.offset', query: { offset: -1 } },
    { label: 'offset 1.5', field: 'query.offset', query: { offset: 1.5 } },
    { label: 'updatedSince garbage', field: 'query.updatedSince', query: { updatedSince: 'nope' } },
    {
      label: 'updatedSince calendar-impossible',
      field: 'query.updatedSince',
      query: { updatedSince: '2026-02-30T10:00:00Z' },
    },
    { label: 'ids as a string', field: 'query.ids', query: { ids: 'REV-1' } },
    {
      label: 'includeDeleted as a string',
      field: 'query.includeDeleted',
      query: { includeDeleted: 'yes' },
    },
    { label: 'an unknown key', field: 'query.foo', query: { foo: 1 } },
  ];

  it.each(INVALID_QUERIES)(
    'rejects $label with a RangeError naming $field',
    async ({ field, query }) => {
      const harness = registry.create();
      await harness.adapter.write('runReviews', makeReviewRecord('runReviews', 'REV-1'));

      const error = await captureError(() =>
        harness.adapter.list('runReviews', query as unknown as ListQuery),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain(field);
    },
  );

  it('a rejected query leaves the review collection unchanged', async () => {
    const harness = registry.create();
    await harness.adapter.write('runReviews', makeReviewRecord('runReviews', 'REV-1'));

    await captureError(() => harness.adapter.list('runReviews', { limit: -1 }));

    await expect((await harness.adapter.list('runReviews')).map((record) => record.id)).toEqual([
      'REV-1',
    ]);
  });

  it('the same invalid query is rejected for each review table', async () => {
    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      const harness = registry.create();
      const error = await captureError(() => harness.adapter.list(collection, { limit: -1 }));

      expect(error, collection).toBeInstanceOf(RangeError);
      expect((error as RangeError).message, collection).toContain('query.limit');
    }
  });
});
