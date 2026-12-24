/**
 * Phase 11 F02 — loader acceptance (AC-F02-4, AC-F02-6, AC-F02-7, AC-F02-11;
 * REQ-F02-4, REQ-F02-5, REQ-F02-6, REQ-F02-7, REQ-F02-10; DR-132 D/E/F).
 *
 * The loader is exercised directly against an in-memory `StorageAdapter` double:
 * - empty store: one call writes the exact 12-week generator dataset into the ten
 *   collections through `services.adapter` only and returns `demoDatasetCounts`;
 * - the start date is the Monday 12 weeks before the local date of `services.now()`
 *   in `services.timeZone` (proven across a UTC/Jakarta week boundary);
 * - a second call upserts the same ids (no duplicates, no deletes);
 * - pre-existing records with other ids are never overwritten or deleted;
 * - `advice` / `adjustments` / `drafts` / `syncQueue` are never written;
 * - `hasExistingData` reports only the ten written collections;
 * - a bad clock/timezone, a failing read and a failing write fail closed and write nothing.
 */
import { describe, expect, it } from 'vitest';

import { DEMO_SEED, demoDatasetCounts, toLocalDate, type Plan } from '@coach/shared';

import { hasExistingData, loadDemoData } from '../../../apps/web/src/demoData/loadDemoData';
import {
  DEMO_COLLECTIONS,
  EXPECTED_EDGE_START_DATE,
  EXPECTED_START_DATE,
  EXPECTED_UTC_START_DATE,
  NON_DEMO_COLLECTIONS,
  NOW,
  NOW_TZ_EDGE,
  TIME_ZONE,
  UTC_ZONE,
  createFakeAdapter,
  expectedCounts,
  expectedDemoData,
  expectedStartDate,
  expectedWriteTotal,
  expectedWritesByCollection,
  makeExistingRecord,
  makeServices,
  sortById,
  type AdapterHarness,
} from './f02-fixtures';

function normalize<T>(records: readonly T[]): T[] {
  return JSON.parse(JSON.stringify(records)) as T[];
}

function writtenRecords(harness: AdapterHarness, collection: (typeof DEMO_COLLECTIONS)[number]) {
  return harness.writes.filter((call) => call.collection === collection).map((call) => call.record);
}

async function thrownBy(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
    return null;
  } catch (error) {
    return error;
  }
}

describe('AC-F02-4 — one load writes the whole 12-week dataset through services.adapter only', () => {
  it('writes the exact generated records into the ten collections and returns demoDatasetCounts', async () => {
    const harness = createFakeAdapter();
    const data = expectedDemoData();
    const expected = expectedWritesByCollection(data);

    // The fixture start date is the contracted Monday and matches the shared helpers.
    expect(EXPECTED_START_DATE).toBe('2026-09-07');
    expect(EXPECTED_START_DATE).toBe(expectedStartDate(NOW, TIME_ZONE));
    expect(data.plan.weeks[0]?.startDate).toBe(EXPECTED_START_DATE);
    expect(new Date(`${EXPECTED_START_DATE}T00:00:00.000Z`).getUTCDay()).toBe(1);

    const counts = await loadDemoData(makeServices(harness));

    expect(counts).toStrictEqual(demoDatasetCounts(data));
    expect(counts).toStrictEqual({
      activities: 20,
      laps: 62,
      strengthSessions: 36,
      runReviews: 22,
      strengthReviews: 36,
      followUps: 36,
      weeklyReviews: 12,
      planWeeks: 12,
    });

    const writtenCollections = [...new Set(harness.writes.map((call) => call.collection))].sort();
    expect(writtenCollections).toStrictEqual([...DEMO_COLLECTIONS].sort());

    for (const collection of DEMO_COLLECTIONS) {
      const actual = writtenRecords(harness, collection);
      expect(actual).toHaveLength(expected[collection].length);
      expect(new Set(actual.map((record) => record.id)).size).toBe(actual.length);
      expect(harness.recordCount(collection)).toBe(expected[collection].length);

      if (collection === 'laps') {
        // Generator laps carry no record envelope of their own; the loader lifts each into a
        // deterministic stored record (the adapter only stores SyncableRecords).
        for (const record of actual) {
          expect(typeof record.id).toBe('string');
          expect(record.id.length).toBeGreaterThan(0);
          expect(typeof record.schemaVersion).toBe('number');
          expect(Number.isFinite(Date.parse(record.createdAt))).toBe(true);
          expect(Number.isFinite(Date.parse(record.updatedAt))).toBe(true);
          expect(record.deletedAt).toBeNull();
        }
        continue;
      }

      expect(sortById(actual).map((record) => record.id)).toStrictEqual(
        sortById(expected[collection]).map((record) => record.id),
      );
      expect(normalize(sortById(actual))).toStrictEqual(normalize(sortById(expected[collection])));
    }

    // The two profile-collection records are the generator's profile and goal; plans/settings match.
    expect(
      sortById(writtenRecords(harness, 'profile'))
        .map((record) => record.id)
        .sort(),
    ).toStrictEqual([data.profile.id, data.goal.id].sort());
    expect(normalize(writtenRecords(harness, 'plans'))).toStrictEqual(normalize([data.plan]));
    expect(normalize(writtenRecords(harness, 'settings'))).toStrictEqual(
      normalize([data.settings]),
    );

    expect(harness.writes).toHaveLength(expectedWriteTotal(data));
    expect(harness.totalRecords()).toBe(expectedWriteTotal(data));

    for (const collection of NON_DEMO_COLLECTIONS) {
      expect(writtenRecords(harness, collection)).toStrictEqual([]);
      expect(harness.recordCount(collection)).toBe(0);
    }

    // Reading no record, deleting nothing, no export/import shortcut.
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
    expect(harness.calls.export).toBe(0);
    expect(harness.calls.import).toBe(0);
  });

  it('derives startDate from services.now in services.timeZone through the shared date helpers', async () => {
    expect(toLocalDate(NOW_TZ_EDGE, 'Asia/Jakarta')).toBe('2026-12-07');
    expect(toLocalDate(NOW_TZ_EDGE, UTC_ZONE)).toBe('2026-12-06');
    expect(EXPECTED_EDGE_START_DATE).toBe(expectedStartDate(NOW_TZ_EDGE, 'Asia/Jakarta'));
    expect(EXPECTED_UTC_START_DATE).toBe(expectedStartDate(NOW_TZ_EDGE, UTC_ZONE));
    expect(EXPECTED_EDGE_START_DATE).toBe('2026-09-14');
    expect(EXPECTED_UTC_START_DATE).toBe('2026-09-07');

    const jakarta = createFakeAdapter();
    await loadDemoData(makeServices(jakarta, { now: () => NOW_TZ_EDGE, timeZone: 'Asia/Jakarta' }));
    const jakartaPlan = jakarta.records('plans')[0] as unknown as Plan | undefined;
    expect(jakartaPlan?.weeks[0]?.startDate).toBe(EXPECTED_EDGE_START_DATE);
    expect(normalize(jakarta.records('plans'))).toStrictEqual(
      normalize([expectedDemoData(EXPECTED_EDGE_START_DATE).plan]),
    );

    const utc = createFakeAdapter();
    await loadDemoData(makeServices(utc, { now: () => NOW_TZ_EDGE, timeZone: UTC_ZONE }));
    const utcPlan = utc.records('plans')[0] as unknown as Plan | undefined;
    expect(utcPlan?.weeks[0]?.startDate).toBe(EXPECTED_UTC_START_DATE);
    expect(normalize(utc.records('plans'))).toStrictEqual(
      normalize([expectedDemoData(EXPECTED_UTC_START_DATE).plan]),
    );
  });
});

describe('AC-F02-6 — a second load upserts, never duplicates and never deletes', () => {
  it('returns the same counts, keeps the same ids/timestamps and leaves no duplicate record', async () => {
    const harness = createFakeAdapter();
    const services = makeServices(harness);
    const data = expectedDemoData();
    const expected = expectedWritesByCollection(data);

    const first = await loadDemoData(services);
    expect(first).toStrictEqual(expectedCounts(data));
    const firstSnapshot = Object.fromEntries(
      DEMO_COLLECTIONS.map((collection) => [
        collection,
        normalize(sortById(harness.records(collection))),
      ]),
    );
    const writesAfterFirst = harness.writes.length;
    expect(writesAfterFirst).toBe(expectedWriteTotal(data));

    const second = await loadDemoData(services);

    expect(second).toStrictEqual(first);
    expect(harness.writes.length).toBe(writesAfterFirst * 2);

    for (const collection of DEMO_COLLECTIONS) {
      const records = harness.records(collection);
      expect(records).toHaveLength(expected[collection].length);
      expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
      expect(normalize(sortById(records))).toStrictEqual(firstSnapshot[collection]);

      if (collection === 'laps') {
        // Lap records are deterministic across loads as well (same ids/envelope).
        continue;
      }

      for (const record of records) {
        const match = expected[collection].find((candidate) => candidate.id === record.id);
        expect(match, `unexpected id ${record.id} in ${collection}`).toBeDefined();
        // Timestamps are the generator's deterministic stamps, not services.now().
        expect(record.createdAt).toBe(match?.createdAt);
        expect(record.updatedAt).toBe(match?.updatedAt);
      }
    }

    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
  });
});

describe('AC-F02-11 / REQ-F02-10 — nothing outside the ten collections is written or lost', () => {
  it('keeps advice, adjustments, drafts and syncQueue out of the write path and unchanged', async () => {
    const seeded = Object.fromEntries(
      NON_DEMO_COLLECTIONS.map((collection) => [
        collection,
        [makeExistingRecord(`existing-${collection}`)],
      ]),
    );
    const harness = createFakeAdapter(seeded);

    await loadDemoData(makeServices(harness));

    for (const collection of NON_DEMO_COLLECTIONS) {
      expect(writtenRecords(harness, collection).length).toBe(0);
      expect(normalize(sortById(harness.records(collection)))).toStrictEqual(
        normalize(sortById(seeded[collection] as ReturnType<typeof makeExistingRecord>[])),
      );
    }
    expect(harness.deletes).toStrictEqual([]);
  });

  it('never overwrites or deletes a pre-existing record with a different id in a written collection', async () => {
    const seeded = Object.fromEntries(
      DEMO_COLLECTIONS.map((collection) => [
        collection,
        [makeExistingRecord(`existing-${collection}`)],
      ]),
    );
    const harness = createFakeAdapter(seeded);
    const expected = expectedWritesByCollection();

    await loadDemoData(makeServices(harness));

    for (const collection of DEMO_COLLECTIONS) {
      const existing = (seeded[collection] as ReturnType<typeof makeExistingRecord>[])[0];
      const records = harness.records(collection);
      expect(records).toHaveLength(expected[collection].length + 1);
      const kept = records.find((record) => record.id === existing.id);
      expect(kept).toStrictEqual(existing);
      expect(harness.deletes).toStrictEqual([]);
    }
  });
});

describe('REQ-F02-5 — hasExistingData checks the ten written collections only', () => {
  it('is false for an empty store and true for one record in any written collection', async () => {
    const empty = createFakeAdapter();
    expect(await hasExistingData(makeServices(empty))).toBe(false);
    expect(empty.writes).toStrictEqual([]);
    expect(empty.deletes).toStrictEqual([]);
    expect(empty.calls.export).toBe(0);
    expect(empty.calls.import).toBe(0);

    for (const collection of DEMO_COLLECTIONS) {
      const harness = createFakeAdapter({ [collection]: [makeExistingRecord()] });
      expect(await hasExistingData(makeServices(harness)), collection).toBe(true);
      expect(harness.writes, collection).toStrictEqual([]);
      expect(harness.deletes, collection).toStrictEqual([]);
      expect(harness.calls.export, collection).toBe(0);
      expect(harness.calls.import, collection).toBe(0);
    }
  });

  it('is false when only non-written collections hold records and still writes nothing', async () => {
    const seeded = Object.fromEntries(
      NON_DEMO_COLLECTIONS.map((collection) => [collection, [makeExistingRecord()]]),
    );
    const harness = createFakeAdapter(seeded);

    expect(await hasExistingData(makeServices(harness))).toBe(false);
    expect(harness.writes).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
  });
});

describe('REQ-F02-4/REQ-F02-6 — invalid input and adapter failures fail closed', () => {
  it('rejects with a RangeError and writes nothing for a bad injected clock or timezone', async () => {
    for (const overrides of [
      { now: (): string => 'not-a-timestamp' },
      { now: (): string => '2026-13-40T00:00:00.000Z' },
      { timeZone: 'Mars/Olympus' },
    ]) {
      const harness = createFakeAdapter();
      const error = await thrownBy(() => loadDemoData(makeServices(harness, overrides)));

      expect(error, JSON.stringify(overrides)).toBeInstanceOf(RangeError);
      expect(harness.writes).toStrictEqual([]);
      expect(harness.writeAttempts).toStrictEqual([]);
      expect(harness.deletes).toStrictEqual([]);
      expect(harness.totalRecords()).toBe(0);
    }
  });

  it('propagates a list failure from hasExistingData without writing or deleting', async () => {
    const harness = createFakeAdapter();
    harness.setListFailure(() => new Error('RAW-LIST-FAILURE'));

    const error = await thrownBy(() => hasExistingData(makeServices(harness)));

    expect(error).toBeInstanceOf(Error);
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.export).toBe(0);
    expect(harness.calls.import).toBe(0);
  });

  it('propagates a write failure without deleting, exporting or importing anything', async () => {
    const harness = createFakeAdapter();
    harness.setWriteFailure(() => new Error('RAW-WRITE-FAILURE'));

    const error = await thrownBy(() => loadDemoData(makeServices(harness)));

    expect(error).toBeInstanceOf(Error);
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts.length).toBeGreaterThan(0);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
    expect(harness.calls.export).toBe(0);
    expect(harness.calls.import).toBe(0);
    expect(harness.totalRecords()).toBe(0);
  });

  it('uses the shared barrel inputs: DEMO_SEED and the 12-week generator contract', async () => {
    // A second loader run with a shifted clock must produce a dataset for the shifted Monday,
    // proving the loader uses the shared 12-week generator rather than a copied fixture.
    const shiftedNow = '2026-12-13T05:00:00.000Z';
    const shiftedStart = expectedStartDate(shiftedNow, TIME_ZONE, 12);
    expect(shiftedStart).toBe('2026-09-14');
    const harness = createFakeAdapter();

    await loadDemoData(makeServices(harness, { now: () => shiftedNow }));

    expect(normalize(harness.records('plans'))).toStrictEqual(
      normalize([expectedDemoData(shiftedStart).plan]),
    );
    expect(harness.writes.filter((call) => call.collection === 'activities')).toHaveLength(
      expectedDemoData(shiftedStart).activities.length,
    );
    expect(DEMO_SEED).toBeTypeOf('number');
  });
});
