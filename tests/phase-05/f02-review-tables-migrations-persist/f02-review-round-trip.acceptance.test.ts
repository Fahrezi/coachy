/**
 * F02 — review records round-trip verbatim (AC-F02-7, REQ-F02-5, Review §8).
 *
 * The card requires a review-shaped record — the full Phase-02 review envelope
 * and payload field set, synthetic only — to round-trip deep-equal through
 * `write → read(id)` and to appear unchanged in `list`, including nested
 * arrays/objects and tombstones. Hostile free text (script payloads, control
 * characters, a 5 000-character value) must be stored verbatim as data, never
 * sanitized, escaped or parsed; nothing leaves the device.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  captureError,
  CONTROL_CHARACTERS,
  createHarnessRegistry,
  EXPECTED_ALL_COLLECTIONS,
  EXPECTED_REVIEW_COLLECTIONS,
  FIXED_MS,
  iso,
  LONG_TEXT,
  makeRecord,
  makeReviewRecord,
  REVIEW_PAYLOADS,
  XSS_PAYLOADS,
} from './f02-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F02-7 — review payloads round-trip deep-equal', () => {
  for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
    it(`${collection}: nested arrays/objects survive write → read and list`, async () => {
      const { adapter } = registry.create();
      const record = makeReviewRecord(collection, 'REV-1');

      await adapter.write(collection, record);

      await expect(adapter.read(collection, 'REV-1')).resolves.toEqual(record);
      await expect(adapter.list(collection)).resolves.toEqual([record]);
      await expect(adapter.read(collection)).resolves.toEqual([record]);
    });

    it(`${collection}: the whole payload field set is preserved field for field`, async () => {
      const { adapter } = registry.create();
      const record = makeReviewRecord(collection, 'REV-1');

      await adapter.write(collection, record);
      const stored = (await adapter.read(collection, 'REV-1')) as Record<string, unknown>;

      for (const [field, value] of Object.entries(REVIEW_PAYLOADS[collection])) {
        expect(stored[field], `${collection}.${field}`).toEqual(value);
      }
    });

    it(`${collection}: a nested payload is deep-equal after a JSON round-trip`, async () => {
      const { adapter } = registry.create();
      const record = makeReviewRecord(collection, 'REV-1');

      await adapter.write(collection, record);
      const stored = await adapter.read(collection, 'REV-1');

      expect(JSON.parse(JSON.stringify(stored))).toEqual(record);
    });
  }
});

describe('AC-F02-7 — hostile free text is stored verbatim, as data only', () => {
  for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
    it(`${collection}: script payloads survive byte-identically`, async () => {
      const { adapter } = registry.create();

      for (const [index, payload] of XSS_PAYLOADS.entries()) {
        const id = `XSS-${index}`;
        const record = makeReviewRecord(collection, id, { note: payload });

        await adapter.write(collection, record);

        await expect(adapter.read(collection, id)).resolves.toEqual(record);
        const stored = (await adapter.read(collection, id)) as { note: string };
        expect(stored.note).toBe(payload);
      }
    });

    it(`${collection}: control characters and a 5 000-character note survive verbatim`, async () => {
      const { adapter } = registry.create();

      await adapter.write(
        collection,
        makeReviewRecord(collection, 'CONTROL', { note: CONTROL_CHARACTERS }),
      );
      await adapter.write(collection, makeReviewRecord(collection, 'LONG', { note: LONG_TEXT }));

      const control = (await adapter.read(collection, 'CONTROL')) as { note: string };
      const long = (await adapter.read(collection, 'LONG')) as { note: string };

      expect(control.note).toBe(CONTROL_CHARACTERS);
      expect(control.note).toContain('\u0000');
      expect(long.note).toBe(LONG_TEXT);
      expect(long.note).toHaveLength(5000);
    });

    it(`${collection}: list returns hostile rows unchanged, no escaping`, async () => {
      const { adapter } = registry.create();
      const record = makeReviewRecord(collection, 'XSS', { note: XSS_PAYLOADS[0] });

      await adapter.write(collection, record);
      const rows = await adapter.list(collection);

      expect(rows).toEqual([record]);
      expect((rows[0] as { note: string }).note).toBe('<script>alert(1)</script>');
      expect((rows[0] as { note: string }).note).not.toContain('&lt;');
    });
  }
});

describe('AC-F02-7 — tombstones round-trip in the review tables', () => {
  for (const collection of EXPECTED_REVIEW_COLLECTIONS) {
    it(`${collection}: a soft-deleted review keeps its payload in the tombstone`, async () => {
      const harness = registry.create();
      const record = makeReviewRecord(collection, 'REV-1', { note: 'deleted but kept' });

      await harness.adapter.write(collection, record);
      harness.clock.set(FIXED_MS + 30_000);
      await harness.adapter.delete(collection, 'REV-1');

      const stored = await harness.adapter.read(collection, 'REV-1');

      expect(stored).toEqual({
        ...record,
        updatedAt: iso(FIXED_MS + 30_000),
        deletedAt: iso(FIXED_MS + 30_000),
      });
      await expect(harness.adapter.list(collection, { includeDeleted: true })).resolves.toEqual([
        stored,
      ]);
      await expect(harness.adapter.list(collection)).resolves.toEqual([]);
    });
  }
});

describe('AC-F02-7 — the fourteen collections stay independent', () => {
  it('one record in each of the fourteen collections never leaks across tables', async () => {
    const { adapter } = registry.create();

    for (const collection of EXPECTED_ALL_COLLECTIONS) {
      await adapter.write(collection, makeRecord(`ID-${collection}`, { collection }));
    }

    for (const collection of EXPECTED_ALL_COLLECTIONS) {
      const rows = await adapter.read(collection);

      expect(rows, collection).toHaveLength(1);
      expect(rows[0].id, collection).toBe(`ID-${collection}`);
      expect((rows[0] as { collection: string }).collection, collection).toBe(collection);
    }
  });
});

describe('AC-F02-7 / REQ-F02-8 — FileExport is still F03 work', () => {
  it('export and import still throw the F01 placeholder, for review collections too', async () => {
    const { adapter } = registry.create();
    await adapter.write('runReviews', makeReviewRecord('runReviews', 'REV-1'));

    const exportError = await captureError(() => adapter.export());
    const importError = await captureError(() => adapter.import({} as never));

    for (const error of [exportError, importError]) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe('FileExport is delivered in Phase 5 F03');
    }
  });

  it('a rejected export writes nothing and emits no event', async () => {
    const harness = registry.create();
    const recorder = harness.recordEvents();

    await harness.adapter.write('runReviews', makeReviewRecord('runReviews', 'REV-1'));
    await captureError(() => harness.adapter.export());

    expect(recorder.events).toEqual([{ collection: 'runReviews', id: 'REV-1', type: 'write' }]);
    await expect(harness.adapter.read('runReviews')).resolves.toHaveLength(1);
  });
});
