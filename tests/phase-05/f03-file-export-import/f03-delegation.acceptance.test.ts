/**
 * F03 — delegation, the barrel surface and the removed placeholder (AC-F03-9,
 * REQ-F03-8, card §Interface Contract).
 *
 * Written from the card before reading the implementation: `LocalAdapter.export`
 * delegates to `exportAll(this.db, this.now())`, `LocalAdapter.import` delegates
 * to `importAll(this.db, blob)` and is never a dry run, `STORAGE_FILE_EXPORT_PENDING`
 * is gone everywhere, and the barrel re-exports the new module: predicted runtime
 * surface **12 → 16** names (−`STORAGE_FILE_EXPORT_PENDING`, +`ImportValidationError`,
 * `canonicalExportJson`, `checksumOf`, `exportAll`, `importAll`).
 */
import { afterEach, describe, expect, it } from 'vitest';

import * as fileExport from '../../../packages/storage/src/file-export';
import * as barrel from '../../../packages/storage/src/index';
import * as localAdapterModule from '../../../packages/storage/src/local-adapter';
import { STORAGE_SCHEMA_VERSION } from '../../../packages/storage/src/schema';
import {
  CHECKSUM_PATTERN,
  createHarnessRegistry,
  FIXED_NOW,
  LATER_NOW,
  makeBlob,
  makeRecord,
  makeRecordFor,
  readAdapter,
} from './f03-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

/** The runtime surface the card predicts after F03: 12 − 1 + 5 = 16 names. */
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
] as const;

describe('AC-F03-9 — the placeholder is removed', () => {
  it('local-adapter no longer exports STORAGE_FILE_EXPORT_PENDING', () => {
    expect('STORAGE_FILE_EXPORT_PENDING' in localAdapterModule).toBe(false);
  });

  it('the barrel no longer exports STORAGE_FILE_EXPORT_PENDING', () => {
    expect('STORAGE_FILE_EXPORT_PENDING' in barrel).toBe(false);
    expect(Object.values(barrel)).not.toContain('FileExport is delivered in Phase 5 F03');
  });

  it('export() returns a real blob instead of throwing', async () => {
    const harness = registry.create();

    const blob = await harness.adapter.export();

    expect(blob).toBeTypeOf('object');
    expect(blob.schemaVersion).toBe(2);
  });

  it('import() applies a blob instead of throwing', async () => {
    const harness = registry.create();

    const result = await harness.adapter.import(makeBlob({ activities: [makeRecord('REC-0001')] }));

    expect(result).toEqual({ added: 1, updated: 0, deleted: 0, skipped: 0 });
  });
});

describe('AC-F03-9 — LocalAdapter.export delegates to the module', () => {
  it('returns schemaVersion 2, exportedAt === now() and the module checksum', async () => {
    const harness = registry.create();
    await harness.adapter.write('activities', makeRecord('REC-0001'));

    const blob = await harness.adapter.export();

    expect(blob.schemaVersion).toBe(STORAGE_SCHEMA_VERSION);
    expect(blob.exportedAt).toBe(FIXED_NOW);
    expect(blob.checksum).toMatch(CHECKSUM_PATTERN);
    await expect(fileExport.checksumOf(blob)).resolves.toBe(blob.checksum);
  });

  it('exports exactly the data the adapter holds, in the module canonical form', async () => {
    const harness = registry.create();
    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.write('runReviews', makeRecordFor('runReviews', 'REC-review'));
    await harness.adapter.delete('activities', 'REC-0002');

    const blob = await harness.adapter.export();
    const held = await readAdapter(harness.adapter);

    expect(blob.collections).toEqual(held);
    expect(fileExport.canonicalExportJson(blob)).toContain('"activities"');
  });

  it('reads `now` from the injected clock on every export', async () => {
    const harness = registry.create();

    expect((await harness.adapter.export()).exportedAt).toBe(FIXED_NOW);
    harness.clock.advance(3_600_000);
    expect((await harness.adapter.export()).exportedAt).toBe(LATER_NOW);
  });
});

describe('AC-F03-9 — LocalAdapter.import is never a dry run', () => {
  it('writes the blob and reports the added counters', async () => {
    const harness = registry.create();
    const blob = makeBlob({
      activities: [makeRecord('REC-0001')],
      drafts: [makeRecordFor('drafts', 'REC-draft')],
    });

    const result = await harness.adapter.import(blob);

    expect(result).toEqual({ added: 2, updated: 0, deleted: 0, skipped: 0 });
    await expect(harness.adapter.read('activities', 'REC-0001')).resolves.toEqual(
      makeRecord('REC-0001'),
    );
    await expect(harness.adapter.read('drafts', 'REC-draft')).resolves.toEqual(
      makeRecordFor('drafts', 'REC-draft'),
    );
  });

  it('applies updates and tombstones, and skips older records', async () => {
    const harness = registry.create();
    await harness.adapter.write(
      'activities',
      makeRecord('REC-updated', { updatedAt: '2026-12-06T09:00:00Z' }),
    );
    await harness.adapter.write(
      'activities',
      makeRecord('REC-skipped', { updatedAt: '2026-12-06T23:00:00Z' }),
    );
    await harness.adapter.write(
      'activities',
      makeRecord('REC-deleted', { updatedAt: '2026-12-06T09:00:00Z' }),
    );

    const result = await harness.adapter.import(
      makeBlob({
        activities: [
          makeRecord('REC-added', { updatedAt: '2026-12-06T12:00:00Z' }),
          makeRecord('REC-updated', { updatedAt: '2026-12-06T12:00:00Z', note: 'newer' }),
          makeRecord('REC-skipped', { updatedAt: '2026-12-06T12:00:00Z', note: 'older' }),
          makeRecord('REC-deleted', {
            updatedAt: '2026-12-06T12:00:00Z',
            deletedAt: '2026-12-06T12:00:00Z',
          }),
        ],
      }),
    );

    expect(result).toEqual({ added: 1, updated: 1, deleted: 1, skipped: 1 });
    await expect(harness.adapter.read('activities', 'REC-updated')).resolves.toEqual(
      makeRecord('REC-updated', { updatedAt: '2026-12-06T12:00:00Z', note: 'newer' }),
    );
    await expect(harness.adapter.read('activities', 'REC-deleted')).resolves.toEqual(
      makeRecord('REC-deleted', {
        updatedAt: '2026-12-06T12:00:00Z',
        deletedAt: '2026-12-06T12:00:00Z',
      }),
    );
  });

  it('rejects an invalid blob through the adapter as well', async () => {
    const harness = registry.create();
    const before = await harness.adapter.export();
    const invalid = { ...makeBlob(), checksum: `sha256:${'0'.repeat(64)}` };

    await expect(harness.adapter.import(invalid)).rejects.toThrow();

    const after = await harness.adapter.export();
    expect(after.checksum).toBe(before.checksum);
    expect(after.collections).toEqual(before.collections);
  });
});

describe('AC-F03-9 — the barrel surface', () => {
  it('exposes exactly the sixteen contracted runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual([...CONTRACTED_RUNTIME_SURFACE].sort());
    expect(Object.keys(barrel)).toHaveLength(16);
  });

  it('re-exports the five new names by identity from file-export', () => {
    expect(barrel.ImportValidationError).toBe(fileExport.ImportValidationError);
    expect(barrel.canonicalExportJson).toBe(fileExport.canonicalExportJson);
    expect(barrel.checksumOf).toBe(fileExport.checksumOf);
    expect(barrel.exportAll).toBe(fileExport.exportAll);
    expect(barrel.importAll).toBe(fileExport.importAll);
  });

  it('keeps the Phase-02 and Phase-05 names unchanged', () => {
    expect(typeof barrel.LocalAdapter).toBe('function');
    expect(typeof barrel.createLocalAdapter).toBe('function');
    expect(typeof barrel.applySchema).toBe('function');
    expect(typeof barrel.mergeRecords).toBe('function');
    expect(typeof barrel.isTombstone).toBe('function');
    expect(barrel.STORAGE_DB_NAME).toBe('coach-app');
    expect(barrel.STORAGE_SCHEMA_VERSION).toBe(2);
    expect([...barrel.COLLECTION_NAMES]).toHaveLength(14);
    expect([...barrel.REVIEW_COLLECTION_NAMES]).toHaveLength(5);
  });

  it('ImportValidationError is an Error subclass and PACKAGE_NAME stays retired', () => {
    expect(typeof fileExport.ImportValidationError).toBe('function');
    expect(fileExport.ImportValidationError.prototype).toBeInstanceOf(Error);
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect('default' in barrel).toBe(false);
  });

  it('the delegated module functions are callable through the barrel', async () => {
    const harness = registry.create();
    await harness.adapter.write('activities', makeRecord('REC-0001'));

    const blob = await harness.adapter.export();

    expect(barrel.canonicalExportJson(blob)).toBe(fileExport.canonicalExportJson(blob));
    await expect(barrel.checksumOf(blob)).resolves.toBe(blob.checksum);
  });
});
