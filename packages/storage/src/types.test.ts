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
import { COLLECTION_NAMES, REVIEW_COLLECTION_NAMES } from './types';

/** The nine Phase 4 collections, byte-identical to the F10 contract (DR-16). */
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

/** The five review tables this phase adds, in the contracted order (DR-03, DR-67). */
const REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const satisfies readonly CollectionName[];

const ALL_COLLECTIONS = [...CONTRACTED_COLLECTIONS, ...REVIEW_COLLECTIONS] as const;

describe('COLLECTION_NAMES', () => {
  it('AC-F02-1: lists the nine Phase 4 collections first, then the five review tables', () => {
    expect(COLLECTION_NAMES).toEqual(ALL_COLLECTIONS);
    expect(COLLECTION_NAMES).toHaveLength(14);
    expect(Object.isFrozen(COLLECTION_NAMES)).toBe(true);
  });

  it('AC-F02-1: keeps the first nine entries and their order byte-identical', () => {
    expect(COLLECTION_NAMES.slice(0, 9)).toStrictEqual([...CONTRACTED_COLLECTIONS]);
    expect(COLLECTION_NAMES.slice(0, 9)).toStrictEqual([
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
    ]);
  });

  it('AC-F02-1: appends the review names after the nine, in the contracted order', () => {
    expect(COLLECTION_NAMES.slice(9)).toStrictEqual([
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ]);
  });

  it('AC-F02-1: has no duplicate collection names', () => {
    expect(new Set(COLLECTION_NAMES).size).toBe(COLLECTION_NAMES.length);
  });
});

describe('REVIEW_COLLECTION_NAMES', () => {
  it('AC-F02-1: is exactly the five review tables in the contracted order, frozen', () => {
    expect(REVIEW_COLLECTION_NAMES).toStrictEqual([...REVIEW_COLLECTIONS]);
    expect(REVIEW_COLLECTION_NAMES).toHaveLength(5);
    expect(Object.isFrozen(REVIEW_COLLECTION_NAMES)).toBe(true);
  });

  it('AC-F02-1: is the tail of COLLECTION_NAMES, so the two cannot drift', () => {
    expect([...REVIEW_COLLECTION_NAMES]).toStrictEqual(COLLECTION_NAMES.slice(9));
    for (const name of REVIEW_COLLECTION_NAMES) {
      expect(COLLECTION_NAMES).toContain(name);
    }
  });

  it('AC-F02-1: contains none of the nine base collections', () => {
    for (const base of CONTRACTED_COLLECTIONS) {
      expect(REVIEW_COLLECTION_NAMES).not.toContain(base);
    }
  });
});

describe('record contracts', () => {
  it('AC-F02-1: types CollectionName as the exact fourteen-name union', () => {
    expectTypeOf<CollectionName>().toEqualTypeOf<(typeof ALL_COLLECTIONS)[number]>();
    expectTypeOf(COLLECTION_NAMES).toEqualTypeOf<readonly CollectionName[]>();
    expectTypeOf(REVIEW_COLLECTION_NAMES).toEqualTypeOf<readonly CollectionName[]>();
  });

  it('AC-F02-1: keeps the other contracts unchanged (envelope, query, change)', () => {
    expectTypeOf<SyncableRecord>().toEqualTypeOf<{
      id: string;
      schemaVersion: number;
      createdAt: string;
      updatedAt: string;
      deletedAt: string | null;
    }>();
    expectTypeOf<ListQuery>().toEqualTypeOf<{
      ids?: string[];
      updatedSince?: string;
      includeDeleted?: boolean;
      limit?: number;
      offset?: number;
    }>();
    expectTypeOf<StorageChange>().toEqualTypeOf<{
      collection: CollectionName;
      id: string;
      type: 'write' | 'delete';
    }>();
    expectTypeOf<ImportResult>().toEqualTypeOf<{
      added: number;
      updated: number;
      deleted: number;
      skipped: number;
    }>();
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

  it('AC-F02-5: requires all fourteen collections in an ExportBlob and reports ImportResult counts', () => {
    const collections = Object.fromEntries(
      COLLECTION_NAMES.map((name) => [name, [] as SyncableRecord[]]),
    ) as Record<CollectionName, SyncableRecord[]>;
    const blob: ExportBlob = {
      schemaVersion: 2,
      exportedAt: '2026-12-06T05:30:00Z',
      checksum: 'a'.repeat(64),
      collections,
    };
    const result: ImportResult = { added: 12, updated: 3, deleted: 0, skipped: 1 };

    expect(Object.keys(blob.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    expect(Object.keys(blob.collections)).toHaveLength(14);
    expect(result).toEqual({ added: 12, updated: 3, deleted: 0, skipped: 1 });
    expect(Object.keys({ added: 0, updated: 0, deleted: 0, skipped: 0 }).sort()).toEqual([
      'added',
      'deleted',
      'skipped',
      'updated',
    ]);
  });
});
