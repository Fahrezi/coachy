import { describe, expect, it } from 'vitest';

import { z } from 'zod';

import { ActivityDraftError, activityDraftSchema, parseActivityDraft } from './types';
import type { ActivityDraft, ActivityDraftIssue } from './types';

const START = '2026-03-01T06:15:00.000Z';
const DIGEST = 'a'.repeat(64);

function validDraft(overrides: Partial<ActivityDraft> = {}): ActivityDraft {
  return {
    source: 'manual',
    startTime: START,
    distanceM: 10_000,
    movingTimeS: 3_000,
    elapsedTimeS: 3_120,
    avgHr: 148,
    maxHr: 171,
    cadence: 176,
    elevationGainM: 84,
    rpe: 6,
    painFlag: false,
    note: 'Easy aerobic run',
    laps: [{ index: 1, distanceM: 1_000, durationS: 300, avgHr: 146 }],
    fileSha256: DIGEST,
    plannedSessionId: null,
    ...overrides,
  };
}

function issuesOf(input: unknown): readonly ActivityDraftIssue[] {
  try {
    parseActivityDraft(input);
  } catch (error) {
    if (error instanceof ActivityDraftError) {
      return error.issues;
    }
    throw error;
  }
  throw new Error('expected the draft to be rejected');
}

describe('activityDraftSchema', () => {
  it('parses a complete valid draft unchanged', () => {
    const draft = validDraft();

    const parsed = parseActivityDraft(draft);

    expect(parsed).toStrictEqual(draft);
    expect(activityDraftSchema.safeParse(draft).success).toBe(true);
  });

  it('accepts a manual draft with every optional measurement absent', () => {
    const draft = validDraft({
      source: 'manual',
      elapsedTimeS: null,
      avgHr: null,
      maxHr: null,
      cadence: null,
      elevationGainM: null,
      rpe: null,
      note: null,
      laps: [],
      fileSha256: null,
      plannedSessionId: null,
    });

    expect(parseActivityDraft(draft)).toStrictEqual(draft);
  });

  it('rejects each missing required field on its own path', () => {
    const required = [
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
    ] as const;

    for (const field of required) {
      const partial: Record<string, unknown> = { ...validDraft() };
      delete partial[field];

      const issues = issuesOf(partial);

      expect(issues.map((issue) => issue.path)).toStrictEqual([field]);
    }
  });

  it('rejects wrong field types without echoing the value', () => {
    const issues = issuesOf(validDraft({ distanceM: '10000' as unknown as number }));

    expect(issues.map((issue) => issue.path)).toStrictEqual(['distanceM']);
    expect(issues[0]?.message).not.toContain('10000');
  });

  it('rejects unknown keys on that key path, with a bounded, value-free message', () => {
    const issues = issuesOf({ ...validDraft(), 'https://evil.example/x': 'pasted' });

    expect(issues).toStrictEqual([
      { path: 'https://evil.example/x', message: 'Unrecognized field' },
    ]);
    expect(issues[0]?.message).not.toContain('https://');

    const result = activityDraftSchema.safeParse({ ...validDraft(), stravaId: '12345' });
    expect(result.success).toBe(false);
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path)).toStrictEqual([
      ['stravaId'],
    ]);
  });

  it('rejects out-of-range measurements instead of clamping them', () => {
    const outOfRange: Partial<ActivityDraft>[] = [
      { distanceM: 0 },
      { distanceM: 500_001 },
      { movingTimeS: -1 },
      { elapsedTimeS: 604_801 },
      { avgHr: 300 },
      { maxHr: 24 },
      { cadence: 301 },
      { elevationGainM: 10_001 },
      { rpe: 0 },
      { rpe: 11 },
      { startTime: '2026-03-01T06:15:00+07:00' },
      { source: 'strava' as ActivityDraft['source'] },
      { fileSha256: 'A'.repeat(64) },
      { plannedSessionId: 'not-a-ulid' },
      { laps: [{ index: 0, distanceM: 1_000, durationS: 300, avgHr: 150 }] },
    ];

    for (const override of outOfRange) {
      expect(issuesOf(validDraft(override)).length).toBeGreaterThan(0);
    }
  });

  it('bounds the note at 200 characters and never repeats it in the error', () => {
    expect(parseActivityDraft(validDraft({ note: 'n'.repeat(200) })).note).toHaveLength(200);

    const tooLong = `${'p'.repeat(200)}https://evil.example/secret`;
    const issues = issuesOf(validDraft({ note: tooLong }));

    expect(issues.map((issue) => issue.path)).toStrictEqual(['note']);
    const [issue] = issues;
    expect(issue).toBeDefined();
    expect(issue?.message.length).toBeLessThanOrEqual(120);
    expect(issue?.message).not.toContain('https://');
    expect(issue?.message).not.toContain('ppp');
  });

  it('keeps script text and control characters as data', () => {
    const draft = validDraft({ note: '<script>alert(1)</script>\u0000\u001f done' });

    const parsed = parseActivityDraft(draft);

    expect(parsed.note).toBe('<script>alert(1)</script> done');
  });

  it('reports issues as path + message only, with a bounded error message', () => {
    const error = (() => {
      try {
        parseActivityDraft(validDraft({ distanceM: 0, avgHr: 300 }));
      } catch (caught) {
        return caught;
      }
      throw new Error('expected a rejection');
    })();

    expect(error).toBeInstanceOf(ActivityDraftError);
    const draftError = error as ActivityDraftError;

    expect(draftError.issues.length).toBe(2);
    for (const issue of draftError.issues) {
      expect(Object.keys(issue).sort()).toStrictEqual(['message', 'path']);
    }
    expect(draftError.message.length).toBeLessThanOrEqual(200);
    expect(draftError.name).toBe('ActivityDraftError');
  });
});

describe('activityDraftSchema typing', () => {
  it('stays a zod schema for read-only inspection', () => {
    expect(activityDraftSchema).toBeInstanceOf(z.ZodType);
  });
});
