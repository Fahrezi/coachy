import type { Activity, Plan } from '@coach/shared';
import type { CollectionName, StorageAdapter, SyncableRecord } from '@coach/storage';
import { describe, expect, it } from 'vitest';

import { createActivityStore } from './activityStore';

const NOW = '2026-03-01T08:00:00.000Z';

const activity: Activity = {
  id: '01JQ0Z9W3M4N5P6Q7R8S9T0V1X',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  source: 'manual',
  startTime: '2026-03-01T06:15:00.000Z',
  localDate: '2026-03-01',
  distanceM: 8_000,
  movingTimeS: 2_400,
  avgHr: 150,
  maxHr: 168,
  cadence: null,
  elevationGainM: null,
  rpe: 5,
  painFlag: false,
  note: null,
  plannedSessionId: null,
  fileSha256: null,
  laps: [],
};

const plan: Plan = {
  id: '01JQ0Z9W3M4N5P6Q7R8S9T0V1Y',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'base-5k',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-02-23',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        {
          id: '01JQ0Z9W3M4N5P6Q7R8S9T0V1Z',
          weekNo: 1,
          day: 'mon',
          date: '2026-02-23',
          slot: 'quality',
          kind: 'easy',
          title: 'Easy 8 km',
          plannedDistanceM: 8_000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ],
};

interface FakeCalls {
  adapter: StorageAdapter;
  writes: Array<{ collection: CollectionName; record: SyncableRecord }>;
  lists: CollectionName[];
}

/**
 * A three-method double: `write` and `list` are the only members the store uses, the rest are
 * unused stubs. The single cast at the boundary keeps the double free of overloaded signatures.
 */
function createFakeAdapter(
  seed: Partial<Record<CollectionName, SyncableRecord[]>> = {},
  failure?: Error,
): FakeCalls {
  const writes: FakeCalls['writes'] = [];
  const lists: CollectionName[] = [];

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
    delete: async (): Promise<void> => undefined,
    export: async (): Promise<never> => {
      throw new Error('not used by the activity store');
    },
    import: async (): Promise<never> => {
      throw new Error('not used by the activity store');
    },
    onChange: (): (() => void) => () => undefined,
  } as unknown as StorageAdapter;

  return { adapter, writes, lists };
}

describe('createActivityStore', () => {
  it('writes exactly one activity record per save', async () => {
    const fake = createFakeAdapter();
    const store = createActivityStore(fake.adapter);

    await store.saveActivity(activity);

    expect(fake.writes).toHaveLength(1);
    expect(fake.writes[0]).toStrictEqual({ collection: 'activities', record: activity });
    expect(fake.lists).toStrictEqual([]);
  });

  it('lists activities from the activities collection', async () => {
    const fake = createFakeAdapter({ activities: [activity] });
    const store = createActivityStore(fake.adapter);

    await expect(store.listActivities()).resolves.toStrictEqual([activity]);
    expect(fake.lists).toStrictEqual(['activities']);
  });

  it('lists plans from the plans collection without writing', async () => {
    const fake = createFakeAdapter({ plans: [plan] });
    const store = createActivityStore(fake.adapter);

    await expect(store.listPlans()).resolves.toStrictEqual([plan]);
    expect(fake.lists).toStrictEqual(['plans']);
    expect(fake.writes).toStrictEqual([]);
  });

  it('surfaces adapter rejections unchanged', async () => {
    const failure = new Error('storage offline');
    const store = createActivityStore(createFakeAdapter({}, failure).adapter);

    await expect(store.listActivities()).rejects.toBe(failure);
    await expect(store.listPlans()).rejects.toBe(failure);
    await expect(store.saveActivity(activity)).rejects.toBe(failure);
  });
});
