/**
 * F10 — seeded property tests for `mergeRecords` (REQ-F10-6, AC-F10-1..AC-F10-6).
 *
 * 10,000 deterministic cases (fixed seed, no clock) compare `mergeRecords`
 * against the independent oracle in `f10-fixtures.ts`, plus the invariants the
 * card states directly: union by id, tombstones never dropped/resurrected,
 * sorted output, no input mutation.
 *
 * The second half pins instant-grammar compatibility with the shared
 * `isoDateTimeSchema` (F01): the card's risk note says callers validate records
 * with the shared zod schemas before merging, so every instant that schema
 * accepts must merge and order correctly here.
 */
import { describe, expect, it } from 'vitest';

import { mergeRecords } from '../../../packages/storage/src/merge';
import { isoDateTimeSchema } from '../../../packages/shared/src/primitives';
import {
  buildTokenPool,
  createRng,
  deepFreeze,
  ID_ALPHABET,
  oracleIsTombstone,
  oracleMerge,
  pick,
  snapshot,
  type TestRecord,
} from './f10-fixtures';

const CASE_COUNT = 10_000;

const IDS = [...ID_ALPHABET, 'R1', 'R2', 'R3', 'R4', 'deleted-only', 'shared'];

const PAYLOAD_POOL = [
  '<script>alert(1)</script>',
  '\u0000\u001f control',
  'plain note',
  'emoji 🏃',
  '{{7*7}}',
] as const;

function buildCase(
  rng: () => number,
  tokens: Array<{ text: string; ms: number }>,
): { local: TestRecord[]; remote: TestRecord[] } {
  const buildSide = (min: number, max: number): TestRecord[] => {
    const length = min + Math.floor(rng() * (max - min + 1));
    const records: TestRecord[] = [];

    for (let index = 0; index < length; index += 1) {
      const id = pick(IDS, rng);
      const token = pick(tokens, rng);
      const isTombstone = rng() < 0.3;

      records.push({
        id,
        updatedAt: token.text,
        deletedAt: isTombstone ? token.text : null,
        schemaVersion: 1,
        createdAt: '2026-01-01T00:00:00Z',
        note: pick(PAYLOAD_POOL, rng),
        payload: rng() < 0.5 ? { nested: { flag: rng() < 0.5 } } : undefined,
      });
    }

    return records;
  };

  return { local: buildSide(0, 4), remote: buildSide(0, 4) };
}

describe('REQ-F10-6 — 10,000 seeded property cases match the card oracle', () => {
  it('matches the oracle, keeps the union, never resurrects, stays sorted and never mutates', () => {
    const rng = createRng(0x5f10_a11ce);
    const tokens = buildTokenPool(60);
    const instantMs = new Map(tokens.map((token) => [token.text, token.ms]));

    for (let caseIndex = 0; caseIndex < CASE_COUNT; caseIndex += 1) {
      const { local, remote } = buildCase(rng, tokens);
      const expected = oracleMerge(local, remote);

      const localBefore = snapshot(local);
      const remoteBefore = snapshot(remote);

      const merged = mergeRecords(local, remote);

      // 1. Union by id: no duplicate, no dropped id.
      const mergedIds = merged.map((record) => record.id);
      const unionIds = [
        ...new Set([...local.map((record) => record.id), ...remote.map((record) => record.id)]),
      ];

      expect(mergedIds.slice().sort(), `case ${caseIndex} ids`).toEqual(unionIds.slice().sort());
      expect(new Set(mergedIds).size, `case ${caseIndex} unique ids`).toBe(mergedIds.length);

      // 2. Sorted ascending by code unit.
      expect(mergedIds, `case ${caseIndex} sorted`).toEqual(mergedIds.slice().sort());

      // 3. Exact match with the independent oracle (conflicts, tombstones, ties,
      //    within-input duplicates).
      expect(merged, `case ${caseIndex} oracle`).toEqual(expected);

      // 4. No tombstone silently dropped / no resurrection against a side
      //    winner. Within one input the card's duplicate rule (later element on
      //    a tie) applies first, so the cross-side tombstone rule is checked
      //    against each side's collapsed winner.
      const localSide = new Map(oracleMerge(local, []).map((record) => [record.id, record]));
      const remoteSide = new Map(oracleMerge(remote, []).map((record) => [record.id, record]));
      for (const record of merged) {
        const candidates = [...local, ...remote].filter((input) => input.id === record.id);
        const latestMs = Math.max(
          ...candidates.map((input) => instantMs.get(input.updatedAt) as number),
        );
        const recordMs = instantMs.get(record.updatedAt) as number;

        expect(recordMs, `case ${caseIndex} latest ${record.id}`).toBe(latestMs);

        if (oracleIsTombstone(record)) {
          expect(record.deletedAt, `case ${caseIndex} tombstone ${record.id}`).not.toBeNull();
        } else {
          for (const sideWinner of [localSide.get(record.id), remoteSide.get(record.id)]) {
            if (sideWinner !== undefined && oracleIsTombstone(sideWinner)) {
              // A live winner must be strictly later than a tombstone side
              // winner: an equal instant would have handed the id to the tombstone.
              expect(
                recordMs > (instantMs.get(sideWinner.updatedAt) as number),
                `case ${caseIndex} resurrection ${record.id}`,
              ).toBe(true);
            }
          }
        }
      }

      // 5. Neither input array nor its records changed.
      expect(snapshot(local), `case ${caseIndex} local mutation`).toBe(localBefore);
      expect(snapshot(remote), `case ${caseIndex} remote mutation`).toBe(remoteBefore);
    }
  });

  it('is deterministic: the same inputs produce the same output twice', () => {
    const rng = createRng(0x1234_5678);
    const tokens = buildTokenPool(20);

    for (let caseIndex = 0; caseIndex < 500; caseIndex += 1) {
      const { local, remote } = buildCase(rng, tokens);
      const first = mergeRecords(local, remote);
      const second = mergeRecords(local, remote);
      const reversed = mergeRecords(remote, local);

      expect(second, `case ${caseIndex} repeat`).toEqual(first);
      expect(reversed.map((record) => record.id)).toEqual(first.map((record) => record.id));
    }
  });

  it('survives deep-frozen inputs across 500 seeded cases', () => {
    const rng = createRng(0x0f10_5eed);
    const tokens = buildTokenPool(20);

    for (let caseIndex = 0; caseIndex < 500; caseIndex += 1) {
      const { local, remote } = buildCase(rng, tokens);
      const expected = oracleMerge(local, remote);
      const merged = mergeRecords(deepFreeze(local), deepFreeze(remote));

      expect(merged, `case ${caseIndex} frozen`).toEqual(expected);
    }
  });

  it('collapses a large one-sided input set (500 ids) into a sorted unique array', () => {
    const local: TestRecord[] = [];
    for (let index = 0; index < 500; index += 1) {
      local.push({
        id: `id-${String(index).padStart(4, '0')}`,
        updatedAt: '2026-12-06T10:00:00Z',
        deletedAt: index % 5 === 0 ? '2026-12-06T10:00:00Z' : null,
      });
    }
    const remote: TestRecord[] = local
      .filter((_, index) => index % 2 === 0)
      .map((record) => ({ ...record, updatedAt: '2026-12-06T09:00:00Z' }));

    const merged = mergeRecords(local.slice().reverse(), remote);

    expect(merged).toHaveLength(500);
    expect(merged.map((record) => record.id)).toEqual(local.map((record) => record.id));
    expect(merged.filter((record) => record.deletedAt !== null)).toHaveLength(100);
  });
});

describe('REQ-F10-6 rule 3/8 — instant grammar compatible with the shared isoDateTimeSchema', () => {
  /** Distinct second-aligned UTC instants accepted by the F01 schema. */
  function buildInstants(): string[] {
    const instants: string[] = [];
    const start = Date.UTC(2026, 0, 31, 23, 30, 0);

    for (let index = 0; index < 120; index += 1) {
      const ms = start + index * 1000;
      const iso = new Date(ms).toISOString();
      const fraction = ['', '.0', '.000', '.500', '.123456789'][index % 5];
      instants.push(
        fraction === '' ? iso.replace('.000Z', 'Z') : `${iso.slice(0, 19)}${fraction}Z`,
      );
    }

    // A deterministic spread over the calendar, including leap-day and year ends.
    instants.push(
      '2028-02-29T12:00:00Z',
      '2026-12-31T23:59:59Z',
      '2027-01-01T00:00:00Z',
      '2026-03-01T00:00:00.001Z',
      '2024-02-29T23:59:59.999Z',
      '2026-12-06T10:00:00Z',
      '2026-12-06T11:00:00+02:00'.replace('+02:00', 'Z'),
    );

    return instants;
  }

  it('accepts every instant the shared isoDateTimeSchema accepts and orders them chronologically', () => {
    const instants = buildInstants();
    const sorted = instants
      .map((text) => ({ text, ms: Date.parse(text) }))
      .filter((entry) => Number.isFinite(entry.ms))
      .sort((left, right) => left.ms - right.ms);

    expect(sorted.length).toBeGreaterThan(100);

    for (const entry of sorted) {
      expect(
        isoDateTimeSchema.safeParse(entry.text).success,
        `fixture ${entry.text} must be a valid F01 instant`,
      ).toBe(true);
    }

    for (let index = 0; index < sorted.length; index += 1) {
      const current = sorted[index];

      // One-sided records never throw and are preserved.
      const single = mergeRecords([], [{ id: 'X', updatedAt: current.text, deletedAt: null }]);
      expect(single).toEqual([{ id: 'X', updatedAt: current.text, deletedAt: null }]);

      const next = sorted[index + 1];
      if (next === undefined || next.ms === current.ms) {
        continue;
      }

      const earlier = { id: 'X', updatedAt: current.text, deletedAt: null };
      const later = { id: 'X', updatedAt: next.text, deletedAt: null };

      expect(
        mergeRecords([later], [earlier]),
        `${later.updatedAt} must beat ${earlier.updatedAt} as the local winner`,
      ).toEqual([later]);
      expect(
        mergeRecords([earlier], [later]),
        `${later.updatedAt} must beat ${earlier.updatedAt} as the remote winner`,
      ).toEqual([later]);
    }
  });

  it("accepts the card's two example instants and resolves them to the first", () => {
    const first = { id: 'X', updatedAt: '2026-12-06T10:00:00Z', deletedAt: null };
    const second = { id: 'X', updatedAt: '2026-12-06T11:00:00+02:00', deletedAt: null };

    expect(isoDateTimeSchema.safeParse(first.updatedAt).success).toBe(true);
    expect(mergeRecords([first], [second])).toEqual([first]);
    expect(mergeRecords([second], [first])).toEqual([first]);
  });
});
