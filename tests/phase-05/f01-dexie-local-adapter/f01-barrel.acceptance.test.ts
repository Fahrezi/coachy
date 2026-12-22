/**
 * F01 — exact public surface pin (AC-F01-1, AC-F01-2, REQ-F01-1, `DR-69 B`).
 *
 * The card fixes the barrel surface at **11** runtime names (Phase 02's 3 plus
 * the 8 F01 names) and states that `src/index.ts` keeps `./types`, `./adapter`,
 * `./merge` and gains `./schema`, `./migrations`, `./local-adapter`. The `src`
 * file set (exactly **14** files) is pinned by `f01-source-scan.test.mjs`.
 *
 * F02 (DR-69 B, pre-authorized, exact) widened this pin to the measured **12**
 * runtime names — `REVIEW_COLLECTION_NAMES` is the only addition, and
 * `requestPersistentStorage` lives in `apps/web` so it is not part of this
 * surface. F03 replaces the placeholder and owns its own update of this list:
 * `STORAGE_FILE_EXPORT_PENDING` retires and the five FileExport names join, so
 * the surface is **16** (F03 card §Interface Contract).
 */
import { afterEach, describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/storage/src/index';
import * as fileExport from '../../../packages/storage/src/file-export';
import * as localAdapterModule from '../../../packages/storage/src/local-adapter';
import { createHarnessRegistry } from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

/** The contracted runtime surface: Phase 02's three + F01's eight + F02's one + F03's five. */
const CONTRACTED_RUNTIME_SURFACE = [
  'COLLECTION_NAMES',
  'ImportValidationError',
  'LocalAdapter',
  'REVIEW_COLLECTION_NAMES',
  'STORAGE_DB_NAME',
  'STORAGE_MIGRATIONS',
  'STORAGE_SCHEMA_VERSION',
  'STORAGE_STORES_BY_VERSION',
  'applySchema',
  'canonicalExportJson',
  'checksumOf',
  'createLocalAdapter',
  'exportAll',
  'importAll',
  'isTombstone',
  'mergeRecords',
];

/** The eight `StorageAdapter` members of the Phase-02 contract. */
const STORAGE_ADAPTER_MEMBERS = ['delete', 'export', 'import', 'list', 'onChange', 'read', 'write'];

/** Method names visible on an instance, walking the prototype chain. */
function methodNames(instance: object): string[] {
  const names = new Set<string>();
  let current: object | null = instance;

  while (current !== null && current !== Object.prototype) {
    for (const name of Object.getOwnPropertyNames(current)) {
      if (name === 'constructor') {
        continue;
      }
      const value = (instance as unknown as Record<string, unknown>)[name];
      if (typeof value === 'function') {
        names.add(name);
      }
    }
    current = Object.getPrototypeOf(current) as object | null;
  }

  return [...names].sort();
}

describe('exact barrel surface', () => {
  it('exposes exactly the 16 contracted runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual([...CONTRACTED_RUNTIME_SURFACE].sort());
    expect(Object.keys(barrel)).toHaveLength(16);
  });

  it('has no default export and no PACKAGE_NAME placeholder', () => {
    expect('default' in barrel).toBe(false);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('does not export applyMigrations (REQ-F01-1)', () => {
    expect('applyMigrations' in barrel).toBe(false);
  });

  it('keeps the Phase-02 surface intact', () => {
    // F02 widens `COLLECTION_NAMES` to the fourteen contracted names; the
    // Phase-02 names stay first, in order, and the barrel still re-exports both
    // merge helpers as functions.
    expect(barrel.COLLECTION_NAMES).toHaveLength(14);
    expect(barrel.REVIEW_COLLECTION_NAMES).toHaveLength(5);
    expect(typeof barrel.mergeRecords).toBe('function');
    expect(typeof barrel.isTombstone).toBe('function');
  });

  it('exports the F01 schema and adapter names with the contracted kinds', () => {
    expect(barrel.STORAGE_DB_NAME).toBe('coach-app');
    expect(barrel.STORAGE_SCHEMA_VERSION).toBe(2);
    expect(typeof barrel.STORAGE_STORES_BY_VERSION).toBe('object');
    expect(typeof barrel.STORAGE_MIGRATIONS).toBe('object');
    expect(typeof barrel.applySchema).toBe('function');
    expect(typeof barrel.LocalAdapter).toBe('function');
    expect(typeof barrel.createLocalAdapter).toBe('function');
  });

  it('F03 replaced the retired placeholder with the FileExport surface, by identity', () => {
    expect('STORAGE_FILE_EXPORT_PENDING' in barrel).toBe(false);
    expect('STORAGE_FILE_EXPORT_PENDING' in localAdapterModule).toBe(false);
    expect(barrel.ImportValidationError).toBe(fileExport.ImportValidationError);
    expect(barrel.canonicalExportJson).toBe(fileExport.canonicalExportJson);
    expect(barrel.checksumOf).toBe(fileExport.checksumOf);
    expect(barrel.exportAll).toBe(fileExport.exportAll);
    expect(barrel.importAll).toBe(fileExport.importAll);
  });
});

describe('LocalAdapter satisfies StorageAdapter plus the lifecycle helpers', () => {
  it('createLocalAdapter returns a LocalAdapter instance', () => {
    const harness = registry.create();

    expect(harness.adapter).toBeInstanceOf(barrel.LocalAdapter);
  });

  it('implements every StorageAdapter member plus close and deleteDatabase', () => {
    const harness = registry.create();

    // Membership, not equality: internal helpers are not part of the contract.
    expect(methodNames(harness.adapter)).toEqual(
      expect.arrayContaining([...STORAGE_ADAPTER_MEMBERS, 'close', 'deleteDatabase']),
    );
  });

  it('every contracted member is an invocable function on the instance', () => {
    const harness = registry.create();

    for (const member of [...STORAGE_ADAPTER_MEMBERS, 'close', 'deleteDatabase']) {
      expect(typeof harness.adapter[member as keyof typeof harness.adapter]).toBe('function');
    }
  });
});
