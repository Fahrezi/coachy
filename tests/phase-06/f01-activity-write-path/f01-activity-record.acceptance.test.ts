/**
 * F01 — the activity write path (AC-F01-2; REQ-F01-2, REQ-F01-5, REQ-F01-10).
 *
 * Contract under test:
 * - `buildActivityRecord(draft, deps)` returns a record validated by the
 *   **shared** `activitySchema`: `schemaVersion` 1, `id`/`createdAt`/`updatedAt`
 *   from `deps`, `deletedAt: null`, `localDate` from `deps`, every measurement
 *   and `laps` verbatim, `note` only up to the schema's 200 characters and
 *   `fileSha256` a lowercase 64-hex digest or `null`.
 * - The module reads no clock: the envelope values come from `deps` only.
 * - Free text stays untrusted: control characters are stripped by the shared
 *   text schema and a script payload stays inert data (AGENTS).
 * - Backfill: there is no lower date bound on the write path (roadmap row 6,
 *   DR-75 item 5) — an activity dated before the app existed is written normally.
 */
import { activitySchema } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { buildActivityRecord } from '../../../apps/web/src/import/activity';
import {
  captureSyncThrow,
  CONTROL_CHAR_NOTE,
  FIXED_ID,
  FIXED_LOCAL_DATE,
  FIXED_NOW,
  XSS_PAYLOADS,
  makeDeps,
  makeDraft,
  makeMinimalDraft,
  OTHER_SHA256,
  SHA256_ABC,
} from './f01-fixtures';

describe('AC-F01-2 — buildActivityRecord produces the exact Activity', () => {
  it('builds the contracted envelope and copies every measurement from the draft and deps', () => {
    const draft = makeDraft();
    const deps = makeDeps();

    const record = buildActivityRecord(draft, deps);

    expect(record).toEqual({
      id: FIXED_ID,
      schemaVersion: 1,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
      deletedAt: null,
      source: draft.source,
      startTime: draft.startTime,
      localDate: FIXED_LOCAL_DATE,
      distanceM: draft.distanceM,
      movingTimeS: draft.movingTimeS,
      elapsedTimeS: draft.elapsedTimeS,
      avgHr: draft.avgHr,
      maxHr: draft.maxHr,
      cadence: draft.cadence,
      elevationGainM: draft.elevationGainM,
      rpe: draft.rpe,
      painFlag: draft.painFlag,
      note: draft.note,
      laps: draft.laps,
      fileSha256: draft.fileSha256,
      plannedSessionId: draft.plannedSessionId,
    });

    expect(record.schemaVersion).toBe(1);
    expect(record.deletedAt).toBeNull();
    expect(record.localDate).toBe(deps.localDate);
    expect(record.createdAt).toBe(deps.now);
    expect(record.updatedAt).toBe(deps.now);

    // The record must be valid under the shared schema, unchanged by the parse.
    const parsed = activitySchema.parse(record);
    expect(parsed).toEqual(record);
  });

  it('copies laps verbatim (order, index, distance, duration, avgHr) and keeps an empty list', () => {
    const draft = makeDraft();
    const record = buildActivityRecord(draft, makeDeps());

    expect(record.laps).toEqual(draft.laps);
    expect(record.laps).toHaveLength(2);
    expect(record.laps.map((lap) => lap.index)).toEqual([1, 2]);

    const empty = buildActivityRecord(makeMinimalDraft(), makeDeps());
    expect(empty.laps).toEqual([]);
    expect(() => activitySchema.parse(empty)).not.toThrow();
  });

  it('omits elapsedTimeS when the draft has null and carries it when present', () => {
    const withoutElapsed = buildActivityRecord(
      makeMinimalDraft({ elapsedTimeS: null }),
      makeDeps(),
    );
    expect(withoutElapsed.elapsedTimeS ?? undefined).toBeUndefined();
    expect(() => activitySchema.parse(withoutElapsed)).not.toThrow();

    const withElapsed = buildActivityRecord(makeDraft({ elapsedTimeS: 3_120 }), makeDeps());
    expect(withElapsed.elapsedTimeS).toBe(3_120);
  });
});

describe('AC-F01-2 / AGENTS — the note is untrusted free text', () => {
  it('accepts exactly 200 characters, strips control characters and keeps markup as data', () => {
    const atLimit = 'y'.repeat(200);
    const limited = buildActivityRecord(makeDraft({ note: atLimit }), makeDeps());
    expect(limited.note).toBe(atLimit);
    expect(limited.note).toHaveLength(200);

    const stripped = buildActivityRecord(makeDraft({ note: CONTROL_CHAR_NOTE }), makeDeps());
    expect(stripped.note).toBe('abcd');

    for (const payload of XSS_PAYLOADS) {
      const record = buildActivityRecord(makeDraft({ note: payload }), makeDeps());
      expect(record.note, `${payload} must stay inert data`).toBe(payload);
      expect(JSON.parse(JSON.stringify(record)).note).toBe(payload);
      expect(() => activitySchema.parse(record)).not.toThrow();
    }

    // 201 characters fails closed instead of being truncated.
    const oversized = captureSyncThrow(() =>
      buildActivityRecord(makeDraft({ note: 'y'.repeat(201) }), makeDeps()),
    );
    expect(oversized).toBeInstanceOf(Error);
  });
});

describe('AC-F01-2 — the digest and a fail-closed write path', () => {
  it('keeps a lowercase 64-hex digest or null, rejects anything else, and accepts backfill dates', () => {
    const withDigest = buildActivityRecord(makeDraft({ fileSha256: SHA256_ABC }), makeDeps());
    expect(withDigest.fileSha256).toBe(SHA256_ABC);
    expect(withDigest.fileSha256).toMatch(/^[0-9a-f]{64}$/);

    const manual = buildActivityRecord(makeMinimalDraft({ fileSha256: null }), makeDeps());
    expect(manual.fileSha256).toBeNull();

    // Fixture sanity: the digest must carry case, otherwise `.toUpperCase()` is a
    // no-op and this negative case would assert nothing (all-zero hex regression).
    const uppercaseDigest = OTHER_SHA256.toUpperCase();
    expect(
      uppercaseDigest,
      'fixture sanity: OTHER_SHA256 must carry hex letters so an uppercase digest is really uppercase',
    ).not.toBe(OTHER_SHA256);
    expect(uppercaseDigest).toMatch(/^[0-9A-F]{64}$/);

    const uppercase = captureSyncThrow(() =>
      buildActivityRecord(makeDraft({ fileSha256: uppercaseDigest }), makeDeps()),
    );
    expect(
      uppercase,
      'an uppercase digest must be refused, not silently lowercased',
    ).toBeInstanceOf(Error);

    const shortDigest = captureSyncThrow(() =>
      buildActivityRecord(makeDraft({ fileSha256: 'abc' }), makeDeps()),
    );
    expect(shortDigest).toBeInstanceOf(Error);

    const zeroDistance = captureSyncThrow(() =>
      buildActivityRecord(makeDraft({ distanceM: 0 }), makeDeps()),
    );
    expect(zeroDistance, 'distance 0 is refused by the shared schema').toBeInstanceOf(Error);

    // Backfill: any past date is accepted; there is no lower bound on the write path.
    const backfilled = buildActivityRecord(
      makeDraft({ startTime: '1998-03-14T06:00:00.000Z', source: 'manual' }),
      makeDeps({ localDate: '1998-03-14' }),
    );
    expect(backfilled.startTime).toBe('1998-03-14T06:00:00.000Z');
    expect(backfilled.localDate).toBe('1998-03-14');
    expect(() => activitySchema.parse(backfilled)).not.toThrow();
  });
});
