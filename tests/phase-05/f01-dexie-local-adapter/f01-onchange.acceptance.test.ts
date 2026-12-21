/**
 * F01 — `onChange` acceptance tests (AC-F01-11, REQ-F01-7, `DR-66`).
 *
 * Contract under test: exactly one `{ collection, id, type }` event per
 * committed `write` (`'write'`) or applied soft delete (`'delete'`), delivered
 * after the commit and in commit order per adapter instance; `onChange` returns
 * an idempotent unsubscribe that is terminal; a throwing listener must not fail
 * the operation, must not suppress other listeners and must not be logged with
 * record data (no `console`, no rethrow into the caller).
 */
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import type { StorageChange } from '../../../packages/storage/src/types';
import { createEventRecorder, createHarnessRegistry, makeRecord } from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  vi.restoreAllMocks();
  consoleSpies.splice(0);
  await registry.disposeAll();
});

const CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;

const consoleSpies: MockInstance[] = [];

function spyOnConsole(): void {
  for (const method of CONSOLE_METHODS) {
    consoleSpies.push(vi.spyOn(console, method));
  }
}

function consoleCallCount(): number {
  return consoleSpies.reduce((total, spy) => total + spy.mock.calls.length, 0);
}

describe('AC-F01-11 — one event per committed write', () => {
  it('emits exactly one event with the exact shape', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await events.waitForCount(1);

    expect(events.events).toHaveLength(1);
    expect(events.events[0]).toEqual({
      collection: 'activities',
      id: 'REC-0001',
      type: 'write',
    });
    expect(Object.keys(events.events[0]).sort()).toEqual(['collection', 'id', 'type']);
  });

  it('emits one event per write in each of the nine collections', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    for (const [index, collection] of [
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
    ].entries()) {
      await harness.adapter.write(
        collection as StorageChange['collection'],
        makeRecord(`REC-${index}`),
      );
    }
    await events.waitForCount(9);

    expect(events.events.map((event) => event.collection)).toEqual([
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
    expect(events.events.every((event) => event.type === 'write')).toBe(true);
  });

  it('an upsert (second write of the same id) emits its own event', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.write('activities', makeRecord('REC-0001', { note: 'second' }));
    await events.waitForCount(2);

    expect(events.events).toEqual([
      { collection: 'activities', id: 'REC-0001', type: 'write' },
      { collection: 'activities', id: 'REC-0001', type: 'write' },
    ]);
  });
});

describe('AC-F01-11 — events for soft deletes and none for no-ops', () => {
  it('a soft delete emits one delete event; missing and repeat deletes emit none', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await harness.adapter.delete('activities', 'REC-0001');
    await harness.adapter.delete('activities', 'REC-0001');
    await harness.adapter.delete('activities', 'REC-missing');
    await events.waitForCount(2);

    // A following valid write proves no late event from the no-ops.
    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(3);

    expect(events.events).toEqual([
      { collection: 'activities', id: 'REC-0001', type: 'write' },
      { collection: 'activities', id: 'REC-0001', type: 'delete' },
      { collection: 'activities', id: 'REC-probe', type: 'write' },
    ]);
  });

  it('a rejected write emits no event', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await events.waitForCount(1);

    await harness.adapter
      .write('activities', makeRecord('', { schemaVersion: 0 }))
      .catch(() => undefined);

    await harness.adapter.write('activities', makeRecord('REC-probe'));
    await events.waitForCount(2);

    expect(events.events.map((event) => event.id)).toEqual(['REC-0001', 'REC-probe']);
  });
});

describe('AC-F01-11 — delivery order and multiple listeners', () => {
  it('delivers events in commit order', async () => {
    const harness = registry.create();
    const events = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await harness.adapter.write('profile', makeRecord('REC-0001'));
    await harness.adapter.delete('activities', 'REC-0002');
    await events.waitForCount(3);

    expect(events.events.map((event) => `${event.type}:${event.collection}:${event.id}`)).toEqual([
      'write:activities:REC-0002',
      'write:profile:REC-0001',
      'delete:activities:REC-0002',
    ]);
  });

  it('notifies every subscribed listener', async () => {
    const harness = registry.create();
    const first = createEventRecorder();
    const second = createEventRecorder();
    const third = createEventRecorder();

    harness.subscribe(first.listener);
    harness.subscribe(second.listener);
    harness.subscribe(third.listener);

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await Promise.all([first.waitForCount(1), second.waitForCount(1), third.waitForCount(1)]);

    const expected = [{ collection: 'activities', id: 'REC-0001', type: 'write' }];
    expect(first.events).toEqual(expected);
    expect(second.events).toEqual(expected);
    expect(third.events).toEqual(expected);
  });

  it('a listener subscribed later only receives later events', async () => {
    const harness = registry.create();
    const early = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await early.waitForCount(1);

    const late = createEventRecorder();
    harness.subscribe(late.listener);

    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await late.waitForCount(1);

    expect(early.events.map((event) => event.id)).toEqual(['REC-0001', 'REC-0002']);
    expect(late.events.map((event) => event.id)).toEqual(['REC-0002']);
  });
});

describe('AC-F01-11 — unsubscribe is idempotent and terminal', () => {
  it('returns a function and stops delivery once called', async () => {
    const harness = registry.create();
    const removed = createEventRecorder();
    const remaining = createEventRecorder();

    const unsubscribe = harness.adapter.onChange(removed.listener);
    harness.subscribe(remaining.listener);
    harness.subscribe(removed.listener);

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await Promise.all([removed.waitForCount(2), remaining.waitForCount(1)]);

    expect(typeof unsubscribe).toBe('function');
    expect(removed.events).toHaveLength(2);

    unsubscribe();
    expect(() => unsubscribe()).not.toThrow();

    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await remaining.waitForCount(2);

    // `removed` keeps its own second subscription, so it grows by exactly one;
    // the unsubscribed one delivered nothing more than the two first events.
    expect(removed.events.map((event) => event.id)).toEqual(['REC-0001', 'REC-0001', 'REC-0002']);
  });

  it('a fully unsubscribed adapter delivers no event at all', async () => {
    const harness = registry.create();
    const recorder = createEventRecorder();
    const unsubscribe = harness.adapter.onChange(recorder.listener);

    unsubscribe();
    await harness.adapter.write('activities', makeRecord('REC-0001'));

    // Prove the operation really committed and any pending delivery had a chance
    // to run: a fresh subscriber sees the next write, nothing else arrives late.
    const late = createEventRecorder();
    harness.subscribe(late.listener);
    await harness.adapter.write('activities', makeRecord('REC-0002'));
    await late.waitForCount(1);

    expect(recorder.events).toEqual([]);
  });
});

describe('AC-F01-11 — a throwing listener is isolated', () => {
  it('does not fail the write, does not suppress other listeners and logs nothing', async () => {
    spyOnConsole();
    const harness = registry.create();
    const recorder = createEventRecorder();

    harness.subscribe(() => {
      throw new Error('listener exploded on SYNTHETIC-PAYLOAD-1234');
    });
    harness.subscribe(recorder.listener);
    harness.subscribe(() => {
      throw new RangeError('second listener exploded');
    });

    await expect(
      harness.adapter.write('activities', makeRecord('REC-0001')),
    ).resolves.toBeUndefined();
    await recorder.waitForCount(1);

    await expect(harness.adapter.read('activities', 'REC-0001')).resolves.toEqual(
      makeRecord('REC-0001'),
    );
    expect(recorder.events).toEqual([{ collection: 'activities', id: 'REC-0001', type: 'write' }]);
    expect(consoleCallCount()).toBe(0);
  });

  it('a throwing listener does not fail a soft delete', async () => {
    spyOnConsole();
    const harness = registry.create();
    const recorder = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await recorder.waitForCount(1);

    harness.subscribe(() => {
      throw new Error('listener exploded on delete');
    });

    await expect(harness.adapter.delete('activities', 'REC-0001')).resolves.toBeUndefined();
    await recorder.waitForCount(2);

    expect(recorder.events[1]).toEqual({
      collection: 'activities',
      id: 'REC-0001',
      type: 'delete',
    });
    expect(consoleCallCount()).toBe(0);
  });

  it('a normal write/read/delete sequence writes nothing to the console', async () => {
    spyOnConsole();
    const harness = registry.create();
    const recorder = harness.recordEvents();

    await harness.adapter.write('activities', makeRecord('REC-0001'));
    await recorder.waitForCount(1);
    await harness.adapter.list('activities', { includeDeleted: true });
    await harness.adapter.read('activities', 'REC-0001');
    await harness.adapter.delete('activities', 'REC-0001');
    await recorder.waitForCount(2);

    expect(consoleCallCount()).toBe(0);
  });
});
