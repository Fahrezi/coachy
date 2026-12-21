/**
 * F01 — `export`/`import` placeholders (AC-F01-12, REQ-F01-8, `DR-66`).
 *
 * Contract under test: both members throw an `Error` whose message is exactly
 * `STORAGE_FILE_EXPORT_PENDING`; they never return a partial `ExportBlob`, never
 * write and never emit a change event. F03 replaces them and updates these pins.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { STORAGE_FILE_EXPORT_PENDING } from '../../../packages/storage/src/local-adapter';
import type { ExportBlob } from '../../../packages/storage/src/types';
import {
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

function buildBlob(): ExportBlob {
  const collections = Object.fromEntries(
    EXPECTED_COLLECTIONS.map((collection) => [collection, [] as never[]]),
  ) as ExportBlob['collections'];

  collections.activities = [makeRecord('REC-0001')];

  return {
    schemaVersion: 1,
    exportedAt: FIXED_NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections,
  };
}

describe('AC-F01-12 — export/import are explicitly unsupported in F01', () => {
  it('STORAGE_FILE_EXPORT_PENDING carries the exact contracted message', () => {
    expect(STORAGE_FILE_EXPORT_PENDING).toBe('FileExport is delivered in Phase 5 F03');
  });

  it('export() throws with exactly that message', async () => {
    const { adapter } = registry.create();

    const error = await captureError(() => adapter.export());

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(STORAGE_FILE_EXPORT_PENDING);
  });

  it('export() never returns a partial ExportBlob', async () => {
    const { adapter } = registry.create();

    let returned: unknown = 'not-called';

    try {
      returned = await adapter.export();
    } catch {
      returned = undefined;
    }

    expect(returned).toBeUndefined();
  });

  it('import() throws with exactly that message', async () => {
    const { adapter } = registry.create();
    const blob = buildBlob();

    const error = await captureError(() => adapter.import(blob));

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(STORAGE_FILE_EXPORT_PENDING);
  });

  it('import() never writes: existing data and events are untouched', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();
    const seeded = makeRecord('REC-seeded');

    await harness.adapter.write('settings', seeded);
    await events.waitForCount(1);

    await captureError(() => harness.adapter.import(buildBlob()));

    await expect(harness.adapter.read('settings')).resolves.toEqual([seeded]);
    await expect(harness.adapter.read('activities')).resolves.toEqual([]);

    await harness.adapter.write('settings', makeRecord('REC-probe'));
    await events.waitForCount(2);

    expect(events.events.map((event) => event.id)).toEqual(['REC-seeded', 'REC-probe']);
  });

  it('export() does not modify or emit anything', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();
    const seeded = makeRecord('REC-seeded');

    await harness.adapter.write('activities', seeded);
    await events.waitForCount(1);

    await captureError(() => harness.adapter.export());

    await expect(harness.adapter.list('activities', { includeDeleted: true })).resolves.toEqual([
      seeded,
    ]);

    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(2);
    expect(events.events.map((event) => event.id)).toEqual(['REC-seeded', 'REC-probe']);
  });
});
