import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createLocalAdapter,
  LocalAdapter,
  STORAGE_FILE_EXPORT_PENDING,
  type LocalAdapterOptions,
} from './local-adapter';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ListQuery,
  type StorageChange,
  type SyncableRecord,
} from './types';

const START_ISO = '2026-03-01T08:00:00.000Z';
const START_MS = Date.parse(START_ISO);
const DB_NAME = 'f01-local';

type Payload = SyncableRecord & {
  payload: string;
  long: string;
  control: string;
  nested: unknown;
};

function makeRecord(overrides: Partial<SyncableRecord> & { id: string }): SyncableRecord {
  return {
    schemaVersion: 1,
    createdAt: START_ISO,
    updatedAt: START_ISO,
    deletedAt: null,
    ...overrides,
  };
}

interface Harness {
  adapter: LocalAdapter;
  now: () => string;
  advance: (ms: number) => void;
}

const opened: LocalAdapter[] = [];

function track(adapter: LocalAdapter): LocalAdapter {
  opened.push(adapter);
  return adapter;
}

/** Fresh `IDBFactory` per test: no global `fake-indexeddb/auto`, no cross-test state. */
function harness(options: Partial<LocalAdapterOptions> = {}): Harness {
  let currentMs = START_MS;
  const now = (): string => new Date(currentMs).toISOString();
  const adapter = track(
    createLocalAdapter({ name: DB_NAME, indexedDB: new IDBFactory(), now, ...options }),
  );
  return {
    adapter,
    now,
    advance: (ms: number): void => {
      currentMs += ms;
    },
  };
}

afterEach(async () => {
  const adapters = opened.splice(0);
  // Close every connection first so a delete never blocks on a sibling adapter.
  for (const adapter of adapters) {
    await adapter.close();
  }
  for (const adapter of adapters) {
    await adapter.deleteDatabase();
  }
  vi.restoreAllMocks();
});

describe('read', () => {
  it('round-trips a record in all nine collections and returns null for a missing id', async () => {
    const { adapter } = harness();

    for (const collection of COLLECTION_NAMES) {
      const record = makeRecord({ id: `id-${collection}` });
      await adapter.write(collection, record);
      expect(await adapter.read(collection, record.id)).toEqual(record);
      expect(await adapter.read(collection)).toEqual([record]);
    }

    expect(await adapter.read('plans', 'missing')).toBeNull();
  });

  it('returns tombstones from read(id) and from the all-rows overload, sorted by id', async () => {
    const { adapter, advance } = harness();

    for (const id of ['b', 'a', 'c']) {
      await adapter.write('activities', makeRecord({ id }));
    }
    advance(1_000);
    await adapter.delete('activities', 'b');

    const rows = await adapter.read('activities');
    expect(rows.map((row) => row.id)).toEqual(['a', 'b', 'c']);
    expect(rows[1]?.deletedAt).toBe('2026-03-01T08:00:01.000Z');
    expect((await adapter.read('activities', 'b'))?.deletedAt).toBe('2026-03-01T08:00:01.000Z');
  });

  it('fails closed on an unknown collection with a RangeError naming collection', async () => {
    const { adapter } = harness();
    const unknown = 'nope' as CollectionName;

    await expect(adapter.read(unknown, 'x')).rejects.toThrow(RangeError);
    const error: unknown = await adapter.read(unknown).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('collection');
    expect((error as RangeError).message).toContain('nope');
    await expect(adapter.write(unknown, makeRecord({ id: 'x' }))).rejects.toThrow(/collection/);
    await expect(adapter.list(unknown)).rejects.toThrow(/collection/);
    await expect(adapter.delete(unknown, 'x')).rejects.toThrow(/collection/);
  });
});

describe('write', () => {
  it('upserts by id: a second write replaces the row and never duplicates it', async () => {
    const { adapter } = harness();

    await adapter.write('profile', makeRecord({ id: 'p1', updatedAt: '2026-03-01T09:00:00Z' }));
    const updated = makeRecord({
      id: 'p1',
      schemaVersion: 2,
      updatedAt: '2026-03-01T10:00:00.000Z',
    });
    await adapter.write('profile', updated);

    expect(await adapter.read('profile')).toEqual([updated]);
    expect(await adapter.read('profile', 'p1')).toEqual(updated);
  });

  it('preserves extra own fields verbatim, including untrusted payloads', async () => {
    const { adapter } = harness();
    const payload = '<script>alert(1)</script>';
    const long = 'x'.repeat(5_000);
    const control = 'a\u0000b\u001fc';
    const record: Payload = {
      ...makeRecord({ id: 'r1' }),
      payload,
      long,
      control,
      nested: { list: [1, 2, 3], flag: true },
    };

    await adapter.write('advice', record);
    const stored = (await adapter.read('advice', 'r1')) as Payload | null;

    expect(stored).toEqual(record);
    expect(stored?.payload).toBe(payload);
    expect(stored?.long).toHaveLength(5_000);
    expect(stored?.control).toBe(control);
  });

  const INVALID_ENVELOPES: Array<{ path: string; record: unknown }> = [
    { path: 'record.id', record: { ...makeRecord({ id: 'r1' }), id: '' } },
    { path: 'record.id', record: { ...makeRecord({ id: 'r1' }), id: 7 } },
    { path: 'record.schemaVersion', record: { ...makeRecord({ id: 'r1' }), schemaVersion: 0 } },
    { path: 'record.schemaVersion', record: { ...makeRecord({ id: 'r1' }), schemaVersion: 1.5 } },
    { path: 'record.schemaVersion', record: { ...makeRecord({ id: 'r1' }), schemaVersion: '1' } },
    {
      path: 'record.createdAt',
      record: { ...makeRecord({ id: 'r1' }), createdAt: 'SECRET-VALUE' },
    },
    {
      path: 'record.createdAt',
      record: { ...makeRecord({ id: 'r1' }), createdAt: '2026-02-30T00:00:00.000Z' },
    },
    {
      path: 'record.createdAt',
      record: { ...makeRecord({ id: 'r1' }), createdAt: '2026-03-01T08:00:00' },
    },
    {
      path: 'record.updatedAt',
      record: { ...makeRecord({ id: 'r1' }), updatedAt: '2026-13-01T00:00:00.000Z' },
    },
    {
      path: 'record.updatedAt',
      record: { ...makeRecord({ id: 'r1' }), updatedAt: '2026-03-01T25:00:00.000Z' },
    },
    {
      path: 'record.deletedAt',
      record: { ...makeRecord({ id: 'r1' }), deletedAt: 'SECRET-VALUE' },
    },
    {
      path: 'record.deletedAt',
      record: { ...makeRecord({ id: 'r1' }), deletedAt: undefined },
    },
  ];

  it.each(INVALID_ENVELOPES)(
    'rejects $path with a value-free RangeError and writes nothing',
    async ({ path, record }) => {
      const { adapter } = harness();
      const changes: StorageChange[] = [];
      adapter.onChange((change) => changes.push(change));

      const error: unknown = await adapter
        .write('plans', record as SyncableRecord)
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(RangeError);
      const message = (error as RangeError).message;
      expect(message).toContain(path);
      expect(message).not.toContain('SECRET-VALUE');
      expect(await adapter.read('plans')).toEqual([]);
      expect(changes).toEqual([]);
    },
  );

  it('accepts second-precision instants and numeric offsets', async () => {
    const { adapter } = harness();
    const record = makeRecord({
      id: 'z1',
      createdAt: '2026-03-01T10:00:00+02:00',
      updatedAt: '2026-03-01T08:00:00Z',
    });

    await adapter.write('settings', record);
    expect(await adapter.read('settings', 'z1')).toEqual(record);
  });
});

describe('delete (soft)', () => {
  it('stamps deletedAt and updatedAt with the same injected now and keeps other fields', async () => {
    const { adapter, advance } = harness();
    await adapter.write('plans', makeRecord({ id: 'p1', updatedAt: '2026-03-01T09:00:00.000Z' }));
    advance(60_000);
    const changes: StorageChange[] = [];
    adapter.onChange((change) => changes.push(change));

    await adapter.delete('plans', 'p1');

    expect(await adapter.read('plans', 'p1')).toEqual({
      ...makeRecord({ id: 'p1' }),
      updatedAt: '2026-03-01T08:01:00.000Z',
      deletedAt: '2026-03-01T08:01:00.000Z',
    });
    expect(changes).toEqual([{ collection: 'plans', id: 'p1', type: 'delete' }]);
  });

  it('is a silent no-op for a missing id and for an already deleted row', async () => {
    const { adapter, advance } = harness();
    await adapter.write('plans', makeRecord({ id: 'p1' }));
    const changes: StorageChange[] = [];
    adapter.onChange((change) => changes.push(change));

    await adapter.delete('plans', 'missing');
    expect(await adapter.read('plans')).toHaveLength(1);
    expect(changes).toEqual([]);

    await adapter.delete('plans', 'p1');
    const tombstone = await adapter.read('plans', 'p1');
    advance(5_000);
    await adapter.delete('plans', 'p1');

    expect(await adapter.read('plans', 'p1')).toEqual(tombstone);
    expect(changes).toHaveLength(1);
  });

  it('keeps the row readable after a soft delete', async () => {
    const { adapter } = harness();
    await adapter.write('laps', makeRecord({ id: 'l1' }));
    await adapter.delete('laps', 'l1');

    expect((await adapter.read('laps', 'l1'))?.deletedAt).not.toBeNull();
  });
});

describe('list', () => {
  it('returns every live record sorted by id when no query is given', async () => {
    const { adapter } = harness();
    for (const id of ['c', 'a', 'b']) {
      await adapter.write('strength', makeRecord({ id }));
    }
    await adapter.delete('strength', 'b');

    expect((await adapter.list('strength')).map((row) => row.id)).toEqual(['a', 'c']);
  });

  it('filters by ids, including the empty set', async () => {
    const { adapter } = harness();
    for (const id of ['a', 'b', 'c']) {
      await adapter.write('laps', makeRecord({ id }));
    }

    expect((await adapter.list('laps', { ids: ['c', 'a'] })).map((row) => row.id)).toEqual([
      'a',
      'c',
    ]);
    expect(await adapter.list('laps', { ids: [] })).toEqual([]);
  });

  it('compares updatedSince as an inclusive instant boundary', async () => {
    const { adapter } = harness();
    await adapter.write(
      'activities',
      makeRecord({ id: 'a', updatedAt: '2026-03-01T08:00:00.000Z' }),
    );
    await adapter.write(
      'activities',
      makeRecord({ id: 'b', updatedAt: '2026-03-01T07:59:59.999Z' }),
    );
    await adapter.write(
      'activities',
      makeRecord({ id: 'c', updatedAt: '2026-03-01T10:00:00+02:00' }),
    );

    expect(
      (await adapter.list('activities', { updatedSince: '2026-03-01T08:00:00.000Z' })).map(
        (row) => row.id,
      ),
    ).toEqual(['a', 'c']);
    expect(
      (await adapter.list('activities', { updatedSince: '2026-03-01T07:59:59.999Z' })).map(
        (row) => row.id,
      ),
    ).toEqual(['a', 'b', 'c']);
    expect(
      (await adapter.list('activities', { updatedSince: '2026-03-01T10:00:00+02:00' })).map(
        (row) => row.id,
      ),
    ).toEqual(['a', 'c']);
  });

  it('excludes tombstones by default and includes them on request', async () => {
    const { adapter } = harness();
    await adapter.write('adjustments', makeRecord({ id: 'a' }));
    await adapter.write('adjustments', makeRecord({ id: 'b' }));
    await adapter.delete('adjustments', 'b');

    expect((await adapter.list('adjustments')).map((row) => row.id)).toEqual(['a']);
    expect(
      (await adapter.list('adjustments', { includeDeleted: false })).map((row) => row.id),
    ).toEqual(['a']);
    expect(
      (await adapter.list('adjustments', { includeDeleted: true })).map((row) => row.id),
    ).toEqual(['a', 'b']);
  });

  it('applies id order, then offset, then limit, with the documented boundaries', async () => {
    const { adapter } = harness();
    for (const id of ['d', 'a', 'c', 'b']) {
      await adapter.write('laps', makeRecord({ id }));
    }

    expect((await adapter.list('laps', { offset: 2, limit: 2 })).map((row) => row.id)).toEqual([
      'c',
      'd',
    ]);
    expect(await adapter.list('laps', { limit: 0 })).toEqual([]);
    expect((await adapter.list('laps', { limit: 10_000 })).map((row) => row.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    expect(await adapter.list('laps', { offset: 4 })).toEqual([]);
    expect(await adapter.list('laps', { offset: 5 })).toEqual([]);
  });

  it('pages a 500-row batch deterministically', async () => {
    const { adapter } = harness();
    const ids = Array.from({ length: 500 }, (_, index) => `id-${String(index).padStart(4, '0')}`);
    for (const id of ids) {
      await adapter.write('activities', makeRecord({ id }));
    }

    const page = await adapter.list('activities', { offset: 100, limit: 5 });
    expect(page.map((row) => row.id)).toEqual(ids.slice(100, 105));
    expect(await adapter.list('activities', { limit: 10_000 })).toHaveLength(500);
  });

  const INVALID_QUERIES: Array<{ field: string; query: ListQuery }> = [
    { field: 'query.limit', query: { limit: -1 } },
    { field: 'query.limit', query: { limit: 1.5 } },
    { field: 'query.limit', query: { limit: 10_001 } },
    { field: 'query.offset', query: { offset: -1 } },
    { field: 'query.offset', query: { offset: 1.5 } },
    { field: 'query.updatedSince', query: { updatedSince: 'SECRET-VALUE' } },
    { field: 'query.includeDeleted', query: { includeDeleted: 'yes' as unknown as boolean } },
    { field: 'query.ids', query: { ids: [1 as unknown as string] } },
    { field: 'query.ids', query: { ids: 'a' as unknown as string[] } },
    { field: 'query.unknown', query: { unknown: true } as unknown as ListQuery },
  ];

  it.each(INVALID_QUERIES)(
    'rejects an invalid $field with a named RangeError',
    async ({ field, query }) => {
      const { adapter } = harness();
      await adapter.write('plans', makeRecord({ id: 'p1' }));

      const error: unknown = await adapter.list('plans', query).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain(field);
      expect((error as RangeError).message).not.toContain('SECRET-VALUE');
    },
  );
});

describe('onChange', () => {
  it('delivers exactly one event per committed write and delete, in commit order', async () => {
    const { adapter } = harness();
    const changes: StorageChange[] = [];
    adapter.onChange((change) => changes.push(change));

    await adapter.write('plans', makeRecord({ id: 'p1' }));
    await adapter.write('plans', makeRecord({ id: 'p2' }));
    await adapter.delete('plans', 'p1');

    expect(changes).toEqual([
      { collection: 'plans', id: 'p1', type: 'write' },
      { collection: 'plans', id: 'p2', type: 'write' },
      { collection: 'plans', id: 'p1', type: 'delete' },
    ]);
  });

  it('keeps commit order for concurrent writes', async () => {
    const { adapter } = harness();
    const changes: StorageChange[] = [];
    adapter.onChange((change) => changes.push(change));

    await Promise.all(
      ['a', 'b', 'c', 'd', 'e'].map((id) => adapter.write('laps', makeRecord({ id }))),
    );

    expect(changes.map((change) => change.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('delivers once per registration when the same callback is registered twice', async () => {
    const { adapter } = harness();
    const changes: StorageChange[] = [];
    const listener = (change: StorageChange): void => {
      changes.push(change);
    };

    const unsubscribeFirst = adapter.onChange(listener);
    adapter.onChange(listener);
    await adapter.write('plans', makeRecord({ id: 'p1' }));
    expect(changes).toHaveLength(2);

    unsubscribeFirst();
    await adapter.write('plans', makeRecord({ id: 'p2' }));
    expect(changes.map((change) => change.id)).toEqual(['p1', 'p1', 'p2']);
  });

  it('unsubscribes idempotently and terminally', async () => {
    const { adapter } = harness();
    const changes: StorageChange[] = [];
    const unsubscribe = adapter.onChange((change) => changes.push(change));

    await adapter.write('plans', makeRecord({ id: 'p1' }));
    expect(typeof unsubscribe).toBe('function');
    expect(unsubscribe()).toBeUndefined();
    unsubscribe();
    await adapter.write('plans', makeRecord({ id: 'p2' }));

    expect(changes).toEqual([{ collection: 'plans', id: 'p1', type: 'write' }]);
  });

  it('isolates a throwing listener: the write commits, other listeners run and nothing is logged', async () => {
    const { adapter } = harness();
    const received: StorageChange[] = [];
    const spies = [vi.spyOn(console, 'error'), vi.spyOn(console, 'log'), vi.spyOn(console, 'warn')];
    adapter.onChange(() => {
      throw new Error('listener boom');
    });
    adapter.onChange((change) => received.push(change));

    await expect(adapter.write('advice', makeRecord({ id: 'a1' }))).resolves.toBeUndefined();

    expect(await adapter.read('advice', 'a1')).not.toBeNull();
    expect(received).toEqual([{ collection: 'advice', id: 'a1', type: 'write' }]);
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('export / import placeholders', () => {
  it('throws the pending message and changes nothing', async () => {
    const { adapter } = harness();
    await adapter.write('plans', makeRecord({ id: 'p1' }));
    const changes: StorageChange[] = [];
    adapter.onChange((change) => changes.push(change));

    const exportError: unknown = await adapter.export().catch((caught: unknown) => caught);
    const importError: unknown = await adapter
      .import({
        schemaVersion: 1,
        exportedAt: START_ISO,
        checksum: 'a'.repeat(64),
        collections: {} as Record<CollectionName, SyncableRecord[]>,
      })
      .catch((caught: unknown) => caught);

    expect((exportError as Error).message).toBe(STORAGE_FILE_EXPORT_PENDING);
    expect((importError as Error).message).toBe(STORAGE_FILE_EXPORT_PENDING);
    expect(STORAGE_FILE_EXPORT_PENDING).toBe('FileExport is delivered in Phase 5 F03');
    expect(changes).toEqual([]);
    expect(await adapter.read('plans')).toHaveLength(1);
  });
});

describe('lifecycle', () => {
  it('isolates adapters that use different database names', async () => {
    const { adapter: first } = harness({ name: 'f01-isolated-a' });
    const { adapter: second } = harness({ name: 'f01-isolated-b' });

    await first.write('plans', makeRecord({ id: 'p1' }));
    expect(await second.read('plans')).toEqual([]);

    await second.write('plans', makeRecord({ id: 'p2' }));
    expect((await first.read('plans')).map((row) => row.id)).toEqual(['p1']);
  });

  it('shares data between two adapters with the same name and factory', async () => {
    const factory = new IDBFactory();
    const now = (): string => START_ISO;
    const first = track(createLocalAdapter({ name: 'f01-shared', indexedDB: factory, now }));
    const second = track(createLocalAdapter({ name: 'f01-shared', indexedDB: factory, now }));

    await first.write('settings', makeRecord({ id: 's1' }));

    expect(await second.read('settings', 's1')).not.toBeNull();
  });

  it('reopens on reuse after close(), including delete', async () => {
    const { adapter } = harness();
    await adapter.write('plans', makeRecord({ id: 'p1' }));
    await adapter.close();

    expect(await adapter.read('plans', 'p1')).not.toBeNull();
    await adapter.write('plans', makeRecord({ id: 'p2' }));
    await adapter.delete('plans', 'p1');
    // read() keeps tombstones; list() hides them by default.
    expect((await adapter.list('plans')).map((row) => row.id)).toEqual(['p2']);
    expect((await adapter.read('plans')).map((row) => row.id)).toEqual(['p1', 'p2']);
  });

  it('deleteDatabase() empties the database and the adapter keeps working', async () => {
    const { adapter } = harness();
    await adapter.write('plans', makeRecord({ id: 'p1' }));

    await adapter.deleteDatabase();
    expect(await adapter.read('plans')).toEqual([]);

    await adapter.write('plans', makeRecord({ id: 'p2' }));
    expect((await adapter.read('plans')).map((row) => row.id)).toEqual(['p2']);
  });
});
