/**
 * F01 — `export`/`import` members, re-pinned for the delivered behaviour.
 *
 * The F01 card made both members explicitly unsupported: they threw an `Error`
 * whose message was exactly `STORAGE_FILE_EXPORT_PENDING`, never returned a
 * partial `ExportBlob`, never wrote and never emitted a change event.
 *
 * F03 delivers FileExport and removes the placeholder (REQ-F03-8 / AC-F03-9), so
 * this file keeps every original intent as a *positive* pin — the members now
 * return and apply real data instead of throwing, the blob is never partial, an
 * export mutates and emits nothing, and a rejected import still writes nothing.
 * The file keeps its original path so the F01 review diff stays readable.
 */
import { afterEach, describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/storage/src/index';
import * as localAdapterModule from '../../../packages/storage/src/local-adapter';
import {
  ALL_COLLECTIONS,
  captureError,
  createHarnessRegistry,
  EXPECTED_COLLECTIONS,
  FIXED_NOW,
  makeRecord,
} from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F01-12 (retired) / AC-F03-9 — the placeholder is gone', () => {
  it('STORAGE_FILE_EXPORT_PENDING is no longer exported by local-adapter or the barrel', () => {
    expect('STORAGE_FILE_EXPORT_PENDING' in localAdapterModule).toBe(false);
    expect('STORAGE_FILE_EXPORT_PENDING' in barrel).toBe(false);
    expect(Object.values(barrel)).not.toContain('FileExport is delivered in Phase 5 F03');
  });

  it('export() returns a real blob instead of throwing', async () => {
    const harness = registry.create();

    const error = await captureError(() => harness.adapter.export());

    expect(error).toBeUndefined();
    await expect(harness.adapter.export()).resolves.toBeTypeOf('object');
  });

  it('import() applies a blob instead of throwing', async () => {
    const source = registry.create();
    await source.adapter.write('activities', makeRecord('REC-0001'));
    const blob = await source.adapter.export();

    const target = registry.create();
    const error = await captureError(() => target.adapter.import(blob));

    expect(error).toBeUndefined();
    await expect(target.adapter.read('activities', 'REC-0001')).resolves.toEqual(
      makeRecord('REC-0001'),
    );
  });
});

describe('AC-F01-12 (retired) — export never returns a partial blob', () => {
  it('carries all fourteen collections, including the empty ones', async () => {
    const harness = registry.create();

    const blob = await harness.adapter.export();

    expect(Object.keys(blob.collections)).toHaveLength(14);
    for (const collection of ALL_COLLECTIONS) {
      expect(Array.isArray(blob.collections[collection]), collection).toBe(true);
    }
    for (const collection of EXPECTED_COLLECTIONS) {
      expect(blob.collections[collection], collection).toEqual([]);
    }
    expect(blob.schemaVersion).toBe(2);
    expect(blob.exportedAt).toBe(FIXED_NOW);
    expect(blob.checksum).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
});

describe('AC-F01-12 (retired) — a rejected import still writes nothing', () => {
  it('leaves existing data and events untouched when the blob is invalid', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();
    const seeded = makeRecord('REC-seeded');

    await harness.adapter.write('settings', seeded);
    await events.waitForCount(1);

    const source = registry.create();
    await source.adapter.write('activities', makeRecord('REC-other'));
    const valid = await source.adapter.export();
    const invalid = { ...valid, checksum: `sha256:${'0'.repeat(64)}` };

    await captureError(() => harness.adapter.import(invalid));

    await expect(harness.adapter.read('settings')).resolves.toEqual([seeded]);
    await expect(harness.adapter.read('activities')).resolves.toEqual([]);

    await harness.adapter.write('settings', makeRecord('REC-probe'));
    await events.waitForCount(2);

    expect(events.events.map((event) => event.id)).toEqual(['REC-seeded', 'REC-probe']);
  });
});

describe('AC-F01-12 (retired) — export modifies and emits nothing', () => {
  it('keeps the stored rows and the event stream identical', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();
    const seeded = makeRecord('REC-seeded');

    await harness.adapter.write('activities', seeded);
    await events.waitForCount(1);

    await harness.adapter.export();

    await expect(harness.adapter.list('activities', { includeDeleted: true })).resolves.toEqual([
      seeded,
    ]);

    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(2);
    expect(events.events.map((event) => event.id)).toEqual(['REC-seeded', 'REC-probe']);
  });
});
