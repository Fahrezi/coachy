/**
 * F01 — `write` envelope validation matrix (AC-F01-6, REQ-F01-4, `DR-66`).
 *
 * Contract under test: envelope validation happens **before** any write, every
 * violation is a `RangeError` naming the field path, the message never carries
 * the offending value, the database is unchanged and no `onChange` event is
 * emitted.
 */
import { afterEach, describe, expect, it } from 'vitest';

import type { SyncableRecord } from '../../../packages/storage/src/types';
import { captureError, createHarnessRegistry, makeRecord } from './f01-fixtures';

const registry = createHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

const VALID_INSTANTS = [
  '2026-12-06T10:00:00Z',
  '2026-12-06T10:00:00.123Z',
  '2026-12-06T17:00:00+07:00',
  '2026-12-06T04:30:00-05:30',
] as const;

/** One envelope violation: the offending record, the field path and the value. */
interface InvalidEnvelope {
  label: string;
  field: string;
  record: unknown;
  value?: string;
}

function withEnvelope(overrides: Partial<SyncableRecord>): unknown {
  return { ...makeRecord('REC-0001'), ...overrides };
}

function withoutField(field: 'createdAt' | 'updatedAt' | 'deletedAt'): unknown {
  const record: Record<string, unknown> = { ...makeRecord('REC-0001') };
  delete record[field];
  return record;
}

const INVALID_ENVELOPES: InvalidEnvelope[] = [
  { label: 'an empty id', field: 'id', record: withEnvelope({ id: '' }) },
  { label: 'schemaVersion 0', field: 'schemaVersion', record: withEnvelope({ schemaVersion: 0 }) },
  {
    label: 'a negative schemaVersion',
    field: 'schemaVersion',
    record: withEnvelope({ schemaVersion: -1 }),
  },
  {
    label: 'schemaVersion 1.5',
    field: 'schemaVersion',
    record: withEnvelope({ schemaVersion: 1.5 }),
  },
  {
    label: 'schemaVersion NaN',
    field: 'schemaVersion',
    record: withEnvelope({ schemaVersion: Number.NaN }),
  },
  {
    label: 'schemaVersion null',
    field: 'schemaVersion',
    record: withEnvelope({ schemaVersion: null as unknown as number }),
  },
  {
    label: "schemaVersion as the string '1'",
    field: 'schemaVersion',
    record: withEnvelope({ schemaVersion: '1' as unknown as number }),
  },
  {
    label: 'a createdAt that is not an instant',
    field: 'createdAt',
    record: withEnvelope({ createdAt: 'not-a-date' }),
    value: 'not-a-date',
  },
  {
    label: 'an empty createdAt',
    field: 'createdAt',
    record: withEnvelope({ createdAt: '' }),
  },
  {
    label: 'a calendar-impossible createdAt (2026-02-30)',
    field: 'createdAt',
    record: withEnvelope({ createdAt: '2026-02-30T10:00:00Z' }),
    value: '2026-02-30',
  },
  {
    label: 'a calendar-impossible updatedAt (month 13)',
    field: 'updatedAt',
    record: withEnvelope({ updatedAt: '2026-13-01T00:00:00Z' }),
    value: '2026-13-01',
  },
  {
    label: 'an updatedAt with an out-of-range hour',
    field: 'updatedAt',
    record: withEnvelope({ updatedAt: '2026-12-06T25:00:00Z' }),
  },
  {
    label: 'a naive updatedAt without a designator',
    field: 'updatedAt',
    record: withEnvelope({ updatedAt: '2026-12-06T10:00:00' }),
  },
  {
    label: 'a date-only updatedAt',
    field: 'updatedAt',
    record: withEnvelope({ updatedAt: '2026-12-06' }),
  },
  {
    label: 'a numeric createdAt',
    field: 'createdAt',
    record: withEnvelope({ createdAt: 1_733_482_800_000 as unknown as string }),
  },
  {
    label: 'a deletedAt string that is garbage',
    field: 'deletedAt',
    record: withEnvelope({ deletedAt: 'garbage' }),
    value: 'garbage',
  },
  {
    label: 'a numeric deletedAt',
    field: 'deletedAt',
    record: withEnvelope({ deletedAt: 0 as unknown as string | null }),
  },
  {
    label: 'a deletedAt that is calendar-impossible',
    field: 'deletedAt',
    record: withEnvelope({ deletedAt: '2026-04-31T00:00:00Z' }),
  },
  { label: 'a missing createdAt', field: 'createdAt', record: withoutField('createdAt') },
  { label: 'a missing updatedAt', field: 'updatedAt', record: withoutField('updatedAt') },
  { label: 'a missing deletedAt', field: 'deletedAt', record: withoutField('deletedAt') },
];

describe('AC-F01-6 — invalid envelopes are rejected before any write', () => {
  it.each(INVALID_ENVELOPES)(
    'rejects $label with a RangeError naming $field',
    async ({ field, record, value }) => {
      const harness = registry.create();
      const events = harness.recordEvents();

      const error = await captureError(() =>
        harness.adapter.write('activities', record as SyncableRecord),
      );

      expect(error).toBeInstanceOf(RangeError);
      const message = (error as RangeError).message;
      expect(message).toContain(field);
      if (value !== undefined) {
        expect(message, `the message must not carry the value ${value}`).not.toContain(value);
      }

      // The rejected write commits nothing: a following valid write is the only
      // row, and it is the only event ever delivered (commit order).
      const probe = makeRecord('REC-probe');
      await harness.adapter.write('activities', probe);
      await events.waitForCount(1);

      await expect(harness.adapter.read('activities')).resolves.toEqual([probe]);
      expect(events.events).toEqual([{ collection: 'activities', id: 'REC-probe', type: 'write' }]);
    },
  );

  it('an instant must carry the contracted designators (uppercase Z, numeric offset)', async () => {
    const harness = registry.create();

    const error = await captureError(() =>
      harness.adapter.write(
        'activities',
        makeRecord('REC-1', { updatedAt: '2026-12-06T10:00:00z' }),
      ),
    );

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('updatedAt');
    await expect(harness.adapter.read('activities')).resolves.toEqual([]);
  });

  it('the message of every violation names a field path and no record value', async () => {
    const harness = registry.create();
    const messages: string[] = [];

    for (const envelope of INVALID_ENVELOPES) {
      const error = await captureError(() =>
        harness.adapter.write('activities', envelope.record as SyncableRecord),
      );

      expect(error).toBeInstanceOf(RangeError);
      messages.push((error as RangeError).message);
    }

    for (const message of messages) {
      expect(message).toMatch(
        /\b(id|schemaVersion|createdAt|updatedAt|deletedAt)\b/,
        `message must name a field path: ${message}`,
      );
      expect(message).not.toContain('REC-0001');
      expect(message).not.toContain('not-a-date');
      expect(message).not.toContain('garbage');
    }
  });
});

describe('AC-F01-6 — valid envelopes are accepted', () => {
  it.each([...VALID_INSTANTS])('accepts %s for createdAt and updatedAt', async (instant) => {
    const harness = registry.create();
    const record = makeRecord('REC-1', { createdAt: instant, updatedAt: instant });

    await expect(harness.adapter.write('activities', record)).resolves.toBeUndefined();
    await expect(harness.adapter.read('activities', 'REC-1')).resolves.toEqual(record);
  });

  it('accepts deletedAt null (a live record)', async () => {
    const harness = registry.create();

    await expect(
      harness.adapter.write('activities', makeRecord('REC-1', { deletedAt: null })),
    ).resolves.toBeUndefined();
  });

  it('accepts deletedAt as a valid instant (a tombstone)', async () => {
    const harness = registry.create();
    const record = makeRecord('REC-1', { deletedAt: '2026-12-06T10:00:00.000Z' });

    await expect(harness.adapter.write('activities', record)).resolves.toBeUndefined();
    await expect(harness.adapter.read('activities', 'REC-1')).resolves.toEqual(record);
  });

  it('accepts a schemaVersion above 1 (integer >= 1)', async () => {
    const harness = registry.create();
    const record = makeRecord('REC-1', { schemaVersion: 2 });

    await expect(harness.adapter.write('activities', record)).resolves.toBeUndefined();
    await expect(harness.adapter.read('activities', 'REC-1')).resolves.toEqual(record);
  });

  it('accepts a record carrying unknown own fields (payload fidelity)', async () => {
    const harness = registry.create();
    const record = { ...makeRecord('REC-1'), reviewPayload: { score: 5 }, extra: 'text' };

    await expect(harness.adapter.write('activities', record)).resolves.toBeUndefined();
    await expect(harness.adapter.read('activities', 'REC-1')).resolves.toEqual(record);
  });
});
