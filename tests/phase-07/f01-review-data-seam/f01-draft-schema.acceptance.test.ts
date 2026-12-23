/**
 * F01 — the draft record and its web-local schema (AC-F01-3; REQ-F01-3; DR-86).
 *
 * Contract under test:
 * - `draftTargetKey(kind, plannedSessionId)` produces the contracted grammar
 *   `run:<ulid>` | `run:adhoc` | `strength:<ulid>` | `strength:adhoc`, so one
 *   draft exists per target and never one per field;
 * - the `drafts` row is a strict zod object: ULID envelope (`schemaVersion: 1`,
 *   `createdAt`, `updatedAt`, `deletedAt: null`) plus `targetKey`, `kind` and a
 *   sanitized partial form (enum ids and numeric ranges only);
 * - a `note` is untrusted text: control characters are stripped and never more
 *   than 200 characters reach a stored draft (DR-86, AGENTS);
 * - a malformed row **fails closed**: the schema reports failure and never throws,
 *   so the restore path can hand back `null` instead of crashing a screen;
 *   nothing is logged.
 *
 * The schema is resolved through the fixtures' loader because the card fixes the
 * module (`reviews/draft.ts`) and the record (`ReviewDraft`), not the constant's
 * name.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stripControlChars } from '@coach/shared';

import { draftTargetKey } from '../../../apps/web/src/reviews/draft';
import {
  CONTROL_CHAR_NOTE,
  RUN_TODAY_ID,
  STRENGTH_YESTERDAY_ID,
  ULID_PATTERN,
  XSS_NOTES,
  captureSyncThrow,
  loadDraftParser,
  loadDraftSchema,
  makeDraftRow,
  type DraftSchema,
} from './f01-fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Every string inside a parsed draft, wherever the form nests its fields. */
function collectStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string') {
    found.push(value);
    return found;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, found);
    }
    return found;
  }

  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) {
      collectStrings(item, found);
    }
  }

  return found;
}

/**
 * The control characters the shared text rule strips (tab and newline survive).
 *
 * Written as an explicit code-point predicate rather than a control-character
 * literal in a regular expression, which `no-control-regex` rejects (DR-89 B).
 * The covered set is unchanged: C0 except `\t` (0x09) and `\n` (0x0a), plus
 * DEL and the C1 block (0x7f-0x9f).
 */
function isStrippedControlCharacter(codePoint: number): boolean {
  return (
    (codePoint >= 0x00 && codePoint <= 0x08) ||
    codePoint === 0x0b ||
    codePoint === 0x0c ||
    (codePoint >= 0x0e && codePoint <= 0x1f) ||
    (codePoint >= 0x7f && codePoint <= 0x9f)
  );
}

/** The first stripped control character in `text`, or `null` when the text is clean. */
function findControlCharacter(text: string): string | null {
  for (const character of text) {
    if (isStrippedControlCharacter(character.codePointAt(0) ?? 0)) {
      return character;
    }
  }

  return null;
}

/** Longest note the record may carry (Review §2.1/§5, DR-86). */
const MAX_NOTE_LENGTH = 200;

async function schema(): Promise<DraftSchema> {
  return loadDraftSchema();
}

describe('AC-F01-3 — the draft target grammar', () => {
  it('names a run and a strength target for a session and for an ad-hoc entry', () => {
    expect(draftTargetKey('run', RUN_TODAY_ID)).toBe(`run:${RUN_TODAY_ID}`);
    expect(draftTargetKey('run', null)).toBe('run:adhoc');
    expect(draftTargetKey('strength', STRENGTH_YESTERDAY_ID)).toBe(
      `strength:${STRENGTH_YESTERDAY_ID}`,
    );
    expect(draftTargetKey('strength', null)).toBe('strength:adhoc');
  });

  it('gives two drafts of one session one target, and one draft per kind, not per field', () => {
    const first = draftTargetKey('run', RUN_TODAY_ID);
    const second = draftTargetKey('run', RUN_TODAY_ID);
    const strength = draftTargetKey('strength', RUN_TODAY_ID);
    const other = draftTargetKey('run', STRENGTH_YESTERDAY_ID);

    expect(second).toBe(first);
    expect(new Set([first, strength, other]).size).toBe(3);
    expect(first.startsWith('run:')).toBe(true);
    expect(strength.startsWith('strength:')).toBe(true);
    // The session id is carried verbatim (a ULID, never a composite of fields).
    expect(first.slice('run:'.length)).toMatch(ULID_PATTERN);
    expect(other.slice('run:'.length)).toMatch(ULID_PATTERN);
  });
});

describe('AC-F01-3 — the draft row schema', () => {
  it('accepts a run draft and a strength draft and keeps the envelope', async () => {
    const draft = await schema();

    const runRow = makeDraftRow({
      targetKey: `run:${RUN_TODAY_ID}`,
      kind: 'run',
      form: { feltStrength: 3, rpe: 6 } as never,
    });
    const runResult = draft.safeParse(runRow);
    expect(runResult.success, JSON.stringify(runResult.error)).toBe(true);
    const parsedRun = runResult.data as Record<string, unknown>;
    expect(parsedRun.id).toBe(runRow.id);
    expect(parsedRun.schemaVersion).toBe(1);
    expect(parsedRun.targetKey).toBe(runRow.targetKey);
    expect(parsedRun.kind).toBe('run');
    expect(parsedRun.deletedAt).toBeNull();

    const strengthRow = makeDraftRow({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FD4',
      targetKey: 'strength:adhoc',
      kind: 'strength',
      form: {} as never,
    });
    const strengthResult = draft.safeParse(strengthRow);
    expect(strengthResult.success, JSON.stringify(strengthResult.error)).toBe(true);
    expect((strengthResult.data as Record<string, unknown>).targetKey).toBe('strength:adhoc');
  });

  it('strips control characters from a note and keeps the visible text', async () => {
    const draft = await schema();
    const result = draft.safeParse(makeDraftRow({ form: { note: CONTROL_CHAR_NOTE } as never }));

    expect(result.success, JSON.stringify(result.error)).toBe(true);
    const strings = collectStrings(result.data);
    expect(strings.some((text) => text.includes('abcd'))).toBe(true);
    for (const text of strings) {
      expect(
        findControlCharacter(text),
        `control character survived in ${JSON.stringify(text)}`,
      ).toBeNull();
    }
    expect(stripControlChars(CONTROL_CHAR_NOTE)).toBe('abcd');
  });

  it('never lets more than 200 characters of a note into a stored draft', async () => {
    const draft = await schema();
    const oversized = 'x'.repeat(MAX_NOTE_LENGTH * 3);
    const result = draft.safeParse(makeDraftRow({ form: { note: oversized } as never }));

    // Either the schema refuses the oversized value or it stores a bounded one; a
    // third state (a 600-character note in the drafts table) is the defect.
    if (result.success) {
      for (const text of collectStrings(result.data)) {
        expect(text.length, 'a stored draft carried an unbounded note').toBeLessThanOrEqual(
          MAX_NOTE_LENGTH,
        );
      }
    } else {
      expect(result.success).toBe(false);
    }
  });

  it('keeps a script payload in a note as text, without escaping or evaluating it', async () => {
    const draft = await schema();
    const payload = XSS_NOTES[0];
    const result = draft.safeParse(makeDraftRow({ form: { note: payload } as never }));

    expect(result.success, JSON.stringify(result.error)).toBe(true);
    expect(collectStrings(result.data)).toContain(payload);
  });

  it('refuses an unknown kind, a malformed target and a broken envelope', async () => {
    const draft = await schema();
    const valid = makeDraftRow();

    const malformed: readonly [string, unknown][] = [
      ['unknown kind', { ...valid, kind: 'cycle' }],
      ['missing kind', { ...valid, kind: undefined }],
      ['target without a kind prefix', { ...valid, targetKey: RUN_TODAY_ID }],
      ['target with an empty id', { ...valid, targetKey: 'run:' }],
      ['target with a non-ULID id', { ...valid, targetKey: 'run:not-a-ulid' }],
      ['unknown target prefix', { ...valid, targetKey: `rower:${RUN_TODAY_ID}` }],
      // A row whose `kind` disagrees with its target is two records in one.
      ['strength kind on a run target', { ...valid, kind: 'strength' }],
      ['run kind on a strength target', { ...valid, targetKey: 'strength:adhoc', kind: 'run' }],
      ['schemaVersion 2', { ...valid, schemaVersion: 2 }],
      ['non-ULID id', { ...valid, id: 'not-a-ulid' }],
      ['tombstoned envelope', { ...valid, deletedAt: '2026-12-07T05:30:00.000Z' }],
      ['missing timestamps', { ...valid, createdAt: undefined, updatedAt: undefined }],
      ['extra top-level field', { ...valid, exerciseId: 'squat' }],
    ];

    for (const [label, row] of malformed) {
      const result = draft.safeParse(row);
      expect(result.success, `expected the schema to refuse: ${label}`).toBe(false);
    }
  });

  it('fails closed on junk rows: a refusal, never a throw, never a log', async () => {
    const draft = await schema();
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const junk: readonly unknown[] = [
      null,
      undefined,
      {},
      [],
      'draft',
      42,
      { id: '01ARZ3NDEKTSV4RRFFQ69G5FD5' },
      { ...makeDraftRow(), form: 'not-an-object' },
      { ...makeDraftRow(), form: { rpe: 99 } },
      { ...makeDraftRow(), form: { feltStrength: 0 } },
      { ...makeDraftRow(), form: { challenges: ['not-a-challenge'] } },
    ];

    for (const row of junk) {
      let result: { success: boolean } | undefined;
      expect(
        captureSyncThrow(() => {
          result = draft.safeParse(row);
        }),
        `safeParse threw on ${JSON.stringify(row)}`,
      ).toBeUndefined();
      expect(result?.success, `expected a refusal for ${JSON.stringify(row)}`).toBe(false);
    }

    expect(
      spies.flatMap((spy) => spy.mock.calls),
      'no draft content in logs',
    ).toEqual([]);
  });

  it('restores a valid row and hands back `null` for a malformed one (no crash)', async () => {
    const parse = await loadDraftParser();

    const row = makeDraftRow({ targetKey: `run:${RUN_TODAY_ID}`, kind: 'run' });
    const restored = parse(row);
    expect(restored, 'a valid draft row must be restorable').not.toBeNull();
    expect(restored?.id).toBe(row.id);
    expect(restored?.targetKey).toBe(row.targetKey);
    expect(restored?.kind).toBe('run');

    const junk: readonly unknown[] = [
      null,
      undefined,
      {},
      [],
      'draft',
      42,
      { ...row, schemaVersion: 2 },
      { ...row, id: 'not-a-ulid' },
      { ...row, kind: 'cycle' },
      { ...row, targetKey: 'run:' },
      { ...row, form: 'not-an-object' },
    ];

    for (const candidate of junk) {
      expect(
        captureSyncThrow(() => parse(candidate)),
        `the restore path threw on ${JSON.stringify(candidate)}`,
      ).toBeUndefined();
      expect(parse(candidate), `expected null for ${JSON.stringify(candidate)}`).toBeNull();
    }
  });
});
