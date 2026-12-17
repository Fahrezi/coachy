import { describe, expect, expectTypeOf, it } from 'vitest';

import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  MergeableRecord,
  StorageChange,
  SyncableRecord,
} from './types';
import { COLLECTION_NAMES } from './types';

const CONTRACTED_COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
] as const satisfies readonly CollectionName[];

const REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const;

describe('COLLECTION_NAMES', () => {
  it('lists exactly the nine Phase 4 collections in the contracted order', () => {
    expect(COLLECTION_NAMES).toEqual(CONTRACTED_COLLECTIONS);
    expect(COLLECTION_NAMES).toHaveLength(9);
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });

  it('contains none of the Phase 5 review collections (DR-03)', () => {
    for (const reviewCollection of REVIEW_COLLECTIONS) {
      expect(COLLECTION_NAMES).not.toContain(reviewCollection);
    }
  });

  it('has no duplicate collection names', () => {
    expect(new Set(COLLECTION_NAMES).size).toBe(COLLECTION_NAMES.length);
  });
});

describe('record contracts', () => {
  it('types CollectionName as the exact nine-name union', () => {
    expectTypeOf<CollectionName>().toEqualTypeOf<(typeof CONTRACTED_COLLECTIONS)[number]>();
    expectTypeOf(COLLECTION_NAMES).toEqualTypeOf<readonly CollectionName[]>();
  });

  it('makes every SyncableRecord assignable to MergeableRecord', () => {
    const acceptsMergeable = (record: MergeableRecord): MergeableRecord => record;
    const syncable: SyncableRecord = {
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      schemaVersion: 1,
      createdAt: '2026-12-06T05:30:00Z',
      updatedAt: '2026-12-06T06:30:00Z',
      deletedAt: null,
    };

    const merged: MergeableRecord = acceptsMergeable(syncable);
    expect(merged).toBe(syncable);
    expect(merged.id).toBe(syncable.id);
  });

  it('accepts the optional ListQuery fields and requires none', () => {
    const empty: ListQuery = {};
    const full: ListQuery = {
      ids: ['a', 'b'],
      updatedSince: '2026-12-06T05:30:00Z',
      includeDeleted: true,
      limit: 10,
      offset: 0,
    };

    expect(empty).toEqual({});
    expect(full.limit).toBe(10);
    expectTypeOf<ListQuery>().toEqualTypeOf<{
      ids?: string[];
      updatedSince?: string;
      includeDeleted?: boolean;
      limit?: number;
      offset?: number;
    }>();
  });

  it('types StorageChange with the two event types', () => {
    const write: StorageChange = { collection: 'plans', id: 'p1', type: 'write' };
    const remove: StorageChange = { collection: 'plans', id: 'p1', type: 'delete' };

    expect(write.type).toBe('write');
    expect(remove.type).toBe('delete');
    expectTypeOf<StorageChange['type']>().toEqualTypeOf<'write' | 'delete'>();
  });

  it('requires all nine collections in an ExportBlob and reports ImportResult counts', () => {
    const collections = Object.fromEntries(
      COLLECTION_NAMES.map((name) => [name, [] as SyncableRecord[]]),
    ) as Record<CollectionName, SyncableRecord[]>;
    const blob: ExportBlob = {
      schemaVersion: 1,
      exportedAt: '2026-12-06T05:30:00Z',
      checksum: 'a'.repeat(64),
      collections,
    };
    const result: ImportResult = { added: 12, updated: 3, deleted: 0, skipped: 1 };

    expect(Object.keys(blob.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    expect(result).toEqual({ added: 12, updated: 3, deleted: 0, skipped: 1 });
    expect(Object.keys({ added: 0, updated: 0, deleted: 0, skipped: 0 }).sort()).toEqual([
      'added',
      'deleted',
      'skipped',
      'updated',
    ]);
  });
});
