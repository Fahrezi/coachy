/**
 * F10 — Barrel acceptance tests (REQ-F10-7).
 *
 * `packages/storage/src/index.ts` is the package barrel: it must re-export
 * every contracted name and no `PACKAGE_NAME` placeholder.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/storage/src/index';
import {
  isTombstone as mergeIsTombstone,
  mergeRecords as mergeMergeRecords,
} from '../../../packages/storage/src/merge';
import { COLLECTION_NAMES as typesCollectionNames } from '../../../packages/storage/src/types';

const RUNTIME_EXPORTS = ['COLLECTION_NAMES', 'isTombstone', 'mergeRecords'] as const;

const ERASED_TYPE_NAMES = [
  'CollectionName',
  'SyncableRecord',
  'MergeableRecord',
  'ListQuery',
  'StorageChange',
  'ExportBlob',
  'ImportResult',
  'StorageAdapter',
] as const;

describe('REQ-F10-7 — the barrel exports every contract name', () => {
  it('exposes exactly the three contracted runtime values and nothing else', () => {
    expect(Object.keys(barrel).sort()).toEqual([...RUNTIME_EXPORTS].sort());
  });

  it('retires PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.values(barrel)).not.toContain('@coach/storage');
  });

  it('preserves module identity (the barrel re-exports, never re-implements)', () => {
    expect(barrel.mergeRecords).toBe(mergeMergeRecords);
    expect(barrel.isTombstone).toBe(mergeIsTombstone);
    expect(barrel.COLLECTION_NAMES).toBe(typesCollectionNames);
  });

  it('the eight type names are erased at runtime (types are not values)', () => {
    for (const name of ERASED_TYPE_NAMES) {
      expect(name in barrel, `${name} must be a type-only export`).toBe(false);
    }
  });

  it('behaves as the same merge API through the barrel', () => {
    const local = { id: 'B', updatedAt: '2026-12-06T10:00:00Z', deletedAt: null };
    const remote = { id: 'A', updatedAt: '2026-12-06T09:00:00Z', deletedAt: null };
    const tombstone = {
      id: 'B',
      updatedAt: '2026-12-06T11:00:00Z',
      deletedAt: '2026-12-06T11:00:00Z',
    };

    expect(barrel.isTombstone(local)).toBe(false);
    expect(barrel.isTombstone(tombstone)).toBe(true);
    expect(barrel.mergeRecords([local], [remote])).toEqual([remote, local]);
    expect(barrel.mergeRecords([local], [tombstone])).toEqual([tombstone]);
    expect(barrel.COLLECTION_NAMES).toContain('syncQueue');
  });
});
