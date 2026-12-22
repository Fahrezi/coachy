/**
 * F10 — Barrel acceptance tests (REQ-F10-7).
 *
 * `packages/storage/src/index.ts` is the package barrel: it must re-export
 * every contracted name and no `PACKAGE_NAME` placeholder.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/storage/src/index';
import * as fileExport from '../../../packages/storage/src/file-export';
import * as localAdapter from '../../../packages/storage/src/local-adapter';
import {
  isTombstone as mergeIsTombstone,
  mergeRecords as mergeMergeRecords,
} from '../../../packages/storage/src/merge';
import * as migrations from '../../../packages/storage/src/migrations';
import * as schema from '../../../packages/storage/src/schema';
import {
  COLLECTION_NAMES as typesCollectionNames,
  REVIEW_COLLECTION_NAMES as typesReviewCollectionNames,
} from '../../../packages/storage/src/types';

/**
 * DR-69 B (Phase 05 F01/F02/F03, QA-only, pre-authorized, exact and additive):
 * the runtime surface grows 3 → 11 → 12 → 16 — F02 adds exactly
 * `REVIEW_COLLECTION_NAMES` (DR-67) and F03 retires `STORAGE_FILE_EXPORT_PENDING`
 * in favour of the five FileExport names (F03 card §Interface Contract). Nothing
 * is removed from the Phase 02 set without a stricter replacement and the
 * assertion stays `toEqual` on the full sorted key list, so an extra or a missing
 * export still fails.
 */
const RUNTIME_EXPORTS = [
  'COLLECTION_NAMES',
  'isTombstone',
  'mergeRecords',
  'REVIEW_COLLECTION_NAMES',
  'STORAGE_DB_NAME',
  'STORAGE_SCHEMA_VERSION',
  'STORAGE_STORES_BY_VERSION',
  'STORAGE_MIGRATIONS',
  'applySchema',
  'LocalAdapter',
  'createLocalAdapter',
  'ImportValidationError',
  'canonicalExportJson',
  'checksumOf',
  'exportAll',
  'importAll',
] as const;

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
  it('exposes exactly the sixteen contracted runtime values and nothing else', () => {
    expect(Object.keys(barrel).sort()).toEqual([...RUNTIME_EXPORTS].sort());
    expect(Object.keys(barrel)).toHaveLength(16);
  });

  it('retires PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.values(barrel)).not.toContain('@coach/storage');
  });

  it('preserves module identity (the barrel re-exports, never re-implements)', () => {
    expect(barrel.mergeRecords).toBe(mergeMergeRecords);
    expect(barrel.isTombstone).toBe(mergeIsTombstone);
    expect(barrel.COLLECTION_NAMES).toBe(typesCollectionNames);
    // F02: the review-name constant is re-exported by identity too, not copied.
    expect(barrel.REVIEW_COLLECTION_NAMES).toBe(typesReviewCollectionNames);
  });

  it('re-exports the F01 schema, migrations and adapter symbols by identity', () => {
    expect(barrel.STORAGE_DB_NAME).toBe(schema.STORAGE_DB_NAME);
    expect(barrel.STORAGE_SCHEMA_VERSION).toBe(schema.STORAGE_SCHEMA_VERSION);
    expect(barrel.STORAGE_STORES_BY_VERSION).toBe(schema.STORAGE_STORES_BY_VERSION);
    expect(barrel.applySchema).toBe(schema.applySchema);
    expect(barrel.STORAGE_MIGRATIONS).toBe(migrations.STORAGE_MIGRATIONS);
    expect(barrel.LocalAdapter).toBe(localAdapter.LocalAdapter);
    expect(barrel.createLocalAdapter).toBe(localAdapter.createLocalAdapter);
    // F03: the retired placeholder is replaced by the FileExport module surface,
    // re-exported by identity rather than re-implemented in the barrel.
    expect('STORAGE_FILE_EXPORT_PENDING' in localAdapter).toBe(false);
    expect(barrel.ImportValidationError).toBe(fileExport.ImportValidationError);
    expect(barrel.canonicalExportJson).toBe(fileExport.canonicalExportJson);
    expect(barrel.checksumOf).toBe(fileExport.checksumOf);
    expect(barrel.exportAll).toBe(fileExport.exportAll);
    expect(barrel.importAll).toBe(fileExport.importAll);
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
