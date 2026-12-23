/**
 * F01 — the `ReviewStore` over the Phase 5 `StorageAdapter` (AC-F01-2; REQ-F01-2; DR-86).
 *
 * Contract under test:
 * - each of the eleven methods is **one** adapter call on the matching collection:
 *   `runReviews`, `strengthReviews`, `followUps`, `drafts` (write + delete) and the
 *   read-only `plans` / `activities`;
 * - list results are the adapter's rows (same values, adapter order), saves forward
 *   the record unchanged, and `deleteDraft` deletes by id from `drafts`;
 * - an adapter rejection propagates **by identity** (no swallow, no retry, no
 *   conversion) and nothing is logged (AGENTS: no health data in logs);
 * - no collection outside the contract is touched, `weeklyReviews` is not exposed
 *   here, and the store never deletes a draft on a review save (that ordering
 *   belongs to the save flow, DR-86) — the store stays a thin wrapper.
 *
 * The adapter is an in-memory double (DR-86: no Dexie, no IndexedDB).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CollectionName } from '@coach/storage';
import { parseReviewDraft } from '../../../apps/web/src/reviews/draft';
import type { ReviewStore } from '../../../apps/web/src/reviews/store';
import {
  DRAFT_ID,
  RUN_TODAY_ID,
  createFakeAdapter,
  loadReviewStoreFactory,
  makeDraftRow,
  makeFollowUp,
  makePlan,
  makeRunReview,
  makeStrengthReview,
  runToday,
  type AdapterCall,
  type StoreMethod,
} from './f01-fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

/** One contracted method, the single adapter call it must make, and how to invoke it. */
interface Operation {
  readonly name: StoreMethod;
  readonly expected: AdapterCall;
  readonly run: (store: ReviewStore) => Promise<unknown>;
}

const OPERATIONS: readonly Operation[] = [
  {
    name: 'listRunReviews',
    expected: { method: 'list', collection: 'runReviews' },
    run: (store) => store.listRunReviews(),
  },
  {
    name: 'saveRunReview',
    expected: { method: 'write', collection: 'runReviews' },
    run: (store) => store.saveRunReview(makeRunReview()),
  },
  {
    name: 'listStrengthReviews',
    expected: { method: 'list', collection: 'strengthReviews' },
    run: (store) => store.listStrengthReviews(),
  },
  {
    name: 'saveStrengthReview',
    expected: { method: 'write', collection: 'strengthReviews' },
    run: (store) => store.saveStrengthReview(makeStrengthReview()),
  },
  {
    name: 'listFollowUps',
    expected: { method: 'list', collection: 'followUps' },
    run: (store) => store.listFollowUps(),
  },
  {
    name: 'saveFollowUp',
    expected: { method: 'write', collection: 'followUps' },
    run: (store) => store.saveFollowUp(makeFollowUp()),
  },
  {
    name: 'listDrafts',
    expected: { method: 'list', collection: 'drafts' },
    run: (store) => store.listDrafts(),
  },
  {
    name: 'saveDraft',
    expected: { method: 'write', collection: 'drafts' },
    run: (store) => store.saveDraft(makeDraftRow()),
  },
  {
    name: 'deleteDraft',
    expected: { method: 'delete', collection: 'drafts', id: DRAFT_ID },
    run: (store) => store.deleteDraft(DRAFT_ID),
  },
  {
    name: 'listPlans',
    expected: { method: 'list', collection: 'plans' },
    run: (store) => store.listPlans(),
  },
  {
    name: 'listActivities',
    expected: { method: 'list', collection: 'activities' },
    run: (store) => store.listActivities(),
  },
];

/** The compared shape of a recorded adapter call (the record payload is compared separately). */
function callShape(call: AdapterCall): AdapterCall {
  return call.id === undefined
    ? { method: call.method, collection: call.collection }
    : { method: call.method, collection: call.collection, id: call.id };
}

describe('AC-F01-2 — one adapter call per store method, on the matching collection', () => {
  it('maps every contracted method to exactly one call on its collection', async () => {
    const factory = await loadReviewStoreFactory();
    expect(OPERATIONS).toHaveLength(11);

    for (const operation of OPERATIONS) {
      const adapter = createFakeAdapter();
      const store = await factory(adapter);
      await operation.run(store);

      expect(
        adapter.calls.map(callShape),
        `${operation.name} must be exactly one adapter call`,
      ).toEqual([operation.expected]);
    }
  });

  it('returns the adapter rows unchanged and in adapter order', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const reviews = [
      makeRunReview({ id: '01ARZ3NDEKTSV4RRFFQ69G5FD0' }),
      makeRunReview({ id: '01ARZ3NDEKTSV4RRFFQ69G5FD1', plannedSessionId: null }),
    ];
    const plan = makePlan([runToday()]);
    adapter.seed('runReviews', reviews);
    adapter.seed('plans', [plan]);

    const store = await factory(adapter);

    await expect(store.listRunReviews()).resolves.toEqual(reviews);
    await expect(store.listPlans()).resolves.toEqual([plan]);
    expect(adapter.calls.map(callShape)).toEqual([
      { method: 'list', collection: 'runReviews' },
      { method: 'list', collection: 'plans' },
    ]);
  });

  it('writes each record once, unchanged, to its own collection', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const store = await factory(adapter);

    const runReview = makeRunReview();
    const draft = makeDraftRow({ createdAt: '2026-12-06T10:00:00.000Z' });
    const followUp = makeFollowUp();

    await store.saveRunReview(runReview);
    await store.saveDraft(draft);
    await store.saveFollowUp(followUp);

    const writes = adapter.calls.filter((call) => call.method === 'write');
    expect(writes.map((call) => call.collection)).toEqual(['runReviews', 'drafts', 'followUps']);
    expect(writes.map((call) => call.record)).toEqual([runReview, draft, followUp]);
    expect(adapter.rows('runReviews')).toEqual([runReview]);
    expect(adapter.rows('drafts')).toEqual([draft]);
    expect(adapter.rows('followUps')).toEqual([followUp]);

    // The store forwards the caller's envelope: it stamps no timestamp of its own.
    const writtenDraft = adapter.rows('drafts')[0];
    expect(writtenDraft?.id).toBe(draft.id);
    expect(writtenDraft?.createdAt).toBe('2026-12-06T10:00:00.000Z');
    expect(writtenDraft?.updatedAt).toBe(draft.updatedAt);
    expect(writtenDraft?.schemaVersion).toBe(1);
    expect(writtenDraft?.deletedAt).toBeNull();
  });

  it('deletes a draft by id and leaves the other draft rows alone', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const kept = makeDraftRow({ id: '01ARZ3NDEKTSV4RRFFQ69G5FD2', targetKey: 'strength:adhoc' });
    const removed = makeDraftRow({ id: DRAFT_ID });
    adapter.seed('drafts', [kept, removed]);

    const store = await factory(adapter);
    await store.deleteDraft(DRAFT_ID);

    expect(adapter.rows('drafts')).toEqual([kept]);
    expect(adapter.calls.map(callShape)).toEqual([
      { method: 'delete', collection: 'drafts', id: DRAFT_ID },
    ]);
  });
});

describe('AC-F01-3 — the draft round-trip through the store', () => {
  it('saves, lists and restores a draft, and drops a malformed row instead of throwing', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const store = await factory(adapter);

    const draft = makeDraftRow({
      form: { feltStrength: 3, rpe: 6, note: 'synthetic note' },
    });
    await store.saveDraft(draft);

    // save → list → restore: the stored row comes back through the strict schema.
    const listed = await store.listDrafts();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.id).toBe(draft.id);
    expect(listed[0]?.targetKey).toBe(draft.targetKey);
    expect(listed[0]?.form).toEqual(draft.form);
    expect(parseReviewDraft(listed[0])).not.toBeNull();

    // A malformed stored row fails closed: it is dropped, the valid one survives and
    // nothing is thrown at the screen that asked for its draft.
    const junk = [
      { ...draft, id: '01ARZ3NDEKTSV4RRFFQ69G5FD9', form: { rpe: 99 } },
      { ...draft, id: '01ARZ3NDEKTSV4RRFFQ69G5FDA', targetKey: 'run:' },
      null,
    ];
    adapter.seed('drafts', [draft, ...junk] as never);

    const survivors = await store.listDrafts();
    expect(survivors.map((row) => row.id)).toEqual([draft.id]);
    expect(survivors).toEqual(listed);
  });
});

describe('AC-F01-2 — failure modes and privacy', () => {
  it('propagates adapter rejections by identity, once, without logging', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const store = await factory(adapter);
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    const listFailure = new Error('adapter refused the list');
    adapter.failOn('list', listFailure);
    const listAttempt = store.listDrafts().catch((error: unknown) => error);
    expect(await listAttempt).toBe(listFailure);
    expect(adapter.calls).toHaveLength(1);

    adapter.reset();
    const writeFailure = new Error('quota exceeded');
    adapter.failOn('write', writeFailure);
    expect(await store.saveRunReview(makeRunReview()).catch((error: unknown) => error)).toBe(
      writeFailure,
    );
    expect(adapter.calls).toHaveLength(1);

    adapter.reset();
    const deleteFailure = new Error('adapter refused the delete');
    adapter.failOn('delete', deleteFailure);
    expect(await store.deleteDraft(DRAFT_ID).catch((error: unknown) => error)).toBe(deleteFailure);
    expect(adapter.calls).toHaveLength(1);

    const logged = spies.flatMap((spy) => spy.mock.calls);
    expect(logged, 'no console output may carry review data').toEqual([]);
  });

  it('touches no collection outside the contract and never deletes a draft on a review save', async () => {
    const factory = await loadReviewStoreFactory();
    const adapter = createFakeAdapter();
    const store = await factory(adapter);

    await store.saveRunReview(makeRunReview({ plannedSessionId: RUN_TODAY_ID }));
    expect(adapter.calls.map((call) => call.collection)).toEqual(['runReviews']);
    expect(adapter.calls.some((call) => call.method === 'delete')).toBe(false);

    for (const operation of OPERATIONS) {
      await operation.run(store);
    }

    const touched = [...new Set(adapter.calls.map((call) => call.collection))].sort();
    const allowed: CollectionName[] = [
      'activities',
      'drafts',
      'followUps',
      'plans',
      'runReviews',
      'strengthReviews',
    ];
    expect(touched).toEqual(allowed);
    expect(touched).not.toContain('weeklyReviews');
    expect(touched).not.toContain('profile');
    expect(touched).not.toContain('settings');
  });
});
