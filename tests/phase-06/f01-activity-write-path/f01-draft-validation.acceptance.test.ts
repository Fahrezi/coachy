/**
 * F01 — draft validation (AC-F01-1, AC-F01-3; REQ-F01-1, REQ-F01-2).
 *
 * Contract under test (card §Requirements + §Interface Contract):
 * - `activityDraftSchema` describes the seven build-plan fields plus the
 *   file-derived measurements, `source`, `laps`, `fileSha256` and
 *   `plannedSessionId`, and a complete valid draft round-trips unchanged.
 * - Validation is fail-closed: every omitted or wrongly-typed field is rejected
 *   with its own field path.
 * - Out-of-range values (distance 0, HR 300, a 201-character note, an unknown
 *   key, a non-canonical digest, an unknown source) are rejected.
 * - `ActivityDraftError` carries `issues` as `{ path, message }[]` **only** —
 *   never field values — and a bounded message (REQ-F01-1, DR-75 item 11).
 *
 * Interpretation note (recorded in the test report): the card names the schema
 * and the error class but no wrapper function, so rejections are observed
 * through `activityDraftSchema.safeParse` / `.parse`. The schema is looked up in
 * `types.ts` first and `schema.ts` second (the card allows the split).
 */
import { beforeEach, describe, expect, it } from 'vitest';

import type { ActivityDraft } from '../../../apps/web/src/import/types';
import {
  diagnose,
  IMPORT_SOURCES,
  issuesOf,
  loadDraftApi,
  makeDraft,
  makeMinimalDraft,
  rawIssuesOf,
  type DraftApi,
} from './f01-fixtures';

const REQUIRED_DRAFT_FIELDS: (keyof ActivityDraft)[] = [
  'source',
  'startTime',
  'distanceM',
  'movingTimeS',
  'elapsedTimeS',
  'avgHr',
  'maxHr',
  'cadence',
  'elevationGainM',
  'rpe',
  'painFlag',
  'note',
  'laps',
  'fileSha256',
  'plannedSessionId',
];

const WRONG_TYPES: { field: keyof ActivityDraft; value: unknown }[] = [
  { field: 'source', value: 42 },
  { field: 'startTime', value: 1_766_000_000_000 },
  { field: 'distanceM', value: '10000' },
  { field: 'movingTimeS', value: '3000' },
  { field: 'elapsedTimeS', value: '3120' },
  { field: 'avgHr', value: '148' },
  { field: 'maxHr', value: '172' },
  { field: 'cadence', value: '178' },
  { field: 'elevationGainM', value: '120' },
  { field: 'rpe', value: '6' },
  { field: 'painFlag', value: 'no' },
  { field: 'note', value: 42 },
  { field: 'laps', value: 'none' },
  { field: 'fileSha256', value: 5 },
  { field: 'plannedSessionId', value: 7 },
];

const OUT_OF_RANGE: { label: string; field: keyof ActivityDraft; value: unknown }[] = [
  { label: 'a zero distance', field: 'distanceM', value: 0 },
  { label: 'a negative distance', field: 'distanceM', value: -1 },
  { label: 'an average heart rate of 300', field: 'avgHr', value: 300 },
  { label: 'a maximum heart rate of 300', field: 'maxHr', value: 300 },
  { label: 'an average heart rate below the shared minimum', field: 'avgHr', value: 24 },
  { label: 'an RPE of 11', field: 'rpe', value: 11 },
  { label: 'an RPE of 0', field: 'rpe', value: 0 },
  { label: 'a cadence of 301', field: 'cadence', value: 301 },
  { label: 'a negative moving time', field: 'movingTimeS', value: -1 },
  { label: 'a negative elevation gain', field: 'elevationGainM', value: -1 },
  { label: 'a 201-character note', field: 'note', value: 'x'.repeat(201) },
  { label: 'an uppercase digest', field: 'fileSha256', value: 'BA'.repeat(32) },
  { label: 'a non-hexadecimal digest', field: 'fileSha256', value: 'not-a-digest' },
  {
    label: 'a planned session id that is not a ULID',
    field: 'plannedSessionId',
    value: 'session-1',
  },
  {
    label: 'a start time with a numeric offset instead of Z',
    field: 'startTime',
    value: '2026-12-06T05:30:00+07:00',
  },
];

describe('AC-F01-1 — a complete valid draft parses', () => {
  let api: DraftApi;

  beforeEach(async () => {
    api = await loadDraftApi();
  });

  it('accepts a complete draft, every import source and an all-null manual draft', () => {
    const draft = makeDraft();
    const result = api.activityDraftSchema.safeParse(draft);
    expect(result.success, `complete draft: ${diagnose(result)}`).toBe(true);
    expect(result.data).toEqual(draft);

    for (const source of IMPORT_SOURCES) {
      const sourced = api.activityDraftSchema.safeParse(makeDraft({ source }));
      expect(sourced.success, `source ${source}: ${diagnose(sourced)}`).toBe(true);
    }

    const minimal = makeMinimalDraft();
    const minimalResult = api.activityDraftSchema.safeParse(minimal);
    expect(minimalResult.success, `all-null manual draft: ${diagnose(minimalResult)}`).toBe(true);
    expect(minimalResult.data).toEqual(minimal);
  });
});

describe('AC-F01-1 — every omitted or wrongly-typed field is rejected with its path', () => {
  let api: DraftApi;

  beforeEach(async () => {
    api = await loadDraftApi();
  });

  it('rejects each omitted or wrongly-typed field and names only that field path', () => {
    for (const field of REQUIRED_DRAFT_FIELDS) {
      const draft: Record<string, unknown> = { ...makeDraft() };
      delete draft[field];

      const result = api.activityDraftSchema.safeParse(draft);
      expect(result.success, `${field} omitted: ${diagnose(result)}`).toBe(false);

      const paths = issuesOf(result.error).map((issue) => issue.path);
      expect(
        paths,
        `${field} omitted: expected path "${field}", got ${JSON.stringify(paths)}`,
      ).toContain(field);
    }

    for (const { field, value } of WRONG_TYPES) {
      const draft: Record<string, unknown> = { ...makeDraft(), [field]: value };

      const result = api.activityDraftSchema.safeParse(draft);
      expect(result.success, `${field}=${String(value)}: ${diagnose(result)}`).toBe(false);

      const paths = issuesOf(result.error).map((issue) => issue.path);
      expect(
        paths,
        `${field}=${String(value)}: expected path "${field}", got ${JSON.stringify(paths)}`,
      ).toContain(field);
    }
  });
});

describe('AC-F01-3 — out-of-range values and unknown keys fail closed', () => {
  let api: DraftApi;

  beforeEach(async () => {
    api = await loadDraftApi();
  });

  it('rejects every out-of-range value and an unknown key', () => {
    for (const { label, field, value } of OUT_OF_RANGE) {
      const draft: Record<string, unknown> = { ...makeDraft(), [field]: value };

      const result = api.activityDraftSchema.safeParse(draft);
      expect(result.success, `${label} (${field}): ${diagnose(result)}`).toBe(false);
    }

    // Phase 6 implements no Strava source (plan §Scope Out): `strava` is not an ImportSource.
    const strava = api.activityDraftSchema.safeParse({ ...makeDraft(), source: 'strava' });
    expect(strava.success, `source strava: ${diagnose(strava)}`).toBe(false);

    // The object is strict: an unknown key is a rejection, not a silent passthrough.
    const unknownKey = api.activityDraftSchema.safeParse({ ...makeDraft(), stravaId: '12345' });
    expect(unknownKey.success, `unknown key: ${diagnose(unknownKey)}`).toBe(false);
    expect(issuesOf(unknownKey.error).map((issue) => issue.path)).toContain('stravaId');

    // A hostile key name is untrusted text too: it is reported on its own bounded
    // path and never echoed inside a message (DR-75 item 11, AGENTS untrusted text).
    const hostileKey = `https://evil.example/${'k'.repeat(120)}`;
    const hostile = api.activityDraftSchema.safeParse({ ...makeDraft(), [hostileKey]: 'x' });
    expect(hostile.success, `hostile key: ${diagnose(hostile)}`).toBe(false);

    const hostileIssues = issuesOf(hostile.error);
    expect(hostileIssues.length, 'one issue per unknown key').toBeGreaterThan(0);
    for (const issue of hostileIssues) {
      expect(issue.path.length, 'the reported path stays bounded').toBeLessThanOrEqual(80);
      expect(issue.message).not.toContain('https://');
      expect(issue.message).not.toContain('kkkk');
    }
  });
});

describe('AC-F01-3 — the error surface is bounded and never echoes a value', () => {
  let api: DraftApi;

  beforeEach(async () => {
    api = await loadDraftApi();
  });

  it('carries only path+message issues, a bounded message and no field value or URL', () => {
    const longNote = 'z'.repeat(201);
    const draft: Record<string, unknown> = {
      ...makeDraft({ note: longNote, avgHr: 300 }),
      startTime: '2026-12-06T05:30:00+07:00',
    };

    let thrown: unknown;
    try {
      api.activityDraftSchema.parse(draft);
    } catch (error) {
      thrown = error;
    }

    expect(thrown, 'an invalid draft must throw instead of returning a value').toBeInstanceOf(
      Error,
    );
    expect(thrown, 'REQ-F01-1: the draft validation error is ActivityDraftError').toBeInstanceOf(
      api.ActivityDraftError,
    );

    const raw = rawIssuesOf(thrown);
    expect(raw.length, 'expected at least one issue').toBeGreaterThan(0);

    for (const issue of raw) {
      expect(Object.keys(issue as Record<string, unknown>).sort()).toEqual(['message', 'path']);
    }

    for (const issue of issuesOf(thrown)) {
      expect(issue.message.length).toBeLessThanOrEqual(200);
      // Never the offending value, never a note fragment, never a URL.
      expect(issue.message).not.toContain('z'.repeat(20));
      expect(issue.message).not.toContain('300');
      expect(issue.message).not.toContain('https://');
      expect(issue.message).not.toContain('+07:00');
    }

    const message = (thrown as Error).message;
    expect(
      message.length,
      'DR-75 item 11: field errors are bounded at 200 characters',
    ).toBeLessThanOrEqual(200);
    expect(message).not.toContain('z'.repeat(20));
    expect(message).not.toContain('https://');
  });
});
