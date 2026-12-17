import { describe, expect, expectTypeOf, it } from 'vitest';

import type { StorageAdapter } from './adapter';
import type { CollectionName, ExportBlob, ListQuery, StorageChange, SyncableRecord } from './types';
import { COLLECTION_NAMES } from './types';

function stubRead(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
function stubRead(collection: CollectionName): Promise<SyncableRecord[]>;
// Overload declarations keep the read contract exact; the implementation only
// needs to satisfy both signatures for this type-contract fixture.
async function stubRead(
  collection: CollectionName,
  id?: string,
): Promise<SyncableRecord | null | SyncableRecord[]> {
  if (collection === 'profile' && id !== undefined) {
    return null;
  }
  return id === undefined ? [] : null;
}

const listeners = new Set<(change: StorageChange) => void>();

function stubOnChange(cb: (change: StorageChange) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * A typed literal carrying exactly the seven contracted members. If the
 * interface grew an extra required member, this assignment would stop
 * type-checking.
 */
const exactStub: StorageAdapter = {
  read: stubRead,
  write: async (collection: CollectionName, record: SyncableRecord): Promise<void> => {
    void collection;
    void record;
  },
  list: async (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
    void collection;
    void query;
    return [];
  },
  delete: async (collection: CollectionName, id: string): Promise<void> => {
    void collection;
    void id;
  },
  export: async (): Promise<ExportBlob> => {
    const collections = Object.fromEntries(
      COLLECTION_NAMES.map((name) => [name, [] as SyncableRecord[]]),
    ) as Record<CollectionName, SyncableRecord[]>;
    return {
      schemaVersion: 1,
      exportedAt: '2026-12-06T05:30:00Z',
      checksum: '0'.repeat(64),
      collections,
    };
  },
  import: async (blob: ExportBlob) => {
    void blob;
    return { added: 0, updated: 0, deleted: 0, skipped: 0 };
  },
  onChange: stubOnChange,
};

describe('StorageAdapter interface', () => {
  it('declares exactly the seven contracted members and no other', () => {
    expectTypeOf<keyof StorageAdapter>().toEqualTypeOf<
      'read' | 'write' | 'list' | 'delete' | 'export' | 'import' | 'onChange'
    >();
  });

  it('is implementable by an object with exactly the seven members (strict, no any)', () => {
    const adapter: StorageAdapter = exactStub;
    expect(Object.keys(adapter).sort()).toEqual([
      'delete',
      'export',
      'import',
      'list',
      'onChange',
      'read',
      'write',
    ]);
  });

  it('overloads read: a single record/null with an id, an array without', async () => {
    const single = await exactStub.read('profile', '01ARZ3NDEKTSV4RRFFQ69G5FAV');
    const all = await exactStub.read('profile');

    expectTypeOf(single).toEqualTypeOf<SyncableRecord | null>();
    expectTypeOf(all).toEqualTypeOf<SyncableRecord[]>();
    expect(single).toBeNull();
    expect(all).toEqual([]);
  });

  it('returns promises from all async operations and an unsubscribe function from onChange', async () => {
    const record: SyncableRecord = {
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      schemaVersion: 1,
      createdAt: '2026-12-06T05:30:00Z',
      updatedAt: '2026-12-06T05:30:00Z',
      deletedAt: null,
    };

    await expect(exactStub.write('plans', record)).resolves.toBeUndefined();
    await expect(exactStub.list('plans', { limit: 1 })).resolves.toEqual([]);
    await expect(exactStub.delete('plans', record.id)).resolves.toBeUndefined();
    const blob = await exactStub.export();
    expect(Object.keys(blob.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    await expect(exactStub.import(blob)).resolves.toEqual({
      added: 0,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });

    const received: StorageChange[] = [];
    const unsubscribe = exactStub.onChange((change) => received.push(change));
    expect(typeof unsubscribe).toBe('function');
    expect(received).toEqual([]);
    expect(unsubscribe()).toBeUndefined();
    expect(listeners.size).toBe(0);
  });
});
