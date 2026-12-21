/**
 * F01 — lifecycle, isolation and defaults (AC-F01-13, REQ-F01-1, `DR-66`).
 *
 * Contract under test: two adapters with different `name` values are fully
 * isolated; two adapters with the same `name` share one database; `close()`
 * followed by reuse re-opens; `deleteDatabase()` empties the database and a
 * later write still works; `createLocalAdapter()` defaults to `STORAGE_DB_NAME`
 * and `globalThis.indexedDB`.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createLocalAdapter } from '../../../packages/storage/src/local-adapter';
import { STORAGE_DB_NAME } from '../../../packages/storage/src/schema';
import {
  createFreshIndexedDB,
  createHarnessRegistry,
  makeRecord,
  nextDatabaseName,
} from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F01-13 — different names are fully isolated', () => {
  it('a write through one adapter is invisible to the other', async () => {
    const factory = createFreshIndexedDB();
    const first = registry.create({ factory, name: nextDatabaseName() });
    const second = registry.create({ factory, name: nextDatabaseName() });

    expect(first.name).not.toBe(second.name);

    await first.adapter.write('activities', makeRecord('REC-0001'));

    await expect(first.adapter.read('activities')).resolves.toEqual([makeRecord('REC-0001')]);
    await expect(second.adapter.read('activities')).resolves.toEqual([]);
    await expect(second.adapter.read('activities', 'REC-0001')).resolves.toBeNull();
  });

  it('deleting one database leaves the other untouched', async () => {
    const factory = createFreshIndexedDB();
    const first = registry.create({ factory, name: nextDatabaseName() });
    const second = registry.create({ factory, name: nextDatabaseName() });

    await first.adapter.write('activities', makeRecord('REC-A'));
    await second.adapter.write('activities', makeRecord('REC-B'));

    await first.adapter.deleteDatabase();

    await expect(first.adapter.read('activities')).resolves.toEqual([]);
    await expect(second.adapter.read('activities')).resolves.toEqual([makeRecord('REC-B')]);
  });

  it('lists of two adapters never mix', async () => {
    const factory = createFreshIndexedDB();
    const first = registry.create({ factory, name: nextDatabaseName() });
    const second = registry.create({ factory, name: nextDatabaseName() });

    await first.adapter.write('settings', makeRecord('REC-1'));
    await first.adapter.write('settings', makeRecord('REC-2'));
    await second.adapter.write('settings', makeRecord('REC-3'));

    await expect(first.adapter.list('settings')).resolves.toHaveLength(2);
    await expect(second.adapter.list('settings')).resolves.toHaveLength(1);
  });
});

describe('AC-F01-13 — the same name shares one database', () => {
  it('writes through one adapter are visible through the other', async () => {
    const factory = createFreshIndexedDB();
    const name = nextDatabaseName();
    const first = registry.create({ factory, name });
    const second = registry.create({ factory, name });

    await first.adapter.write('activities', makeRecord('REC-0001'));

    await expect(second.adapter.read('activities', 'REC-0001')).resolves.toEqual(
      makeRecord('REC-0001'),
    );

    await second.adapter.write('activities', makeRecord('REC-0002'));

    const ids = (await first.adapter.list('activities')).map((record) => record.id);

    expect(ids).toEqual(['REC-0001', 'REC-0002']);
  });

  it('one upsert per id across two adapters with the same name', async () => {
    const factory = createFreshIndexedDB();
    const name = nextDatabaseName();
    const first = registry.create({ factory, name });
    const second = registry.create({ factory, name });

    await first.adapter.write('activities', makeRecord('REC-0001', { note: 'first' }));
    await second.adapter.write('activities', makeRecord('REC-0001', { note: 'second' }));

    const rows = await first.adapter.read('activities');

    expect(rows).toHaveLength(1);
    expect(rows[0].note).toBe('second');
  });
});

describe('AC-F01-13 — close() then reuse re-opens', () => {
  it('close() resolves and the same adapter keeps working with its data', async () => {
    const harness = registry.create();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await expect(harness.adapter.close()).resolves.toBeUndefined();

    await expect(
      harness.adapter.write('activities', makeRecord('REC-0002')),
    ).resolves.toBeUndefined();

    const ids = (await harness.adapter.list('activities')).map((record) => record.id);

    expect(ids).toEqual(['REC-0001', 'REC-0002']);
  });

  it('close() then delete() and read() work on the re-opened adapter', async () => {
    const harness = registry.create();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.close();
    await expect(harness.adapter.delete('activities', 'REC-0001')).resolves.toBeUndefined();

    await expect(harness.adapter.list('activities')).resolves.toEqual([]);
    await expect(
      harness.adapter.list('activities', { includeDeleted: true }),
    ).resolves.toHaveLength(1);
  });

  it('after close() a second adapter with the same name sees the committed data', async () => {
    const factory = createFreshIndexedDB();
    const name = nextDatabaseName();
    const first = registry.create({ factory, name });

    await first.adapter.write('activities', makeRecord('REC-0001'));
    await first.adapter.close();

    const second = registry.create({ factory, name });

    await expect(second.adapter.read('activities')).resolves.toEqual([makeRecord('REC-0001')]);
  });
});

describe('AC-F01-13 — deleteDatabase()', () => {
  it('empties the database', async () => {
    const harness = registry.create();

    for (const id of ['REC-1', 'REC-2', 'REC-3']) {
      await harness.adapter.write('activities', makeRecord(id));
    }
    await harness.adapter.write('profile', makeRecord('REC-4'));

    await expect(harness.adapter.deleteDatabase()).resolves.toBeUndefined();

    await expect(harness.adapter.read('activities')).resolves.toEqual([]);
    await expect(harness.adapter.read('profile')).resolves.toEqual([]);
    await expect(harness.adapter.list('activities', { includeDeleted: true })).resolves.toEqual([]);
  });

  it('a following write works and the emptied database starts from scratch', async () => {
    const harness = registry.create();

    await harness.adapter.write('activities', makeRecord('REC-1'));
    await harness.adapter.deleteDatabase();

    await expect(
      harness.adapter.write('activities', makeRecord('REC-after')),
    ).resolves.toBeUndefined();

    await expect(harness.adapter.read('activities')).resolves.toEqual([makeRecord('REC-after')]);
  });

  it('a new adapter with the same name sees the emptied database', async () => {
    const factory = createFreshIndexedDB();
    const name = nextDatabaseName();
    const first = registry.create({ factory, name });

    await first.adapter.write('activities', makeRecord('REC-1'));
    await first.adapter.deleteDatabase();

    const second = registry.create({ factory, name });

    await expect(second.adapter.read('activities')).resolves.toEqual([]);
  });

  it('resolves on a database that was never opened', async () => {
    const harness = registry.create();

    await expect(harness.adapter.deleteDatabase()).resolves.toBeUndefined();
  });
});

describe('REQ-F01-1 — createLocalAdapter defaults', () => {
  it('defaults to STORAGE_DB_NAME and globalThis.indexedDB', async () => {
    const factory = createFreshIndexedDB();
    const previous = Reflect.get(globalThis, 'indexedDB') as unknown;

    Reflect.set(globalThis, 'indexedDB', factory);

    try {
      const adapter = createLocalAdapter();

      await adapter.write('activities', makeRecord('REC-default'));

      // An adapter that names the contracted database explicitly sees the row,
      // which pins the default name without asserting an implementation detail.
      const named = createLocalAdapter({ name: STORAGE_DB_NAME, indexedDB: factory });

      await expect(named.read('activities', 'REC-default')).resolves.toEqual(
        makeRecord('REC-default'),
      );

      await named.close();
      await adapter.deleteDatabase();
    } finally {
      if (previous === undefined) {
        Reflect.deleteProperty(globalThis, 'indexedDB');
      } else {
        Reflect.set(globalThis, 'indexedDB', previous);
      }
    }

    expect(STORAGE_DB_NAME).toBe('coach-app');
  });
});
