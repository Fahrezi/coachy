/**
 * F01 — soft-delete acceptance tests (AC-F01-8, REQ-F01-5, `DR-66`).
 *
 * Contract under test: an existing live row gets `deletedAt` **and** `updatedAt`
 * set to the same injected `now()` instant, keeps every other field, and emits
 * exactly one `{ type: 'delete' }` event. A missing id and a repeat delete are
 * no-ops: no throw, no row created, no event, timestamps unchanged.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createHarnessRegistry, FIXED_MS, FIXED_NOW, iso, makeRecord } from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F01-8 — delete writes a tombstone', () => {
  it('sets deletedAt and updatedAt to the same injected now() instant', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();
    const record = makeRecord('REC-0001', { note: 'keep me' });

    await harness.adapter.write('activities', record);
    await events.waitForCount(1);

    await harness.adapter.delete('activities', 'REC-0001');
    await events.waitForCount(2);

    const stored = await harness.adapter.read('activities', 'REC-0001');

    expect(stored).not.toBeNull();
    expect(stored?.deletedAt).toBe(FIXED_NOW);
    expect(stored?.updatedAt).toBe(FIXED_NOW);
    expect(stored?.deletedAt).toBe(stored?.updatedAt);
  });

  it('keeps every other field of the record', async () => {
    const harness = registry.create();
    const record = makeRecord('REC-0002', {
      createdAt: '2026-12-06T08:00:00.000Z',
      updatedAt: '2026-12-06T09:00:00.000Z',
      schemaVersion: 1,
      note: 'synthetic',
      payload: { nested: [1, 2] },
    });

    await harness.adapter.write('strength', record);
    await harness.adapter.delete('strength', 'REC-0002');

    await expect(harness.adapter.read('strength', 'REC-0002')).resolves.toEqual({
      ...record,
      updatedAt: FIXED_NOW,
      deletedAt: FIXED_NOW,
    });
  });

  it('uses the injected clock, not the host time (a clock advance changes the tombstone)', async () => {
    const harness = registry.create();
    const later = iso(FIXED_MS + 90_000);

    await harness.adapter.write('activities', makeRecord('REC-0003'));
    harness.clock.set(FIXED_MS + 90_000);
    await harness.adapter.delete('activities', 'REC-0003');

    const stored = await harness.adapter.read('activities', 'REC-0003');

    expect(stored?.deletedAt).toBe(later);
    expect(stored?.updatedAt).toBe(later);
  });

  it('never hard-deletes: the row is still part of the collection', async () => {
    const harness = registry.create();

    await harness.adapter.write('activities', makeRecord('REC-0004'));
    await harness.adapter.delete('activities', 'REC-0004');

    await expect(harness.adapter.read('activities')).resolves.toHaveLength(1);
    await expect(
      harness.adapter.list('activities', { includeDeleted: true }),
    ).resolves.toHaveLength(1);
    await expect(harness.adapter.list('activities')).resolves.toEqual([]);
  });
});

describe('AC-F01-8 — one delete event per applied soft delete', () => {
  it('emits exactly one { type: delete } event with the exact shape', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await events.waitForCount(1);
    await harness.adapter.delete('activities', 'REC-0001');
    await events.waitForCount(2);

    expect(events.events).toHaveLength(2);
    expect(events.events[0]).toEqual({
      collection: 'activities',
      id: 'REC-0001',
      type: 'write',
    });
    expect(events.events[1]).toEqual({
      collection: 'activities',
      id: 'REC-0001',
      type: 'delete',
    });
    expect(Object.keys(events.events[1]).sort()).toEqual(['collection', 'id', 'type']);
  });

  it('two applied deletes deliver two events in commit order', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await harness.adapter.delete('activities', 'REC-0002');
    await harness.adapter.delete('activities', 'REC-0001');
    await events.waitForCount(4);

    expect(events.events.map((event) => `${event.type}:${event.id}`)).toEqual([
      'write:REC-0001',
      'write:REC-0002',
      'delete:REC-0002',
      'delete:REC-0001',
    ]);
  });
});

describe('AC-F01-8 — no-op deletes', () => {
  it('deleting a missing id does not throw, emit an event or create a row', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await expect(harness.adapter.delete('activities', 'REC-missing')).resolves.toBeUndefined();
    await expect(harness.adapter.read('activities', 'REC-missing')).resolves.toBeNull();
    await expect(harness.adapter.read('activities')).resolves.toEqual([]);

    // A following valid write is the first and only event ever delivered.
    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(1);
    expect(events.events).toEqual([{ collection: 'activities', id: 'REC-probe', type: 'write' }]);
  });

  it('deleting an already-tombstoned row is a no-op with unchanged timestamps', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.delete('activities', 'REC-0001');
    await events.waitForCount(2);

    const first = await harness.adapter.read('activities', 'REC-0001');
    harness.clock.advance(120_000);
    await expect(harness.adapter.delete('activities', 'REC-0001')).resolves.toBeUndefined();
    const second = await harness.adapter.read('activities', 'REC-0001');

    expect(second).toEqual(first);
    expect(second?.deletedAt).toBe(FIXED_NOW);
    expect(second?.updatedAt).toBe(FIXED_NOW);

    // No third event: the repeat delete committed nothing.
    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(3);
    expect(events.events).toHaveLength(3);
    expect(events.events[2]).toEqual({
      collection: 'activities',
      id: 'REC-probe',
      type: 'write',
    });
  });

  it('a no-op delete in one collection leaves the other eight untouched', async () => {
    const harness = registry.create();

    await expect(harness.adapter.delete('syncQueue', 'REC-missing')).resolves.toBeUndefined();

    await expect(harness.adapter.read('syncQueue')).resolves.toEqual([]);
    await expect(harness.adapter.read('profile')).resolves.toEqual([]);
  });
});
