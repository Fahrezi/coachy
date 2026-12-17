/**
 * F10 — `mergeRecords` / `isTombstone` acceptance tests (REQ-F10-6, AC-F10-1..AC-F10-6).
 *
 * Written from the feature card before reading the implementation. Every
 * expectation below quotes the card rule it pins.
 */
import { describe, expect, it } from 'vitest';

import { isTombstone, mergeRecords } from '../../../packages/storage/src/merge';
import {
  BASE_ISO,
  deepFreeze,
  ID_ALPHABET,
  makeRecord,
  snapshot,
  type TestRecord,
} from './f10-fixtures';

const ids = (records: readonly TestRecord[]): string[] => records.map((record) => record.id);

describe('AC-F10-1 — conflict resolution is last-writer-wins by updatedAt', () => {
  it('keeps the local record when its updatedAt is later', () => {
    const local = makeRecord({ id: 'R1', updatedAt: '2026-12-06T10:00:00Z', note: 'local' });
    const remote = makeRecord({ id: 'R1', updatedAt: '2026-12-06T09:59:59Z', note: 'remote' });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(merged[0].note).toBe('local');
    expect(merged[0].updatedAt).toBe('2026-12-06T10:00:00Z');
  });

  it('keeps the remote record when its updatedAt is later (the remote value is not dropped)', () => {
    const local = makeRecord({ id: 'R1', updatedAt: '2026-12-06T09:59:59Z', note: 'local' });
    const remote = makeRecord({ id: 'R1', updatedAt: '2026-12-06T10:00:00Z', note: 'remote' });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
    expect(merged[0].note).toBe('remote');
  });

  it('returns exactly one record per id (no duplicates, no dropped ids)', () => {
    const local = [
      makeRecord({ id: 'C1', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'T1', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'E1', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'S1', updatedAt: '2026-12-06T10:00:00Z', note: 'same' }),
    ];
    const remote = [
      makeRecord({ id: 'C1', updatedAt: '2026-12-06T09:00:00Z' }),
      makeRecord({
        id: 'T1',
        updatedAt: '2026-12-06T11:00:00Z',
        deletedAt: '2026-12-06T11:00:00Z',
      }),
      makeRecord({ id: 'E1', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'S1', updatedAt: '2026-12-06T10:00:00Z', note: 'same' }),
    ];

    const merged = mergeRecords(local, remote);

    expect(merged).toHaveLength(4);
    expect(new Set(ids(merged)).size).toBe(4);
    expect(ids(merged)).toEqual(['C1', 'E1', 'S1', 'T1']);
  });

  it('happy path: one conflict, one tombstone, one tie and one shared identical record together', () => {
    const local = [
      makeRecord({ id: 'conflict-local-wins', updatedAt: '2026-12-06T10:00:00Z', note: 'L' }),
      makeRecord({ id: 'conflict-remote-wins', updatedAt: '2026-12-06T08:00:00Z', note: 'L' }),
      makeRecord({ id: 'tombstone', updatedAt: '2026-12-06T08:00:00Z', note: 'L' }),
      makeRecord({ id: 'tie', updatedAt: '2026-12-06T10:00:00Z', note: 'L' }),
      makeRecord({ id: 'same', updatedAt: '2026-12-06T10:00:00Z', note: 'identical' }),
    ];
    const remote = [
      makeRecord({ id: 'conflict-local-wins', updatedAt: '2026-12-06T09:00:00Z', note: 'R' }),
      makeRecord({ id: 'conflict-remote-wins', updatedAt: '2026-12-06T09:00:00Z', note: 'R' }),
      makeRecord({
        id: 'tombstone',
        updatedAt: '2026-12-06T09:00:00Z',
        deletedAt: '2026-12-06T09:00:00Z',
      }),
      makeRecord({ id: 'tie', updatedAt: '2026-12-06T10:00:00Z', note: 'R' }),
      makeRecord({ id: 'same', updatedAt: '2026-12-06T10:00:00Z', note: 'identical' }),
    ];

    const merged = mergeRecords(local, remote);
    const byId = new Map(merged.map((record) => [record.id, record]));

    expect(merged).toHaveLength(5);
    expect(byId.get('conflict-local-wins')?.note).toBe('L');
    expect(byId.get('conflict-remote-wins')?.note).toBe('R');
    expect(byId.get('tombstone')?.deletedAt).toBe('2026-12-06T09:00:00Z');
    expect(byId.get('tie')?.note).toBe('L');
    expect(byId.get('same')?.note).toBe('identical');
  });
});

describe('AC-F10-2 — tombstones propagate and are never silently dropped', () => {
  it('a later remote tombstone replaces a live local record and stays in the result', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z' });
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T11:00:00Z',
      deletedAt: '2026-12-06T11:00:00Z',
    });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0].deletedAt).toBe('2026-12-06T11:00:00Z');
    expect(merged[0].deletedAt).not.toBeNull();
    expect(isTombstone(merged[0])).toBe(true);
  });

  it('a later local tombstone replaces a live remote record', () => {
    const local = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T11:00:00Z',
      deletedAt: '2026-12-06T11:00:00Z',
    });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z' });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0].deletedAt).toBe('2026-12-06T11:00:00Z');
  });

  it('a live record with a later updatedAt resurrects nothing: it replaces an older local tombstone', () => {
    const local = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T10:00:00Z',
    });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T11:00:00Z', note: 'restored' });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0].deletedAt).toBeNull();
    expect(isTombstone(merged[0])).toBe(false);
    expect(merged[0].note).toBe('restored');
  });

  it('a live record with a later updatedAt replaces an older remote tombstone', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T11:00:00Z', note: 'restored' });
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T10:00:00Z',
    });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0].deletedAt).toBeNull();
    expect(merged[0].note).toBe('restored');
  });

  it('an id present only as a tombstone is kept, on either side', () => {
    const localTombstone = makeRecord({
      id: 'only-local',
      updatedAt: BASE_ISO,
      deletedAt: '2026-12-06T09:00:00Z',
    });
    const remoteTombstone = makeRecord({
      id: 'only-remote',
      updatedAt: BASE_ISO,
      deletedAt: '2026-12-06T09:30:00Z',
    });

    const merged = mergeRecords([localTombstone], [remoteTombstone]);

    expect(ids(merged)).toEqual(['only-local', 'only-remote']);
    expect(merged[0].deletedAt).toBe('2026-12-06T09:00:00Z');
    expect(merged[1].deletedAt).toBe('2026-12-06T09:30:00Z');
  });

  it('preserves the tombstone payload verbatim', () => {
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T11:00:00Z',
      deletedAt: '2026-12-06T11:00:00.000Z',
      schemaVersion: 1,
      createdAt: '2026-01-01T00:00:00Z',
      payload: { reason: 'user-deleted' },
    });

    const merged = mergeRecords([], [remote]);

    expect(merged[0]).toEqual(remote);
  });
});

describe('AC-F10-3 — deterministic tie rule at equal updatedAt', () => {
  it('a tombstone wins over a live record when the instants are equal (live local, tombstone remote)', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'live' });
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T10:00:00Z',
      note: 'tombstone',
    });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0].deletedAt).toBe('2026-12-06T10:00:00Z');
    expect(merged[0].note).toBe('tombstone');
  });

  it('a tombstone wins over a live record when the instants are equal (tombstone local, live remote)', () => {
    const local = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T10:00:00Z',
      note: 'tombstone',
    });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'live' });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0].deletedAt).toBe('2026-12-06T10:00:00Z');
    expect(isTombstone(merged[0])).toBe(true);
  });

  it('local wins at equal updatedAt when both records are live', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'local' });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'remote' });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0]).toBe(local);
    expect(merged[0].note).toBe('local');
  });

  it('local wins at equal updatedAt when both records are tombstones', () => {
    const local = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T08:00:00Z',
      note: 'local',
    });
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: '2026-12-06T09:00:00Z',
      note: 'remote',
    });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0]).toBe(local);
    expect(merged[0].deletedAt).toBe('2026-12-06T08:00:00Z');
    expect(merged[0].note).toBe('local');
  });

  it('equal instants written with different offsets are a tie (local wins, both live)', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'local' });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T12:00:00+02:00', note: 'remote' });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
  });

  it('equal instants with and without a millisecond fraction are a tie (tombstone still wins)', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'live' });
    const remote = makeRecord({
      id: 'X',
      updatedAt: '2026-12-06T10:00:00.000Z',
      deletedAt: '2026-12-06T10:00:00.000Z',
      note: 'tombstone',
    });

    const merged = mergeRecords([local], [remote]);

    expect(isTombstone(merged[0])).toBe(true);
    expect(merged[0].note).toBe('tombstone');
  });
});

describe('AC-F10-4 — union, boundaries, duplicates and code-unit ordering', () => {
  it('keeps ids present only in local and only in remote as-is', () => {
    const local = makeRecord({ id: 'only-local', updatedAt: BASE_ISO, payload: { keep: true } });
    const remote = makeRecord({ id: 'only-remote', updatedAt: BASE_ISO, payload: [1, 2, 3] });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(2);
    expect(merged[0]).toBe(local);
    expect(merged[1]).toBe(remote);
  });

  it('handles an empty local array, an empty remote array and both empty', () => {
    const record = makeRecord({ id: 'R', updatedAt: BASE_ISO });

    expect(mergeRecords([], [record])).toEqual([record]);
    expect(mergeRecords([record], [])).toEqual([record]);
    expect(mergeRecords([], [])).toEqual([]);
  });

  it('sorts by id ascending with code-unit comparison (digits before uppercase before underscore before lowercase)', () => {
    const idsToSort = ['a', 'A', '0', 'Z', '_', 'z', 'aa', 'Z0', 'a0', '0A'];
    const local = idsToSort.map((id) => makeRecord({ id, updatedAt: BASE_ISO }));

    const merged = mergeRecords(local, []);

    expect(ids(merged)).toEqual([...idsToSort].sort());
    expect(ids(merged)).toEqual(['0', '0A', 'A', 'Z', 'Z0', '_', 'a', 'a0', 'aa', 'z']);
  });

  it('resolves within-input duplicates to the later updatedAt (local array)', () => {
    const older = makeRecord({ id: 'D', updatedAt: '2026-12-06T09:00:00Z', note: 'older' });
    const newer = makeRecord({ id: 'D', updatedAt: '2026-12-06T10:00:00Z', note: 'newer' });

    expect(mergeRecords([older, newer], [])).toEqual([newer]);
    expect(mergeRecords([newer, older], [])).toEqual([newer]);
  });

  it('resolves within-input duplicates to the later array element on an updatedAt tie (local array)', () => {
    const first = makeRecord({ id: 'D', updatedAt: BASE_ISO, note: 'first' });
    const second = makeRecord({ id: 'D', updatedAt: BASE_ISO, note: 'second' });

    expect(mergeRecords([first, second], [])).toEqual([second]);
    expect(mergeRecords([second, first], [])).toEqual([first]);
  });

  it('resolves within-input duplicates to the later updatedAt and then the later element (remote array)', () => {
    const older = makeRecord({ id: 'D', updatedAt: '2026-12-06T09:00:00Z', note: 'older' });
    const newer = makeRecord({ id: 'D', updatedAt: '2026-12-06T10:00:00Z', note: 'newer' });
    const tieFirst = makeRecord({ id: 'T', updatedAt: BASE_ISO, note: 'tie-first' });
    const tieSecond = makeRecord({ id: 'T', updatedAt: BASE_ISO, note: 'tie-second' });

    const merged = mergeRecords([], [newer, older, tieFirst, tieSecond]);

    expect(merged.map((record) => record.note)).toEqual(['newer', 'tie-second']);
  });

  it('combines within-input duplicates with the cross-input rule', () => {
    const localTieFirst = makeRecord({ id: 'D', updatedAt: BASE_ISO, note: 'local-first' });
    const localTieSecond = makeRecord({ id: 'D', updatedAt: BASE_ISO, note: 'local-second' });
    const remoteLater = makeRecord({
      id: 'D',
      updatedAt: '2026-12-06T10:00:01Z',
      note: 'remote-later',
    });

    // Each side collapses to one record first, then the later instant wins.
    expect(mergeRecords([localTieFirst, localTieSecond], [remoteLater])).toEqual([remoteLater]);

    const remoteTombstone = makeRecord({
      id: 'D',
      updatedAt: BASE_ISO,
      deletedAt: BASE_ISO,
      note: 'remote-tombstone',
    });

    // Equal instants after local collapsing -> tombstone wins over live local.
    const merged = mergeRecords([localTieFirst, localTieSecond], [remoteTombstone]);
    expect(merged).toEqual([remoteTombstone]);
  });

  it('sorts a 50-id set deterministically and repeats identically', () => {
    const index = Array.from({ length: 50 }, (_, position) => position);
    const local = index.map((position) =>
      makeRecord({
        id: `${ID_ALPHABET[position % ID_ALPHABET.length]}-${String(position).padStart(2, '0')}`,
        updatedAt: BASE_ISO,
      }),
    );
    const remote = index
      .filter((position) => position % 3 === 0)
      .map((position) =>
        makeRecord({
          id: `${ID_ALPHABET[position % ID_ALPHABET.length]}-${String(position).padStart(2, '0')}`,
          updatedAt: '2026-12-06T09:00:00Z',
        }),
      );

    const first = mergeRecords([...local].reverse(), remote);
    const second = mergeRecords(local, [...remote].reverse());

    expect(first).toHaveLength(50);
    expect(ids(first)).toEqual(ids(second));
    expect(ids(first)).toEqual(
      ids(first)
        .slice()
        .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)),
    );
  });

  it('preserves records with extra fields verbatim', () => {
    const record = makeRecord({
      id: 'R',
      updatedAt: BASE_ISO,
      schemaVersion: 1,
      createdAt: '2026-01-02T03:04:05Z',
      note: 'free text',
      payload: { nested: { deep: [1, null, 'x'] }, flag: false },
    });

    const merged = mergeRecords([], [record]);

    expect(merged[0]).toEqual(record);
    expect(merged[0]).toBe(record);
  });
});

describe('AC-F10-5 — neither input array nor its records are mutated', () => {
  it('accepts deep-frozen inputs without throwing (a mutation would throw in strict mode)', () => {
    const local = deepFreeze([
      makeRecord({ id: 'B', updatedAt: '2026-12-06T09:00:00Z', note: 'local' }),
      makeRecord({ id: 'A', updatedAt: BASE_ISO }),
    ]);
    const remote = deepFreeze([
      makeRecord({ id: 'B', updatedAt: '2026-12-06T10:00:00Z', note: 'remote' }),
      makeRecord({ id: 'C', updatedAt: BASE_ISO, deletedAt: BASE_ISO }),
    ]);

    const merged = mergeRecords(local, remote);

    expect(ids(merged)).toEqual(['A', 'B', 'C']);
    expect(merged[1].note).toBe('remote');
  });

  it('leaves the input arrays and records byte-identical', () => {
    const local = [
      makeRecord({ id: 'B', updatedAt: '2026-12-06T09:00:00Z', note: 'local' }),
      makeRecord({ id: 'A', updatedAt: BASE_ISO }),
    ];
    const remote = [
      makeRecord({ id: 'B', updatedAt: '2026-12-06T10:00:00Z', note: 'remote' }),
      makeRecord({ id: 'D', updatedAt: BASE_ISO, deletedAt: BASE_ISO }),
    ];
    const localBefore = snapshot(local);
    const remoteBefore = snapshot(remote);

    const merged = mergeRecords(local, remote);

    expect(snapshot(local)).toBe(localBefore);
    expect(snapshot(remote)).toBe(remoteBefore);
    expect(local.map((record) => record.id)).toEqual(['B', 'A']);
    expect(remote.map((record) => record.id)).toEqual(['B', 'D']);

    // The output is a fresh array; no input array is returned by reference.
    expect(merged).not.toBe(local);
    expect(merged).not.toBe(remote);
    // Every output record is the unmodified winning input object (the JSON
    // snapshots above already prove no record was mutated).
    for (const record of merged) {
      const sources = [...local, ...remote].filter((candidate) => candidate.id === record.id);
      expect(sources.includes(record), `${record.id} must be the winning input object`).toBe(true);
    }
  });
});

describe('AC-F10-6 — updatedAt is compared as an instant, not as a string', () => {
  it('resolves the card example to the first record (10:00Z beats 11:00+02:00 = 09:00Z)', () => {
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00Z', note: 'first' });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T11:00:00+02:00', note: 'second' });

    const merged = mergeRecords([local], [remote]);

    expect(merged[0]).toBe(local);
    expect(merged[0].note).toBe('first');
  });

  it('compares instants across offsets in both directions (string order would pick the wrong one)', () => {
    // '10:00+02:00' is 08:00Z; '09:00Z' is later although its text sorts first.
    const local = makeRecord({ id: 'X', updatedAt: '2026-12-06T10:00:00+02:00', note: 'offset' });
    const remote = makeRecord({ id: 'X', updatedAt: '2026-12-06T09:00:00Z', note: 'z' });

    const merged = mergeRecords([local], [remote]);
    expect(merged[0].note).toBe('z');

    const reversed = mergeRecords([remote], [local]);
    expect(reversed[0].note).toBe('z');
  });

  it('handles negative offsets, half-hour offsets and millisecond fractions', () => {
    // Each row is [earlierInstant, laterInstant, label].
    const cases: Array<[string, string, string]> = [
      ['2026-12-06T09:59:59Z', '2026-12-06T05:00:00-05:00', 'negative offset is later (10:00Z)'],
      [
        '2026-12-06T15:29:59+05:30',
        '2026-12-06T15:30:00+05:30',
        'half-hour offset, one second apart',
      ],
      ['2026-12-06T10:00:00Z', '2026-12-06T10:00:00.500Z', 'fraction is later'],
      ['2026-12-06T23:59:59Z', '2026-12-07T00:00:00Z', 'day boundary'],
    ];

    for (const [earlier, later, label] of cases) {
      const first = makeRecord({ id: 'X', updatedAt: earlier, note: 'first' });
      const second = makeRecord({ id: 'X', updatedAt: later, note: 'second' });

      expect(mergeRecords([first], [second])[0].note, `${label} (local first)`).toBe('second');
      expect(mergeRecords([second], [first])[0].note, `${label} (local second)`).toBe('second');
    }
  });

  it.each([
    ['empty string', ''],
    ['not-a-date', 'not-a-date'],
    ['date-only', '2026-12-06'],
    ['naive local timestamp', '2026-12-06T10:00:00'],
  ])('throws a RangeError naming the record id for %s', (_label, updatedAt) => {
    const offending = makeRecord({ id: 'REC-INVALID-LOCAL-01', updatedAt });

    expect(() => mergeRecords([offending], [])).toThrowError(RangeError);
    expect(() => mergeRecords([offending], [])).toThrowError(/REC-INVALID-LOCAL-01/);
  });

  it('throws a RangeError naming the remote record id when only the remote record is invalid', () => {
    const local = makeRecord({ id: 'VALID-1', updatedAt: BASE_ISO });
    const remote = makeRecord({ id: 'REC-INVALID-REMOTE-02', updatedAt: 'not-a-date' });

    let thrown: unknown = null;
    try {
      mergeRecords([local], [remote]);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(RangeError);
    expect(String((thrown as Error).message)).toContain('REC-INVALID-REMOTE-02');
  });

  it.each([
    ['impossible month', '2026-13-01T00:00:00Z'],
    ['impossible day in February', '2026-02-30T10:00:00Z'],
    ['non-leap 29 February', '2026-02-29T10:00:00Z'],
    ['impossible time of day', '2026-12-06T24:00:00Z'],
    ['impossible minute', '2026-12-06T10:60:00Z'],
    ['no designator at all', '2026-12-06 10:00:00'],
  ])('rejects a non-existent instant (%s) with a RangeError naming the id', (_label, updatedAt) => {
    const offending = makeRecord({ id: 'REC-IMPOSSIBLE-03', updatedAt });

    expect(() => mergeRecords([offending], [])).toThrowError(RangeError);
    expect(() => mergeRecords([offending], [])).toThrowError(/REC-IMPOSSIBLE-03/);
  });

  it('never returns a partial result silently: an invalid record throws even when it would lose', () => {
    const local = [
      makeRecord({ id: 'A', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'B', updatedAt: 'not-a-date' }),
    ];
    const remote = [makeRecord({ id: 'A', updatedAt: '2026-12-06T11:00:00Z' })];

    expect(() => mergeRecords(local, remote)).toThrowError(RangeError);

    // Also for a duplicate that would be discarded within its own input.
    const duplicate = [
      makeRecord({ id: 'D', updatedAt: '2026-12-06T10:00:00Z' }),
      makeRecord({ id: 'D', updatedAt: '2026-12-06T09:00:00Z' }),
    ];
    expect(() => mergeRecords([], duplicate)).not.toThrow();

    const badDuplicate = [
      makeRecord({ id: 'D', updatedAt: BASE_ISO }),
      makeRecord({ id: 'D', updatedAt: '' }),
    ];
    expect(() => mergeRecords([], badDuplicate)).toThrowError(RangeError);
  });

  it('accepts a real leap day and reports the id, not the value, as the failing record', () => {
    const leap = makeRecord({ id: 'LEAP', updatedAt: '2028-02-29T12:00:00Z' });
    expect(() => mergeRecords([leap], [])).not.toThrow();

    const error = (() => {
      try {
        mergeRecords([makeRecord({ id: 'E1', updatedAt: 'X' })], []);
        return null;
      } catch (thrown) {
        return thrown as Error;
      }
    })();

    expect(error).toBeInstanceOf(RangeError);
    expect(error?.message).toContain('E1');
  });
});

describe('isTombstone — REQ-F10-6: deletedAt !== null', () => {
  it('is false for deletedAt: null and true for a tombstone timestamp', () => {
    expect(isTombstone(makeRecord({ id: 'live', updatedAt: BASE_ISO, deletedAt: null }))).toBe(
      false,
    );
    expect(isTombstone(makeRecord({ id: 'gone', updatedAt: BASE_ISO, deletedAt: BASE_ISO }))).toBe(
      true,
    );
  });

  it('treats any non-null deletedAt as a tombstone (empty string included)', () => {
    expect(isTombstone(makeRecord({ id: 'X', updatedAt: BASE_ISO, deletedAt: '' }))).toBe(true);
    expect(isTombstone(makeRecord({ id: 'X', updatedAt: BASE_ISO, deletedAt: 'not-a-date' }))).toBe(
      true,
    );
  });

  it('documents the literal comparison: a runtime undefined is not null, so callers must pass null', () => {
    const record = { id: 'X', updatedAt: BASE_ISO, deletedAt: undefined } as unknown as TestRecord;

    expect(isTombstone(record)).toBe(true);
  });

  it('never mutates the record it inspects', () => {
    const record = deepFreeze(makeRecord({ id: 'X', updatedAt: BASE_ISO, deletedAt: BASE_ISO }));
    expect(() => isTombstone(record)).not.toThrow();
    expect(record.deletedAt).toBe(BASE_ISO);
  });
});

describe('security — records are opaque data, never interpreted', () => {
  const payloads: Array<[string, string]> = [
    ['script tag', '<script>alert(1)</script>'],
    ['image onerror', '<img src=x onerror="alert(1)">'],
    ['javascript url', 'javascript:alert(1)'],
    ['template expression', '{{7*7}}'],
    ['js template literal', '${7*7}'],
    ['prototype key', '__proto__'],
    ['prototype path', 'constructor.prototype.polluted'],
    ['control characters', '\u0000\u0007\u009b control characters'],
    ['line break and tab', 'line\nbreak\tand tab'],
    ['non-ascii text', 'emoji 🏃 runner'],
    ['oversized text', 'x'.repeat(4096)],
  ];

  it.each(payloads)('copies the %s payload verbatim in every string field', (_label, payload) => {
    const local = makeRecord({
      id: 'local-id',
      updatedAt: BASE_ISO,
      note: payload,
      payload: { inner: payload },
    });
    const remote = makeRecord({
      id: 'remote-id',
      updatedAt: BASE_ISO,
      note: payload,
      payload: { inner: payload },
    });

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(2);
    expect(merged[0].note).toBe(payload);
    expect(merged[1].note).toBe(payload);
    expect((merged[0].payload as { inner: string }).inner).toBe(payload);
    expect((merged[1].payload as { inner: string }).inner).toBe(payload);
  });

  it('sorts payload-bearing ids by code unit without interpreting them', () => {
    const local = [
      makeRecord({ id: '<b>', updatedAt: BASE_ISO }),
      makeRecord({ id: '<a>', updatedAt: BASE_ISO }),
      makeRecord({ id: '`x`', updatedAt: BASE_ISO }),
    ];

    expect(mergeRecords(local, []).map((record) => record.id)).toEqual(['<a>', '<b>', '`x`']);
  });

  it('does not pollute Object.prototype while merging hostile ids and payloads', () => {
    const local = [
      makeRecord({ id: '__proto__', updatedAt: BASE_ISO, note: 'proto' }),
      makeRecord({ id: 'constructor', updatedAt: BASE_ISO, note: 'ctor' }),
    ];

    const merged = mergeRecords(local, []);

    expect(merged.map((record) => record.id)).toEqual(['__proto__', 'constructor']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf({})).toBe(Object.prototype);
    expect('proto' in {}).toBe(false);
  });
});

describe('privacy invariants at runtime', () => {
  it('returns plain data objects only (no class instances, no functions, no promises)', () => {
    const local = makeRecord({ id: 'A', updatedAt: BASE_ISO, payload: { nested: true } });
    const merged = mergeRecords([local], [local]);

    expect(Array.isArray(merged)).toBe(true);
    expect(merged).toHaveLength(1);
    for (const record of merged) {
      expect(Object.getPrototypeOf(record)).toBe(Object.prototype);
      expect(typeof record).toBe('object');
    }
  });
});
