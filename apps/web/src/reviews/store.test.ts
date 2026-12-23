import type { RunReview } from '@coach/shared';
import type { CollectionName, StorageAdapter, SyncableRecord } from '@coach/storage';
import { describe, expect, it } from 'vitest';

import type { ReviewDraft } from './draft';
import { draftTargetKey } from './draft';
import { createReviewStore, type ReviewStore } from './store';

const NOW = '2026-12-06T05:00:00.000Z';
const SESSION_ID = '01J000000000000000000000A1';

interface FakeCalls {
  adapter: StorageAdapter;
  lists: CollectionName[];
  writes: Array<{ collection: CollectionName; record: SyncableRecord }>;
  deletes: Array<{ collection: CollectionName; id: string }>;
}

/**
 * A double for the three adapter members the review store uses. The single cast at the boundary
 * keeps the double free of the adapter's overloaded `read` signature.
 */
function createFakeAdapter(
  seed: Partial<Record<CollectionName, SyncableRecord[]>> = {},
  failure?: Error,
): FakeCalls {
  const lists: CollectionName[] = [];
  const writes: FakeCalls['writes'] = [];
  const deletes: FakeCalls['deletes'] = [];

  const adapter = {
    read: async (): Promise<null> => null,
    write: async (collection: CollectionName, record: SyncableRecord): Promise<void> => {
      if (failure !== undefined) {
        throw failure;
      }
      writes.push({ collection, record });
    },
    list: async (collection: CollectionName): Promise<SyncableRecord[]> => {
      if (failure !== undefined) {
        throw failure;
      }
      lists.push(collection);
      return seed[collection] ?? [];
    },
    delete: async (collection: CollectionName, id: string): Promise<void> => {
      if (failure !== undefined) {
        throw failure;
      }
      deletes.push({ collection, id });
    },
    export: async (): Promise<never> => {
      throw new Error('not used by the review store');
    },
    import: async (): Promise<never> => {
      throw new Error('not used by the review store');
    },
    onChange: (): (() => void) => () => undefined,
  } as unknown as StorageAdapter;

  return { adapter, lists, writes, deletes };
}

/** One valid run review; `RunReview` is assignable to the adapter's `SyncableRecord`. */
function runReview(): RunReview {
  return {
    id: '01J000000000000000000000B1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    plannedSessionId: SESSION_ID,
    activityId: null,
    sessionDate: '2026-12-06',
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
  };
}

function draft(): ReviewDraft {
  return {
    id: '01J000000000000000000000C1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    targetKey: draftTargetKey('run', SESSION_ID),
    kind: 'run',
    form: { feltStrength: 3 },
  };
}

/**
 * Every method, the exact collection it must touch and whether it reads or writes. The table is
 * the contract of REQ-F01-2: one adapter call per method, on the matching collection.
 */
const READS: readonly (readonly [keyof ReviewStore, CollectionName])[] = [
  ['listRunReviews', 'runReviews'],
  ['listStrengthReviews', 'strengthReviews'],
  ['listFollowUps', 'followUps'],
  ['listDrafts', 'drafts'],
  ['listPlans', 'plans'],
  ['listActivities', 'activities'],
];

const WRITES: readonly (readonly [Exclude<keyof ReviewStore, 'deleteDraft'>, CollectionName])[] = [
  ['saveRunReview', 'runReviews'],
  ['saveStrengthReview', 'strengthReviews'],
  ['saveFollowUp', 'followUps'],
  ['saveDraft', 'drafts'],
];

describe('ReviewStore — one adapter call per method on the matching collection', () => {
  it.each(READS)(
    'AC-F01-2: %s reads the %s collection exactly once',
    async (method, collection) => {
      const fake = createFakeAdapter();
      const store = createReviewStore(fake.adapter);

      await (store[method] as () => Promise<unknown>)();

      expect(fake.lists).toStrictEqual([collection]);
      expect(fake.writes).toStrictEqual([]);
      expect(fake.deletes).toStrictEqual([]);
    },
  );

  it.each(WRITES)(
    'AC-F01-2: %s writes the %s collection exactly once',
    async (method, collection) => {
      const fake = createFakeAdapter();
      const store = createReviewStore(fake.adapter);
      const record = collection === 'drafts' ? draft() : runReview();

      await (store[method] as (value: unknown) => Promise<void>)(record);

      expect(fake.writes).toStrictEqual([{ collection, record }]);
      expect(fake.lists).toStrictEqual([]);
    },
  );

  it('AC-F01-2: deleteDraft deletes one draft from the drafts collection', async () => {
    const fake = createFakeAdapter();
    const store = createReviewStore(fake.adapter);
    const record = draft();

    await store.deleteDraft(record.id);

    expect(fake.deletes).toStrictEqual([{ collection: 'drafts', id: record.id }]);
    expect(fake.writes).toStrictEqual([]);
  });

  it('AC-F01-2: a listed run review is returned unchanged', async () => {
    const record = runReview();
    const fake = createFakeAdapter({ runReviews: [record] });
    const store = createReviewStore(fake.adapter);

    await expect(store.listRunReviews()).resolves.toStrictEqual([record]);
  });

  it('AC-F01-3: listDrafts drops a malformed row instead of throwing', async () => {
    const valid = draft();
    const malformed = { ...valid, targetKey: 'run:not-a-ulid' } as unknown as SyncableRecord;
    const fake = createFakeAdapter({
      drafts: [valid as SyncableRecord, malformed],
    });
    const store = createReviewStore(fake.adapter);

    await expect(store.listDrafts()).resolves.toStrictEqual([valid]);
  });
});

describe('ReviewStore — failure modes', () => {
  it('AC-F01-2: adapter rejections propagate unchanged (by identity)', async () => {
    const failure = new Error('storage unavailable');
    const store = createReviewStore(createFakeAdapter({}, failure).adapter);

    await expect(store.listRunReviews()).rejects.toBe(failure);
    await expect(store.listDrafts()).rejects.toBe(failure);
    await expect(store.listPlans()).rejects.toBe(failure);
    await expect(store.saveDraft(draft())).rejects.toBe(failure);
    await expect(store.deleteDraft(draft().id)).rejects.toBe(failure);
  });
});
