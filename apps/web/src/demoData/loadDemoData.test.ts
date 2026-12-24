import { describe, expect, it, vi } from 'vitest';

import { DEMO_SEED, demoDatasetCounts, generateDemoData } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../app/services';
import { hasExistingData, loadDemoData } from './loadDemoData';

const NOW = '2026-12-06T05:00:00.000Z';

/** The ten collections the loader writes (REQ-F02-4) and the four it must never touch. */
const WRITTEN_COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'settings',
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
] as const;
const UNTOUCHED_COLLECTIONS = ['advice', 'adjustments', 'drafts', 'syncQueue'] as const;

const EXISTING_RECORD: SyncableRecord = {
  id: '01J000000000000000000000A1',
  schemaVersion: 1,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
};

interface StoredLap extends SyncableRecord {
  readonly activityId: string;
  readonly index: number;
  readonly distanceM: number;
  readonly durationS: number;
  readonly avgHr: number | null;
}

interface MemoryAdapterOptions {
  readonly seed?: Partial<Record<CollectionName, readonly SyncableRecord[]>>;
  readonly failWriteAfter?: number;
  readonly listError?: Error;
  readonly writeError?: Error;
}

interface MemoryAdapter {
  readonly adapter: StorageAdapter;
  readonly rows: Map<CollectionName, Map<string, SyncableRecord>>;
  readonly writes: { readonly collection: CollectionName; readonly record: SyncableRecord }[];
  readonly lists: { readonly collection: CollectionName; readonly limit: number | undefined }[];
  readonly resumeWrites: () => void;
}

function createMemoryAdapter(options: MemoryAdapterOptions = {}): MemoryAdapter {
  const rows = new Map<CollectionName, Map<string, SyncableRecord>>();
  for (const name of COLLECTION_NAMES) {
    rows.set(name, new Map((options.seed?.[name] ?? []).map((record) => [record.id, record])));
  }

  const writes: { readonly collection: CollectionName; readonly record: SyncableRecord }[] = [];
  const lists: { readonly collection: CollectionName; readonly limit: number | undefined }[] = [];
  let remainingWrites = options.failWriteAfter ?? Number.POSITIVE_INFINITY;

  const read = (async (collection: CollectionName, id?: string) => {
    const table = rows.get(collection) ?? new Map<string, SyncableRecord>();
    if (id === undefined) {
      return [...table.values()];
    }
    return table.get(id) ?? null;
  }) as unknown as StorageAdapter['read'];

  const adapter: StorageAdapter = {
    read,
    write: async (collection, record) => {
      if (options.writeError !== undefined) {
        throw options.writeError;
      }
      if (remainingWrites <= 0) {
        throw new Error('write failed');
      }
      remainingWrites -= 1;
      writes.push({ collection, record });
      rows.get(collection)?.set(record.id, record);
    },
    list: async (collection, query) => {
      if (options.listError !== undefined) {
        throw options.listError;
      }
      lists.push({ collection, limit: query?.limit });
      const all = [...(rows.get(collection)?.values() ?? [])];
      return query?.limit === undefined ? all : all.slice(0, query.limit);
    },
    delete: async (collection, id) => {
      rows.get(collection)?.delete(id);
    },
    export: async (): Promise<ExportBlob> => {
      const collections = {} as Record<CollectionName, SyncableRecord[]>;
      for (const name of COLLECTION_NAMES) {
        collections[name] = [...(rows.get(name)?.values() ?? [])];
      }
      return {
        schemaVersion: 2,
        exportedAt: NOW,
        checksum: `sha256:${'0'.repeat(64)}`,
        collections,
      };
    },
    import: async (): Promise<ImportResult> => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return {
    adapter,
    rows,
    writes,
    lists,
    resumeWrites: () => {
      remainingWrites = Number.POSITIVE_INFINITY;
    },
  };
}

function servicesFor(adapter: StorageAdapter, now = NOW, timeZone = 'Asia/Jakarta'): AppServices {
  return { adapter, now: () => now, timeZone };
}

function rowsOf(memory: MemoryAdapter, collection: CollectionName): SyncableRecord[] {
  return [...(memory.rows.get(collection)?.values() ?? [])];
}

function countOf(memory: MemoryAdapter, collection: CollectionName): number {
  return memory.rows.get(collection)?.size ?? 0;
}

function snapshotIds(memory: MemoryAdapter): Record<CollectionName, string[]> {
  const snapshot = {} as Record<CollectionName, string[]>;
  for (const name of COLLECTION_NAMES) {
    snapshot[name] = rowsOf(memory, name)
      .map((record) => record.id)
      .sort();
  }
  return snapshot;
}

function snapshotSizes(memory: MemoryAdapter): Record<CollectionName, number> {
  const snapshot = {} as Record<CollectionName, number>;
  for (const name of COLLECTION_NAMES) {
    snapshot[name] = countOf(memory, name);
  }
  return snapshot;
}

// The local date of NOW in Asia/Jakarta is Sunday 2026-12-06, so week 1 starts Monday 2026-09-07.
const EXPECTED = generateDemoData({ seed: DEMO_SEED, startDate: '2026-09-07', weeks: 12 });
const EXPECTED_COUNTS = demoDatasetCounts(EXPECTED);

describe('loadDemoData — the 12-week dataset into the ten collections (REQ-F02-4, AC-F02-4)', () => {
  it('writes the whole dataset through the adapter only, into exactly the ten collections', async () => {
    const memory = createMemoryAdapter();

    const counts = await loadDemoData(servicesFor(memory.adapter));

    expect(counts).toStrictEqual(EXPECTED_COUNTS);
    expect(counts.activities).toBe(20);
    expect(counts.runReviews).toBe(22);
    expect(counts.strengthSessions).toBe(36);
    expect(counts.planWeeks).toBe(12);

    const collections = [...new Set(memory.writes.map((call) => call.collection))].sort();
    expect(collections).toStrictEqual([...WRITTEN_COLLECTIONS].sort());

    expect(countOf(memory, 'profile')).toBe(2);
    expect(countOf(memory, 'plans')).toBe(1);
    expect(countOf(memory, 'settings')).toBe(1);
    expect(countOf(memory, 'activities')).toBe(counts.activities);
    expect(countOf(memory, 'laps')).toBe(counts.laps);
    expect(countOf(memory, 'strength')).toBe(counts.strengthSessions);
    expect(countOf(memory, 'runReviews')).toBe(counts.runReviews);
    expect(countOf(memory, 'strengthReviews')).toBe(counts.strengthReviews);
    expect(countOf(memory, 'followUps')).toBe(counts.followUps);
    expect(countOf(memory, 'weeklyReviews')).toBe(counts.weeklyReviews);
  });

  it('stores the generated records verbatim, with the goal in the profile collection', async () => {
    const memory = createMemoryAdapter();

    await loadDemoData(servicesFor(memory.adapter));

    expect(rowsOf(memory, 'profile')).toStrictEqual([EXPECTED.profile, EXPECTED.goal]);
    expect(rowsOf(memory, 'plans')).toStrictEqual([EXPECTED.plan]);
    expect(rowsOf(memory, 'settings')).toStrictEqual([EXPECTED.settings]);
    expect(rowsOf(memory, 'activities')).toStrictEqual([...EXPECTED.activities]);
    expect(rowsOf(memory, 'strength')).toStrictEqual([...EXPECTED.strengthSessions]);
    expect(rowsOf(memory, 'runReviews')).toStrictEqual([...EXPECTED.runReviews]);
    expect(rowsOf(memory, 'strengthReviews')).toStrictEqual([...EXPECTED.strengthReviews]);
    expect(rowsOf(memory, 'followUps')).toStrictEqual([...EXPECTED.followUps]);
    expect(rowsOf(memory, 'weeklyReviews')).toStrictEqual([...EXPECTED.weeklyReviews]);
  });

  it('gives every written lap row a record envelope, the lap fields and a stable unique id', async () => {
    const memory = createMemoryAdapter();

    const counts = await loadDemoData(servicesFor(memory.adapter));
    const laps = rowsOf(memory, 'laps') as StoredLap[];

    expect(laps).toHaveLength(counts.laps);
    expect(new Set(laps.map((lap) => lap.id)).size).toBe(counts.laps);
    for (const lap of laps) {
      expect(typeof lap.id).toBe('string');
      expect(lap.schemaVersion).toBeGreaterThanOrEqual(1);
      expect(typeof lap.createdAt).toBe('string');
      expect(lap.deletedAt).toBeNull();
      expect(lap.activityId).toBe(lap.id.replace(/-lap-\d+$/, ''));
      expect(Number.isInteger(lap.index)).toBe(true);
      expect(Number.isFinite(lap.distanceM)).toBe(true);
      expect(Number.isFinite(lap.durationS)).toBe(true);
    }
  });

  it('never writes advice, adjustments, drafts or syncQueue (REQ-F02-10, AC-F02-11)', async () => {
    const memory = createMemoryAdapter();

    await loadDemoData(servicesFor(memory.adapter));

    for (const collection of UNTOUCHED_COLLECTIONS) {
      expect(memory.writes.some((call) => call.collection === collection)).toBe(false);
      expect(countOf(memory, collection)).toBe(0);
    }
    expect(memory.writes.some((call) => call.collection === 'settings')).toBe(true);
  });
});

describe('loadDemoData — start date from the injected clock and zone (REQ-F02-4)', () => {
  it('starts week 1 on the Monday 12 weeks before the local date of services.now()', async () => {
    const memory = createMemoryAdapter();

    await loadDemoData(servicesFor(memory.adapter));

    const plan = rowsOf(memory, 'plans')[0] as unknown as {
      readonly weeks: readonly { readonly startDate: string }[];
    };
    expect(plan.weeks).toHaveLength(12);
    expect(plan.weeks[0]?.startDate).toBe('2026-09-07');
    expect(plan).toStrictEqual(EXPECTED.plan);
  });

  it('resolves the local date in services.timeZone, across the midnight boundary', async () => {
    // 2026-12-06T20:00Z is already Monday 2026-12-07 in Asia/Jakarta but still Sunday in UTC.
    const jakarta = createMemoryAdapter();
    const utc = createMemoryAdapter();

    await loadDemoData(servicesFor(jakarta.adapter, '2026-12-06T20:00:00.000Z', 'Asia/Jakarta'));
    await loadDemoData(servicesFor(utc.adapter, '2026-12-06T20:00:00.000Z', 'UTC'));

    const jakartaPlan = rowsOf(jakarta, 'plans')[0] as unknown as {
      readonly weeks: readonly { readonly startDate: string }[];
    };
    const utcPlan = rowsOf(utc, 'plans')[0] as unknown as {
      readonly weeks: readonly { readonly startDate: string }[];
    };
    expect(jakartaPlan.weeks[0]?.startDate).toBe('2026-09-14');
    expect(utcPlan.weeks[0]?.startDate).toBe('2026-09-07');
  });

  it('rejects with RangeError for a bad clock or an unknown zone and writes nothing', async () => {
    const badClock = createMemoryAdapter();
    const badZone = createMemoryAdapter();

    await expect(
      loadDemoData(servicesFor(badClock.adapter, 'not-an-instant')),
    ).rejects.toBeInstanceOf(RangeError);
    await expect(
      loadDemoData(servicesFor(badZone.adapter, NOW, 'Mars/Olympus')),
    ).rejects.toBeInstanceOf(RangeError);

    expect(badClock.writes).toHaveLength(0);
    expect(badZone.writes).toHaveLength(0);
  });
});

describe('hasExistingData — the non-destructive guard (REQ-F02-5, AC-F02-5)', () => {
  it('is false for an empty store and true after a load', async () => {
    const memory = createMemoryAdapter();

    expect(await hasExistingData(servicesFor(memory.adapter))).toBe(false);

    await loadDemoData(servicesFor(memory.adapter));

    expect(await hasExistingData(servicesFor(memory.adapter))).toBe(true);
  });

  it('is true when only a settings row exists', async () => {
    const memory = createMemoryAdapter({ seed: { settings: [EXISTING_RECORD] } });

    expect(await hasExistingData(servicesFor(memory.adapter))).toBe(true);
  });

  it('is false when only a non-written collection holds records (REQ-F02-5)', async () => {
    for (const collection of UNTOUCHED_COLLECTIONS) {
      const memory = createMemoryAdapter({ seed: { [collection]: [EXISTING_RECORD] } });

      expect(await hasExistingData(servicesFor(memory.adapter)), collection).toBe(false);
    }
  });

  it('only reads one row per written collection and never writes', async () => {
    const memory = createMemoryAdapter();

    await hasExistingData(servicesFor(memory.adapter));

    expect(memory.lists).toHaveLength(WRITTEN_COLLECTIONS.length);
    expect(memory.lists.every((call) => call.limit === 1)).toBe(true);
    expect([...memory.lists.map((call) => call.collection)].sort()).toStrictEqual(
      [...WRITTEN_COLLECTIONS].sort(),
    );
    expect(memory.writes).toHaveLength(0);
  });

  it('propagates a failing read unchanged', async () => {
    const memory = createMemoryAdapter({ listError: new Error('storage offline') });

    await expect(hasExistingData(servicesFor(memory.adapter))).rejects.toThrow('storage offline');
  });
});

describe('loadDemoData — idempotence and failure modes (AC-F02-6, AC-F02-7)', () => {
  it('a second load writes the same ids and adds no duplicate record', async () => {
    const memory = createMemoryAdapter();

    await loadDemoData(servicesFor(memory.adapter));
    const idsAfterFirst = snapshotIds(memory);
    const sizesAfterFirst = snapshotSizes(memory);

    const counts = await loadDemoData(servicesFor(memory.adapter));

    expect(counts).toStrictEqual(EXPECTED_COUNTS);
    expect(snapshotIds(memory)).toStrictEqual(idsAfterFirst);
    expect(snapshotSizes(memory)).toStrictEqual(sizesAfterFirst);
  });

  it('two independent loads produce identical ids for every collection', async () => {
    const first = createMemoryAdapter();
    const second = createMemoryAdapter();

    await loadDemoData(servicesFor(first.adapter));
    await loadDemoData(servicesFor(second.adapter));

    expect(snapshotIds(second)).toStrictEqual(snapshotIds(first));
  });

  it('a partial write rejects, and a retry completes without duplicating any record', async () => {
    const clean = createMemoryAdapter();
    await loadDemoData(servicesFor(clean.adapter));

    const memory = createMemoryAdapter({ failWriteAfter: 40 });
    await expect(loadDemoData(servicesFor(memory.adapter))).rejects.toThrow();
    expect(memory.writes).toHaveLength(40);

    memory.resumeWrites();
    const counts = await loadDemoData(servicesFor(memory.adapter));

    expect(counts).toStrictEqual(EXPECTED_COUNTS);
    expect(snapshotSizes(memory)).toStrictEqual(snapshotSizes(clean));
    expect(snapshotIds(memory)).toStrictEqual(snapshotIds(clean));
  });

  it('a failing write rejects with the adapter error and logs nothing', async () => {
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const memory = createMemoryAdapter({ writeError: new Error('disk full') });

    await expect(loadDemoData(servicesFor(memory.adapter))).rejects.toThrow('disk full');

    expect(memory.writes).toHaveLength(0);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    vi.restoreAllMocks();
  });
});
