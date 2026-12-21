/**
 * F02 — review CRUD in all five collections (AC-F02-6, REQ-F02-5, DR-66/DR-67).
 *
 * The card requires the F01 semantics to hold identically for the five review
 * tables: `write`/`read`/`list`/`delete`/`onChange`, upsert by `id`, tombstones
 * readable, soft delete stamping `deletedAt === updatedAt === injected now`,
 * no-op deletes emitting no event, and envelope validation failing closed with a
 * `RangeError` that names the field and never the value.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  captureError,
  createHarnessRegistry,
  EXPECTED_REVIEW_COLLECTIONS,
  FIXED_MS,
  FIXED_NOW,
  iso,
  makeReviewRecord,
  makeRecord,
} from './f02-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F02-6 — every review collection behaves like an F01 collection', () => {
  for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
    describe(collection, () => {
      it('read on an empty collection returns [] and read(id) returns null', async () => {
        const { adapter } = registry.create();

        await expect(adapter.read(collection)).resolves.toEqual([]);
        await expect(adapter.read(collection, 'MISSING')).resolves.toBeNull();
      });

      it('write → read(id) returns the exact record including the review payload', async () => {
        const { adapter } = registry.create();
        const record = makeReviewRecord(collection, 'REV-1');

        await adapter.write(collection, record);

        await expect(adapter.read(collection, 'REV-1')).resolves.toEqual(record);
        await expect(adapter.read(collection)).resolves.toEqual([record]);
      });

      it('write is an upsert by id: one row, latest value wins, payload replaced', async () => {
        const { adapter } = registry.create();

        await adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        await adapter.write(
          collection,
          makeReviewRecord(collection, 'REV-1', { updatedAt: iso(FIXED_MS + 60_000), rpe: 9 }),
        );

        const rows = await adapter.read(collection);

        expect(rows).toHaveLength(1);
        expect((rows[0] as { rpe?: number }).rpe).toBe(9);
        expect(rows[0].updatedAt).toBe(iso(FIXED_MS + 60_000));
      });

      it('two records in one collection stay independent', async () => {
        const { adapter } = registry.create();
        const first = makeReviewRecord(collection, 'REV-1', { note: 'first' });
        const second = makeReviewRecord(collection, 'REV-2', { note: 'second' });

        await adapter.write(collection, first);
        await adapter.write(collection, second);

        await expect(adapter.read(collection, 'REV-1')).resolves.toEqual(first);
        await expect(adapter.read(collection, 'REV-2')).resolves.toEqual(second);
      });

      it('delete soft-deletes: deletedAt === updatedAt === now(), payload kept, row readable', async () => {
        const harness = registry.create();
        const record = makeReviewRecord(collection, 'REV-1');

        await harness.adapter.write(collection, record);
        harness.clock.set(FIXED_MS + 120_000);
        await harness.adapter.delete(collection, 'REV-1');

        const stored = await harness.adapter.read(collection, 'REV-1');

        expect(stored).toEqual({
          ...record,
          updatedAt: iso(FIXED_MS + 120_000),
          deletedAt: iso(FIXED_MS + 120_000),
        });
        expect(stored?.deletedAt).toBe(stored?.updatedAt);
      });

      it('a tombstone is still returned by read and by read(collection)', async () => {
        const { adapter } = registry.create();

        await adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        await adapter.delete(collection, 'REV-1');

        await expect(adapter.read(collection, 'REV-1')).resolves.not.toBeNull();
        await expect(adapter.read(collection)).resolves.toHaveLength(1);
      });

      it('delete of a missing id is a no-op: no throw, no row, no event', async () => {
        const harness = registry.create();
        const recorder = harness.recordEvents();

        await expect(harness.adapter.delete(collection, 'MISSING')).resolves.toBeUndefined();

        expect(recorder.events).toEqual([]);
        await expect(harness.adapter.read(collection)).resolves.toEqual([]);
      });

      it('a repeated delete is a no-op: timestamps and events unchanged', async () => {
        const harness = registry.create();

        await harness.adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        harness.clock.set(FIXED_MS + 60_000);
        await harness.adapter.delete(collection, 'REV-1');
        const afterFirst = await harness.adapter.read(collection, 'REV-1');

        const recorder = harness.recordEvents();
        harness.clock.set(FIXED_MS + 900_000);
        await harness.adapter.delete(collection, 'REV-1');

        expect(recorder.events).toEqual([]);
        await expect(harness.adapter.read(collection, 'REV-1')).resolves.toEqual(afterFirst);
      });

      it('onChange delivers one write event and one delete event with the exact shape', async () => {
        const harness = registry.create();
        const recorder = harness.recordEvents();

        await harness.adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        await recorder.waitForCount(1);
        await harness.adapter.delete(collection, 'REV-1');
        await recorder.waitForCount(2);

        expect(recorder.events).toEqual([
          { collection, id: 'REV-1', type: 'write' },
          { collection, id: 'REV-1', type: 'delete' },
        ]);
      });

      it('events carry the review collection name, never a base collection', async () => {
        const harness = registry.create();
        const recorder = harness.recordEvents();

        await harness.adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        await recorder.waitForCount(1);

        expect(recorder.events[0].collection).toBe(collection);
      });

      it('an unchanged (no-op) delete emits no delete event', async () => {
        const harness = registry.create();
        await harness.adapter.write(collection, makeReviewRecord(collection, 'REV-1'));
        await harness.adapter.delete(collection, 'REV-1');

        const recorder = harness.recordEvents();
        await harness.adapter.delete(collection, 'REV-1');

        expect(recorder.events).toEqual([]);
      });

      it('a rejected write emits no event and writes nothing', async () => {
        const harness = registry.create();
        const recorder = harness.recordEvents();
        const invalid = makeReviewRecord(collection, '', { note: 'no id' });

        const error = await captureError(() => harness.adapter.write(collection, invalid));

        expect(error).toBeInstanceOf(RangeError);
        expect((error as RangeError).message).toContain('record.id');
        expect(recorder.events).toEqual([]);
        await expect(harness.adapter.read(collection)).resolves.toEqual([]);
      });

      it('an invalid envelope fails closed naming the field, never the value', async () => {
        const harness = registry.create();
        const cases: { field: string; record: Record<string, unknown> }[] = [
          { field: 'record.schemaVersion', record: { ...makeRecord('REV-1'), schemaVersion: 0 } },
          { field: 'record.schemaVersion', record: { ...makeRecord('REV-1'), schemaVersion: 1.5 } },
          { field: 'record.createdAt', record: { ...makeRecord('REV-1'), createdAt: 'yesterday' } },
          {
            field: 'record.updatedAt',
            record: { ...makeRecord('REV-1'), updatedAt: '2026-02-30T10:00:00Z' },
          },
          { field: 'record.deletedAt', record: { ...makeRecord('REV-1'), deletedAt: 'gone' } },
        ];

        for (const { field, record } of cases) {
          const error = await captureError(() =>
            harness.adapter.write(collection, record as never),
          );

          expect(error, field).toBeInstanceOf(RangeError);
          expect((error as RangeError).message, field).toContain(field);
        }

        await expect(harness.adapter.read(collection)).resolves.toEqual([]);
      });

      it('reports an unknown collection with a RangeError naming collection', async () => {
        const { adapter } = registry.create();
        const unknown = 'notACollection' as never;

        for (const run of [
          () => adapter.read(unknown),
          () => adapter.list(unknown),
          () => adapter.write(unknown, makeRecord('REV-1')),
          () => adapter.delete(unknown, 'REV-1'),
        ]) {
          const error = await captureError(run);

          expect(error).toBeInstanceOf(RangeError);
          expect((error as RangeError).message).toContain('collection');
        }
      });
    });
  }
});

describe('AC-F02-6 — review rows stay in their own table', () => {
  it('writing all five review tables fills exactly those five, and no base table', async () => {
    const { adapter } = registry.create();

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      await adapter.write(collection, makeReviewRecord(collection, `ISO-${collection}`));
    }

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      const rows = await adapter.read(collection);

      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe(`ISO-${collection}`);
    }

    await expect(adapter.read('profile')).resolves.toEqual([]);
    await expect(adapter.read('activities')).resolves.toEqual([]);
  });

  it('a base collection write does not appear in any review table', async () => {
    const { adapter } = registry.create();

    await adapter.write('activities', makeRecord('BASE-1'));

    for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
      await expect(adapter.read(collection), `${collection} stays empty`).resolves.toEqual([]);
    }
  });

  it('the tombstone instant comes from the injected clock, not the host clock', async () => {
    const harness = registry.create();
    await harness.adapter.write('runReviews', makeReviewRecord('runReviews', 'REV-1'));

    harness.clock.set(FIXED_MS + 7);
    await harness.adapter.delete('runReviews', 'REV-1');

    const stored = await harness.adapter.read('runReviews', 'REV-1');

    expect(stored?.deletedAt).toBe(iso(FIXED_MS + 7));
    expect(stored?.deletedAt).not.toBe(FIXED_NOW);
  });
});
