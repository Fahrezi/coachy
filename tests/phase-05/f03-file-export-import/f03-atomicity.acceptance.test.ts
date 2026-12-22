/**
 * F03 — atomicity of the write phase (AC-F03-7, REQ-F03-6, DR-68).
 *
 * Written from the card before reading the implementation: "write-phase failure
 * (injected on the n-th record) rolls the whole import back: no partial rows in
 * any collection, original error re-thrown, no events".
 *
 * The failure is injected in QA-owned code by patching the write methods of the
 * tables the injected `Dexie` handle hands out — no production module is
 * touched, and the "n-th record" shape is pinned by failing on the 9th write as
 * well as on the 1st, so a rollback that only works for a first-write failure
 * cannot pass.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { exportAll, importAll } from '../../../packages/storage/src/file-export';
import {
  ALL_COLLECTIONS,
  captureError,
  createDexieHarnessRegistry,
  createHarnessRegistry,
  FIXED_NOW,
  independentCanonicalJson,
  injectWriteFailure,
  makeBlob,
  makeRecordFor,
  readDb,
  seedDb,
} from './f03-fixtures';

const dexieRegistry = createDexieHarnessRegistry();
const adapterRegistry = createHarnessRegistry();

afterEach(async () => {
  await adapterRegistry.disposeAll();
  await dexieRegistry.disposeAll();
});

const STORED_AT = '2026-12-06T09:00:00Z';
const INCOMING_AT = '2026-12-07T09:00:00Z';

/** Two stored rows per collection: `-a` is updated, `-b` is tombstoned. */
function storedRows(): Parameters<typeof seedDb>[1] {
  const partial: Parameters<typeof seedDb>[1] = {};

  for (const name of ALL_COLLECTIONS) {
    partial[name] = [
      makeRecordFor(name, `REC-${name}-a`, { updatedAt: STORED_AT }),
      makeRecordFor(name, `REC-${name}-b`, { updatedAt: STORED_AT }),
    ];
  }

  return partial;
}

/** Every collection gets one addition, one update and one tombstone. */
function incomingBlob(): ReturnType<typeof makeBlob> {
  const partial: Parameters<typeof makeBlob>[0] = {};

  for (const name of ALL_COLLECTIONS) {
    partial[name] = [
      makeRecordFor(name, `REC-${name}-new`, { updatedAt: INCOMING_AT }),
      makeRecordFor(name, `REC-${name}-a`, { updatedAt: INCOMING_AT, note: 'updated' }),
      makeRecordFor(name, `REC-${name}-b`, { updatedAt: INCOMING_AT, deletedAt: INCOMING_AT }),
    ];
  }

  return makeBlob(partial);
}

const EXPECTED_COUNTS = { added: 14, updated: 14, deleted: 14, skipped: 0 };

describe('AC-F03-7 — a failure in the write phase rolls the whole import back', () => {
  it('re-throws the original error and leaves all fourteen collections unchanged (9th write)', async () => {
    const harness = dexieRegistry.create();
    await seedDb(harness.db, storedRows());
    const before = await readDb(harness.db);
    const beforeCanonical = independentCanonicalJson(await exportAll(harness.db, FIXED_NOW));
    const injection = injectWriteFailure(harness.db, { failOnAttempt: 9 });

    const error = await captureError(() => importAll(harness.db, incomingBlob()));

    injection.restore();

    // The original error is re-thrown, not wrapped and not swallowed.
    expect(error).toBe(injection.error);
    // Bite control: eight writes really were attempted before the failure.
    expect(injection.attempts).toHaveLength(9);

    const after = await readDb(harness.db);
    expect(after).toEqual(before);
    expect(independentCanonicalJson(await exportAll(harness.db, FIXED_NOW))).toBe(beforeCanonical);

    for (const name of ALL_COLLECTIONS) {
      expect(await harness.db.table(name).count(), `${name} must keep exactly two rows`).toBe(2);
      await expect(
        harness.db.table(name).get(`REC-${name}-new`),
        `${name} must hold no partial row`,
      ).resolves.toBeUndefined();
    }
  });

  it('leaves no partial rows even when the very first write fails', async () => {
    const harness = dexieRegistry.create();
    await seedDb(harness.db, storedRows());
    const before = await readDb(harness.db);
    const injection = injectWriteFailure(harness.db, { failOnAttempt: 1 });

    const error = await captureError(() => importAll(harness.db, incomingBlob()));

    injection.restore();

    expect(error).toBe(injection.error);
    expect(injection.attempts).toHaveLength(1);
    expect(await readDb(harness.db)).toEqual(before);
  });

  it('applies neither an update nor a tombstone from the rolled-back import', async () => {
    const harness = dexieRegistry.create();
    const seeded = storedRows();
    await seedDb(harness.db, seeded);
    const injection = injectWriteFailure(harness.db, { failOnAttempt: 20 });

    await captureError(() => importAll(harness.db, incomingBlob()));

    injection.restore();

    for (const name of ALL_COLLECTIONS) {
      const updated = await harness.db.table(name).get(`REC-${name}-a`);
      const tombstoned = await harness.db.table(name).get(`REC-${name}-b`);

      expect(updated.updatedAt, `${name} must keep the stored updatedAt`).toBe(STORED_AT);
      // The stored payload is the seeded payload, byte for byte: the incoming
      // record's `note: 'updated'` must not have reached the row, and no seeded
      // field (review payloads carry their own `note`) may have been dropped.
      expect(updated.note, `${name} must not take the incoming payload`).not.toBe('updated');
      expect(updated, `${name} must keep the seeded row verbatim`).toEqual(seeded[name]?.[0]);
      expect(tombstoned.deletedAt, `${name} must not be tombstoned`).toBeNull();
      expect(tombstoned, `${name} must keep the seeded row verbatim`).toEqual(seeded[name]?.[1]);
    }
  });

  it('can fail on a named collection instead of an ordinal', async () => {
    const harness = dexieRegistry.create();
    await seedDb(harness.db, storedRows());
    const before = await readDb(harness.db);
    const injection = injectWriteFailure(harness.db, { failOnCollection: 'weeklyReviews' });

    const error = await captureError(() => importAll(harness.db, incomingBlob()));

    injection.restore();

    expect(error).toBe(injection.error);
    expect(injection.attempts.some((attempt) => attempt.collection === 'weeklyReviews')).toBe(true);
    expect(await readDb(harness.db)).toEqual(before);
  });

  it('applies nothing at all: the same blob imports cleanly once the injection is gone (bite control)', async () => {
    const harness = dexieRegistry.create();
    await seedDb(harness.db, storedRows());
    const injection = injectWriteFailure(harness.db, { failOnAttempt: 2 });

    await captureError(() => importAll(harness.db, incomingBlob()));
    injection.restore();

    const result = await importAll(harness.db, incomingBlob());

    expect(result).toEqual(EXPECTED_COUNTS);
    expect(await harness.db.table('activities').count()).toBe(3);
  });
});

describe('AC-F03-7 — a rolled-back import emits no change event', () => {
  it('delivers zero onChange events while the failing import runs', async () => {
    const adapterHarness = adapterRegistry.create();
    const dexieHarness = dexieRegistry.create({
      name: adapterHarness.name,
      factory: adapterHarness.factory,
    });
    await seedDb(dexieHarness.db, storedRows());
    const before = await readDb(dexieHarness.db);
    const events = adapterHarness.recordEvents();
    const injection = injectWriteFailure(dexieHarness.db, { failOnAttempt: 5 });

    await captureError(() => importAll(dexieHarness.db, incomingBlob()));

    injection.restore();

    expect(events.events).toEqual([]);
    expect(await readDb(dexieHarness.db)).toEqual(before);
  });
});
