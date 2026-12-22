/**
 * F01 — the activity store and the duplicate-refusal flow (AC-F01-8; REQ-F01-7,
 * DR-75 item 1).
 *
 * Contract under test:
 * - `createActivityStore(adapter)` implements `listActivities()`
 *   (`list('activities')`), `saveActivity(activity)` (exactly one
 *   `write('activities', activity)` per call) and `listPlans()` (`list('plans')`).
 * - Adapter errors reject unchanged: never swallowed, never converted, never
 *   logged (AGENTS: no health data in logs).
 * - Laps stay embedded in the activity document: the `laps` collection is never
 *   written in Phase 6.
 * - A re-imported file is refused by its digest before the second write, so the
 *   store still holds exactly one activity ("same file twice = one activity",
 *   plan §Acceptance-to-Test Map).
 *
 * The adapter is an in-memory double (DR-74 §C: no Dexie, no IndexedDB).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildActivityRecord } from '../../../apps/web/src/import/activity';
import { createActivityStore } from '../../../apps/web/src/import/activityStore';
import { findDuplicate, sha256Hex } from '../../../apps/web/src/import/duplicates';
import {
  captureRejection,
  createFakeAdapter,
  FIXED_ID,
  HIGHER_ID,
  makeActivity,
  makeDeps,
  makeDraft,
  makePlan,
  syntheticFileBytes,
} from './f01-fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AC-F01-8 — saveActivity and the read paths', () => {
  it('writes exactly one activities record per save call, including a backfilled activity', async () => {
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);

    const activity = makeActivity({ id: FIXED_ID });
    await store.saveActivity(activity);

    expect(adapter.calls).toEqual([
      { method: 'write', collection: 'activities', record: activity },
    ]);
    expect(adapter.rows('activities')).toEqual([activity]);

    const second = makeActivity({ id: HIGHER_ID });
    await store.saveActivity(second);
    expect(adapter.calls.filter((call) => call.method === 'write')).toHaveLength(2);
    expect(adapter.rows('activities')).toHaveLength(2);

    // Backfill: an activity dated before the app existed is written normally.
    const backfilled = makeActivity({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAX',
      startTime: '1998-03-14T06:00:00.000Z',
      localDate: '1998-03-14',
    });
    await store.saveActivity(backfilled);
    expect(adapter.rows('activities')).toContainEqual(backfilled);
  });

  it('lists activities and plans through the contracted collections, in adapter order', async () => {
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);

    const activities = [
      makeActivity({ id: FIXED_ID }),
      makeActivity({ id: '01ARZ3NDEKTSV4RRFFQ69G5FAX', startTime: '2026-12-01T06:00:00.000Z' }),
      makeActivity({ id: HIGHER_ID, startTime: '2026-11-30T06:00:00.000Z' }),
    ];
    const plan = makePlan();
    adapter.seed('activities', activities);
    adapter.seed('plans', [plan]);

    const listedActivities = await store.listActivities();
    expect(listedActivities).toEqual(activities);
    expect(listedActivities.map((activity) => activity.id)).toEqual(activities.map((a) => a.id));

    const listedPlans = await store.listPlans();
    expect(listedPlans).toEqual([plan]);

    expect(adapter.calls).toEqual([
      { method: 'list', collection: 'activities' },
      { method: 'list', collection: 'plans' },
    ]);
  });

  it('surfaces adapter rejections unchanged and never logs them', async () => {
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);
    const spies = (['log', 'error', 'warn', 'info', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    const writeFailure = new Error('adapter refused the write');
    adapter.failOn('write', writeFailure);
    expect(await captureRejection(() => store.saveActivity(makeActivity({ id: FIXED_ID })))).toBe(
      writeFailure,
    );

    const listFailure = new Error('adapter refused the list');
    adapter.failOn('list', listFailure);
    expect(await captureRejection(() => store.listActivities())).toBe(listFailure);
    expect(await captureRejection(() => store.listPlans())).toBe(listFailure);

    const logged = spies.flatMap((spy) => spy.mock.calls);
    expect(logged, 'no console output may carry activity data').toEqual([]);
  });

  it('never writes the laps collection and touches no other collection', async () => {
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);

    await store.saveActivity(makeActivity({ id: FIXED_ID }));
    await store.listActivities();
    await store.listPlans();

    const collections = [...new Set(adapter.calls.map((call) => call.collection))].sort();
    expect(collections).toEqual(['activities', 'plans']);
    expect(collections).not.toContain('laps');
    expect(adapter.rows('laps')).toEqual([]);
  });
});

describe('AC-F01-7 / AC-F01-8 — the same file imported twice', () => {
  it('is detected by the digest before the second write, so one activity is stored', async () => {
    const adapter = createFakeAdapter();
    const store = createActivityStore(adapter);
    const bytes = syntheticFileBytes('synthetic-fit-file');
    const digest = await sha256Hex(bytes);

    const draft = makeDraft({ fileSha256: digest });
    const record = buildActivityRecord(draft, makeDeps());
    await store.saveActivity(record);

    const existing = await store.listActivities();
    expect(existing).toHaveLength(1);

    // Second import of the identical bytes: the digest rule fires on the stored list.
    const decision = findDuplicate(
      {
        fileSha256: await sha256Hex(syntheticFileBytes('synthetic-fit-file')),
        startTime: draft.startTime,
        distanceM: draft.distanceM,
      },
      existing,
    );

    expect(decision).toEqual({ duplicate: true, rule: 'file-sha256', matchedId: FIXED_ID });
    expect(await store.listActivities()).toHaveLength(1);
    expect(adapter.calls.filter((call) => call.method === 'write')).toHaveLength(1);
  });
});
