import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, expectTypeOf, it } from 'vitest';

import type { StorageAdapter } from './adapter';
import * as barrel from './index';
import { LocalAdapter as localAdapterModule } from './local-adapter';
import { isTombstone as isTombstoneModule, mergeRecords as mergeRecordsModule } from './merge';
import { COLLECTION_NAMES as collectionNamesModule } from './types';

describe('@coach/storage public barrel', () => {
  it('re-exports the collection names', () => {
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
    expect(barrel.STORAGE_SCHEMA_VERSION).toBe(1);
    expect(barrel.STORAGE_STORES_BY_VERSION[1]).toBeDefined();
    expect(Object.isFrozen(barrel.STORAGE_MIGRATIONS)).toBe(true);
    expect(typeof barrel.applySchema).toBe('function');
    expect(barrel.STORAGE_FILE_EXPORT_PENDING).toBe('FileExport is delivered in Phase 5 F03');
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'COLLECTION_NAMES',
      'LocalAdapter',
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
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});

describe('LocalAdapter type contract', () => {
  it('is assignable to StorageAdapter and exposes the lifecycle members', () => {
    const adapter: StorageAdapter = new barrel.LocalAdapter({
      name: 'f01-type-pin',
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
