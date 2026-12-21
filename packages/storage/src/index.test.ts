import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, expectTypeOf, it } from 'vitest';

import type { StorageAdapter } from './adapter';
import * as barrel from './index';
import { LocalAdapter as localAdapterModule } from './local-adapter';
import { isTombstone as isTombstoneModule, mergeRecords as mergeRecordsModule } from './merge';
import { STORAGE_MIGRATIONS as storageMigrationsModule } from './migrations';
import {
  COLLECTION_NAMES as collectionNamesModule,
  REVIEW_COLLECTION_NAMES as reviewCollectionNamesModule,
} from './types';

describe('@coach/storage public barrel', () => {
  it('re-exports the collection names in the contracted fourteen-name order', () => {
    expect(barrel.COLLECTION_NAMES).toBe(collectionNamesModule);
    expect([...barrel.COLLECTION_NAMES]).toEqual([
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ]);
  });

  it('re-exports the five review collection names', () => {
    expect(barrel.REVIEW_COLLECTION_NAMES).toBe(reviewCollectionNamesModule);
    expect([...barrel.REVIEW_COLLECTION_NAMES]).toEqual([
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ]);
  });

  it('re-exports the merge helpers', () => {
    expect(barrel.isTombstone).toBe(isTombstoneModule);
    expect(barrel.mergeRecords).toBe(mergeRecordsModule);
  });

  it('re-exports the Phase 5 F01 schema, migrations and local adapter surface', () => {
    expect(barrel.LocalAdapter).toBe(localAdapterModule);
    expect(typeof barrel.createLocalAdapter).toBe('function');
    expect(barrel.STORAGE_DB_NAME).toBe('coach-app');
    expect(barrel.STORAGE_SCHEMA_VERSION).toBe(2);
    expect(barrel.STORAGE_STORES_BY_VERSION[1]).toBeDefined();
    expect(barrel.STORAGE_STORES_BY_VERSION[2]).toBeDefined();
    expect(barrel.STORAGE_MIGRATIONS).toBe(storageMigrationsModule);
    expect(Object.isFrozen(barrel.STORAGE_MIGRATIONS)).toBe(true);
    expect(typeof barrel.applySchema).toBe('function');
    expect(barrel.STORAGE_FILE_EXPORT_PENDING).toBe('FileExport is delivered in Phase 5 F03');
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'COLLECTION_NAMES',
      'LocalAdapter',
      'REVIEW_COLLECTION_NAMES',
      'STORAGE_DB_NAME',
      'STORAGE_FILE_EXPORT_PENDING',
      'STORAGE_MIGRATIONS',
      'STORAGE_SCHEMA_VERSION',
      'STORAGE_STORES_BY_VERSION',
      'applySchema',
      'createLocalAdapter',
      'isTombstone',
      'mergeRecords',
    ]);
    expect(Object.keys(barrel)).toHaveLength(12);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});

describe('LocalAdapter type contract', () => {
  it('is assignable to StorageAdapter and exposes the lifecycle members', () => {
    const adapter: StorageAdapter = new barrel.LocalAdapter({
      name: 'f02-type-pin',
      indexedDB: new IDBFactory(),
    });

    expect(adapter).toBeInstanceOf(barrel.LocalAdapter);
    expectTypeOf<InstanceType<typeof barrel.LocalAdapter>>().toExtend<StorageAdapter>();
    expectTypeOf(barrel.createLocalAdapter).returns.toEqualTypeOf<barrel.LocalAdapter>();
    // close()/deleteDatabase() are adapter extras, deliberately outside StorageAdapter.
    expectTypeOf<barrel.LocalAdapter['close']>().toEqualTypeOf<() => Promise<void>>();
    expectTypeOf<barrel.LocalAdapter['deleteDatabase']>().toEqualTypeOf<() => Promise<void>>();
    expectTypeOf<keyof StorageAdapter>().toEqualTypeOf<
      'read' | 'write' | 'list' | 'delete' | 'export' | 'import' | 'onChange'
    >();
  });

  it('rejects an implementation missing a required member at the type level', () => {
    const complete = {
      read: async (): Promise<barrel.SyncableRecord[]> => [],
      list: async (): Promise<barrel.SyncableRecord[]> => [],
      delete: async (): Promise<void> => undefined,
      export: async (): Promise<barrel.ExportBlob> => {
        throw new Error(barrel.STORAGE_FILE_EXPORT_PENDING);
      },
      import: async (): Promise<barrel.ImportResult> => ({
        added: 0,
        updated: 0,
        deleted: 0,
        skipped: 0,
      }),
      onChange: (): (() => void) => () => undefined,
    };

    // @ts-expect-error - `write` is required by StorageAdapter, so this literal must not type-check.
    const missingWrite: StorageAdapter = complete;

    expect(missingWrite).toBeDefined();
  });
});
