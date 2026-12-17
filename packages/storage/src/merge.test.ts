import { describe, expect, it } from 'vitest';

import { isTombstone, mergeRecords } from './merge';
import type { MergeableRecord } from './types';

interface TestRecord extends MergeableRecord {
  value: string;
  note?: string;
}

function record(
  id: string,
  updatedAt: string,
  deletedAt: string | null = null,
  value = 'v',
): TestRecord {
  return { id, updatedAt, deletedAt, value };
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

describe('isTombstone', () => {
  it('is false for a live record (deletedAt null) and true for a tombstone', () => {
    expect(isTombstone(record('a', '2026-12-06T10:00:00Z'))).toBe(false);
    expect(isTombstone(record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z'))).toBe(true);
  });

  it('documents that a caller must pass null: undefined is not the contract', () => {
    // The type forbids `deletedAt: undefined`; the literal `!== null` rule treats it
    // as a non-null tombstone marker, so callers must always pass `null` for live rows.
    const malformed = {
      id: 'a',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: undefined,
    } as unknown as MergeableRecord;

    expect(isTombstone(malformed)).toBe(true);
  });
});

describe('mergeRecords conflict resolution (LWW)', () => {
  it('keeps the local record when its updatedAt is later', () => {
    const local = record('a', '2026-12-06T11:00:00Z', null, 'local-newer');
    const remote = record('a', '2026-12-06T10:00:00Z', null, 'remote-older');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(merged[0]?.value).toBe('local-newer');
  });

  it('keeps the remote record when its updatedAt is later', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'local-older');
    const remote = record('a', '2026-12-06T11:00:00Z', null, 'remote-newer');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
    expect(merged[0]?.value).toBe('remote-newer');
  });

  it('returns exactly one record per id across a multi-id conflict set', () => {
    const local = [
      record('a', '2026-12-06T11:00:00Z', null, 'local-a'),
      record('b', '2026-12-06T10:00:00Z', null, 'local-b'),
    ];
    const remote = [
      record('a', '2026-12-06T09:00:00Z', null, 'remote-a'),
      record('b', '2026-12-06T12:00:00Z', null, 'remote-b'),
    ];

    const merged = mergeRecords(local, remote);

    expect(merged.map((item) => item.id)).toEqual(['a', 'b']);
    expect(merged.map((item) => item.value)).toEqual(['local-a', 'remote-b']);
  });
});

describe('mergeRecords tombstones', () => {
  it('lets a later remote tombstone replace a live local record and keeps the tombstone', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'live');
    const remote = record('a', '2026-12-06T11:00:00Z', '2026-12-06T11:00:00Z', 'deleted');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
    expect(merged[0]?.deletedAt).toBe('2026-12-06T11:00:00Z');
    expect(isTombstone(merged[0] as TestRecord)).toBe(true);
  });

  it('lets a later live remote record resurrect an older local tombstone', () => {
    const local = record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'deleted');
    const remote = record('a', '2026-12-06T11:00:00Z', null, 'resurrected');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
    expect(merged[0]?.deletedAt).toBeNull();
  });

  it('propagates a tombstone that exists only on one side', () => {
    const onlyLocalTombstone = record('l', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z');
    const onlyRemoteTombstone = record('r', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z');

    const merged = mergeRecords([onlyLocalTombstone], [onlyRemoteTombstone]);

    expect(merged).toEqual([onlyLocalTombstone, onlyRemoteTombstone]);
    expect(merged.every((item) => isTombstone(item))).toBe(true);
  });

  it('keeps a later local tombstone over an older live remote record', () => {
    const local = record('a', '2026-12-06T12:00:00Z', '2026-12-06T12:00:00Z', 'local-deleted');
    const remote = record('a', '2026-12-06T11:00:00Z', null, 'remote-live');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(isTombstone(merged[0] as TestRecord)).toBe(true);
  });
});

describe('mergeRecords deterministic ties', () => {
  it('prefers a remote tombstone over a live local record on identical updatedAt', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'local-live');
    const remote = record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'remote-deleted');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
    expect(isTombstone(merged[0] as TestRecord)).toBe(true);
  });

  it('prefers a local tombstone over a live remote record on identical updatedAt', () => {
    const local = record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'local-deleted');
    const remote = record('a', '2026-12-06T10:00:00Z', null, 'remote-live');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(isTombstone(merged[0] as TestRecord)).toBe(true);
  });

  it('prefers the local record when both are live on identical updatedAt', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'local-live');
    const remote = record('a', '2026-12-06T10:00:00Z', null, 'remote-live');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(merged[0]?.value).toBe('local-live');
  });

  it('prefers the local record when both are tombstones on identical updatedAt', () => {
    const local = record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'local-deleted');
    const remote = record('a', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'remote-deleted');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(local);
    expect(merged[0]?.value).toBe('local-deleted');
  });

  it('treats equal instants written in different offsets as a tie', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'local-live');
    const remote = record('a', '2026-12-06T12:00:00+02:00', '2026-12-06T12:00:00+02:00');

    const merged = mergeRecords([local], [remote]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(remote);
  });
});

describe('mergeRecords union and ordering', () => {
  it('keeps one-sided ids as-is and returns an empty array for empty inputs', () => {
    const localOnly = record('only-local', '2026-12-06T10:00:00Z');
    const remoteOnly = record('only-remote', '2026-12-06T10:00:00Z');

    expect(mergeRecords([], [])).toEqual([]);
    expect(mergeRecords([localOnly], [])).toEqual([localOnly]);
    expect(mergeRecords([], [remoteOnly])).toEqual([remoteOnly]);
    expect(mergeRecords([localOnly], [remoteOnly])).toEqual([localOnly, remoteOnly]);
  });

  it('sorts ids ascending by code unit (0 < A < a), not locale order', () => {
    const records = [
      record('a', '2026-12-06T10:00:00Z'),
      record('A', '2026-12-06T10:00:00Z'),
      record('0', '2026-12-06T10:00:00Z'),
      record('Z', '2026-12-06T10:00:00Z'),
      record('z', '2026-12-06T10:00:00Z'),
      record('_', '2026-12-06T10:00:00Z'),
    ];

    const merged = mergeRecords(records, []);

    expect(merged.map((item) => item.id)).toEqual(['0', 'A', 'Z', '_', 'a', 'z']);
  });

  it('resolves duplicates inside one input by later updatedAt, tie keeps later element', () => {
    const older = record('a', '2026-12-06T09:00:00Z', null, 'older');
    const newer = record('a', '2026-12-06T11:00:00Z', null, 'newer');
    const tieFirst = record('b', '2026-12-06T10:00:00Z', null, 'tie-first');
    const tieSecond = record('b', '2026-12-06T10:00:00Z', null, 'tie-second');

    const merged = mergeRecords([older, newer, tieFirst, tieSecond], []);

    expect(merged.map((item) => item.id)).toEqual(['a', 'b']);
    expect(merged.map((item) => item.value)).toEqual(['newer', 'tie-second']);
  });

  it('sorts a large-ish set deterministically (50 ids)', () => {
    const ids = Array.from({ length: 50 }, (_, index) => `id-${String(index).padStart(2, '0')}`);
    const local = ids
      .filter((_, index) => index % 2 === 0)
      .map((id) => record(id, '2026-12-06T10:00:00Z'));
    const remote = ids
      .filter((_, index) => index % 2 === 1)
      .reverse()
      .map((id) => record(id, '2026-12-06T10:00:00Z'));

    const merged = mergeRecords(local, remote);

    expect(merged).toHaveLength(50);
    expect(merged.map((item) => item.id)).toEqual(ids);
    expect(new Set(merged.map((item) => item.id)).size).toBe(50);
  });

  it('preserves extra fields verbatim', () => {
    const local: TestRecord = {
      ...record('a', '2026-12-06T10:00:00Z'),
      note: '<img src=x onerror=alert(1)>',
    };
    const remote: TestRecord = {
      ...record('a', '2026-12-06T09:00:00Z'),
      note: 'remote',
    };

    const merged = mergeRecords([local], [remote]);

    expect(merged).toEqual([local]);
    expect(merged[0]?.note).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('mergeRecords immutability and purity', () => {
  it('does not mutate deep-frozen input arrays or records and returns a new array', () => {
    const local = deepFreeze([
      record('b', '2026-12-06T10:00:00Z', null, 'local-b'),
      record('a', '2026-12-06T09:00:00Z', null, 'local-a'),
    ]);
    const remote = deepFreeze([record('b', '2026-12-06T11:00:00Z', null, 'remote-b')]);
    const localSnapshot = JSON.stringify(local);
    const remoteSnapshot = JSON.stringify(remote);

    const merged = mergeRecords(local, remote);

    expect(merged).not.toBe(local);
    expect(merged).not.toBe(remote);
    expect(JSON.stringify(local)).toBe(localSnapshot);
    expect(JSON.stringify(remote)).toBe(remoteSnapshot);
    expect(merged.map((item) => [item.id, item.value])).toEqual([
      ['a', 'local-a'],
      ['b', 'remote-b'],
    ]);
  });

  it('is deterministic and does not depend on hidden state', () => {
    const local = [record('b', '2026-12-06T10:00:00Z', null, 'l-b')];
    const remote = [record('b', '2026-12-06T10:00:00Z', '2026-12-06T10:00:00Z', 'r-b')];

    const first = mergeRecords(local, remote);
    const second = mergeRecords(local, remote);

    expect(second).toEqual(first);
    expect(second[0]).toBe(first[0]);
  });
});

describe('mergeRecords instant comparison', () => {
  it('compares updatedAt as an instant, not as a string', () => {
    const local = record('a', '2026-12-06T10:00:00Z', null, 'local-10z');
    const remote = record('a', '2026-12-06T11:00:00+02:00', null, 'remote-09z');

    expect(mergeRecords([local], [remote])[0]).toBe(local);
    expect(mergeRecords([remote], [local])[0]).toBe(local);
  });

  it('handles fractional seconds and negative offsets as instants', () => {
    const earlier = record('a', '2026-12-06T09:00:00.250Z', null, 'fraction-earlier');
    const later = record('a', '2026-12-06T04:00:00.500-05:00', null, 'offset-later');

    expect(mergeRecords([earlier], [later])[0]).toBe(later);
    expect(mergeRecords([later], [earlier])[0]).toBe(later);
  });
});

describe('mergeRecords invalid input', () => {
  it.each(['', 'not-a-date', '2026-12-06'])(
    'throws RangeError naming the record id for unparseable updatedAt %j',
    (badTimestamp) => {
      const badLocal = record('bad-local-id', badTimestamp);
      const goodRemote = record('good-remote-id', '2026-12-06T10:00:00Z');

      expect(() => mergeRecords([badLocal], [goodRemote])).toThrowError(RangeError);
      expect(() => mergeRecords([badLocal], [goodRemote])).toThrowError(/bad-local-id/);
    },
  );

  it.each([
    '2026-02-30T10:00:00Z',
    '2026-13-01T00:00:00Z',
    '2026-12-06T24:00:00Z',
    '2026-12-06T10:61:00Z',
    '2026-12-06T10:00:00z',
    '2026-12-06T10:00:00+0200',
    '2026-12-06T10:00:00+25:00',
  ])('rejects impossible or malformed instants %j', (badTimestamp) => {
    const badRemote = record('bad-remote-id', badTimestamp);

    expect(() => mergeRecords([], [badRemote])).toThrowError(RangeError);
    expect(() => mergeRecords([], [badRemote])).toThrowError(/bad-remote-id/);
  });

  it('throws even when the invalid record would not win, never returning a partial result', () => {
    const valid = record('a', '2026-12-06T10:00:00Z');
    const invalid = record('a', 'not-a-date');

    expect(() => mergeRecords([valid], [invalid])).toThrowError(/record "a"/);
  });
});

describe('mergeRecords security properties', () => {
  it('copies opaque strings verbatim without interpreting them', () => {
    const htmlLocal = record('a', '2026-12-06T10:00:00Z', null, '<script>alert(1)</script>');
    const htmlRemote = record('b', '2026-12-06T10:00:00Z', null, '"><img src=x onerror=1>');
    const controlLocal = record('c', '2026-12-06T10:00:00Z', null, 'a\u0000b');

    const merged = mergeRecords([htmlLocal, controlLocal], [htmlRemote]);

    expect(merged.map((item) => item.value)).toEqual([
      '<script>alert(1)</script>',
      '"><img src=x onerror=1>',
      'a\u0000b',
    ]);
  });
});

describe('mergeRecords invariants across a deterministic matrix', () => {
  const instants = ['2026-12-06T10:00:00Z', '2026-12-06T11:00:00Z'];
  const tombstones = [null, '2026-12-06T11:00:00Z'];

  it('always yields unique sorted ids drawn from the inputs, with no ties left ambiguous', () => {
    for (const localInstant of instants) {
      for (const remoteInstant of instants) {
        for (const localDeletedAt of tombstones) {
          for (const remoteDeletedAt of tombstones) {
            const local = deepFreeze([
              record('b', localInstant, localDeletedAt, 'local-b'),
              record('a', localInstant, localDeletedAt, 'local-a'),
            ]);
            const remote = deepFreeze([
              record('a', remoteInstant, remoteDeletedAt, 'remote-a'),
              record('c', remoteInstant, remoteDeletedAt, 'remote-c'),
            ]);

            const merged = mergeRecords(local, remote);
            const ids = merged.map((item) => item.id);

            expect(ids).toEqual(['a', 'b', 'c']);
            expect(new Set(ids).size).toBe(3);
            expect(ids).toEqual([...ids].sort((left, right) => (left < right ? -1 : 1)));
          }
        }
      }
    }
  });
});
