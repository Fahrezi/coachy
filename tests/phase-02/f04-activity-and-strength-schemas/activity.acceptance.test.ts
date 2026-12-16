/**
 * F04 — `Activity` / `ActivityLap` acceptance tests
 * (REQ-F04-5..REQ-F04-8; AC-F04-1, AC-F04-2, AC-F04-3, AC-F04-4, AC-F04-10).
 *
 * Written from the feature card before reading the implementation. Every
 * vector is a literal from the card, `COACH_APP_BUILD_PLAN_V2.md` Phase 7 or
 * DR-18; nothing is derived from the implementation's output.
 * Imports by relative path (DR-21).
 */
import { describe, expect, it } from 'vitest';

import { activityLapSchema, activitySchema } from '../../../packages/shared/src/domain/activity';
import { recordBaseShape } from '../../../packages/shared/src/records';
import {
  ACTIVITY_KEYS,
  ENVELOPE_KEYS,
  LAP_KEYS,
  SOURCES,
  VALID_SHA256,
  VALID_ULID,
  envelope,
  expectIssueAtPath,
  expectUnrecognizedKey,
  importedActivity,
  issuesOf,
  lapAt,
  validActivity,
  validLap,
} from './f04-fixtures';

describe('AC-F04-1 — a minimal manual activity parses', () => {
  it('parses the contracted manual activity and returns it unchanged', () => {
    const input = validActivity();
    const result = activitySchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
    }
  });

  it('parses the manual activity without the optional elapsedTimeS (absent, not null)', () => {
    const input = validActivity();
    expect('elapsedTimeS' in input).toBe(false);
    const result = activitySchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect('elapsedTimeS' in result.data).toBe(false);
    }
  });

  it('parses a file-imported activity with 3 laps and every metric set', () => {
    const input = importedActivity();
    const result = activitySchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
    }
  });

  it.each(SOURCES)('accepts source %s', (source) => {
    expect(activitySchema.safeParse(validActivity({ source })).success).toBe(true);
  });

  it('exposes exactly the contracted 21-key shape (envelope + 16 activity fields)', () => {
    expect(Object.keys(activitySchema.shape).sort()).toEqual([...ACTIVITY_KEYS]);
    expect(ACTIVITY_KEYS.length).toBe(21);
  });

  it('embeds the F01 record envelope schema objects (REQ-F04-8, no re-declaration)', () => {
    const shape = activitySchema.shape as Record<string, unknown>;
    const base = recordBaseShape as Record<string, unknown>;
    for (const field of ENVELOPE_KEYS) {
      expect(shape[field], `activitySchema.shape.${field}`).toBe(base[field]);
    }
  });

  it('accepts a tombstoned activity and a linked planned session', () => {
    const input = importedActivity({
      deletedAt: '2026-12-08T00:00:00.000Z',
      plannedSessionId: VALID_ULID,
    });
    expect(activitySchema.safeParse(input).success).toBe(true);
  });

  it('accepts the elapsedTimeS boundaries 0 and 604800', () => {
    for (const elapsedTimeS of [0, 604800]) {
      expect(
        activitySchema.safeParse(validActivity({ elapsedTimeS })).success,
        `elapsedTimeS ${elapsedTimeS}`,
      ).toBe(true);
    }
  });
});

describe('AC-F04-2 — Activity rejects the contracted invalid vectors', () => {
  const ACTIVITY_REJECTIONS: Array<[string, Record<string, unknown>, string]> = [
    ["source: 'garmin'", { source: 'garmin' }, 'source'],
    ["source: 'MANUAL'", { source: 'MANUAL' }, 'source'],
    ["source: ''", { source: '' }, 'source'],
    ['source: null', { source: null }, 'source'],
    ['source: 1', { source: 1 }, 'source'],
    ['startTime +07:00', { startTime: '2026-12-06T05:30:00+07:00' }, 'startTime'],
    ['startTime +07:00 with millis', { startTime: '2026-12-06T05:30:00.000+07:00' }, 'startTime'],
    ['startTime zone-less', { startTime: '2026-12-06T05:30:00' }, 'startTime'],
    ['startTime date-only', { startTime: '2026-12-06' }, 'startTime'],
    ['startTime 2026-02-30', { startTime: '2026-02-30T05:30:00Z' }, 'startTime'],
    ['startTime 24:00:00', { startTime: '2026-12-06T24:00:00Z' }, 'startTime'],
    ['startTime lowercase z', { startTime: '2026-12-06T05:30:00z' }, 'startTime'],
    ['startTime lowercase t', { startTime: '2026-12-06t05:30:00Z' }, 'startTime'],
    ["startTime ''", { startTime: '' }, 'startTime'],
    ['startTime number', { startTime: 1796535000000 }, 'startTime'],
    ['localDate is a timestamp', { localDate: '2026-12-06T00:00:00Z' }, 'localDate'],
    ['localDate 2026-02-30', { localDate: '2026-02-30' }, 'localDate'],
    ['localDate unpadded', { localDate: '2026-12-6' }, 'localDate'],
    ['localDate compact', { localDate: '20261206' }, 'localDate'],
    ["localDate ''", { localDate: '' }, 'localDate'],
    ['localDate null', { localDate: null }, 'localDate'],
    ['distanceM 0', { distanceM: 0 }, 'distanceM'],
    ['distanceM -1', { distanceM: -1 }, 'distanceM'],
    ['distanceM -0.5', { distanceM: -0.5 }, 'distanceM'],
    ['distanceM 500000.01', { distanceM: 500000.01 }, 'distanceM'],
    ['distanceM NaN', { distanceM: Number.NaN }, 'distanceM'],
    ['distanceM Infinity', { distanceM: Number.POSITIVE_INFINITY }, 'distanceM'],
    ['movingTimeS -1', { movingTimeS: -1 }, 'movingTimeS'],
    ['movingTimeS 604800.01', { movingTimeS: 604800.01 }, 'movingTimeS'],
    ['movingTimeS NaN', { movingTimeS: Number.NaN }, 'movingTimeS'],
    ['movingTimeS Infinity', { movingTimeS: Number.POSITIVE_INFINITY }, 'movingTimeS'],
    ['elapsedTimeS -1', { elapsedTimeS: -1 }, 'elapsedTimeS'],
    ['elapsedTimeS 604800.01', { elapsedTimeS: 604800.01 }, 'elapsedTimeS'],
    ['elapsedTimeS null', { elapsedTimeS: null }, 'elapsedTimeS'],
    ['avgHr 24', { avgHr: 24 }, 'avgHr'],
    ['avgHr 251', { avgHr: 251 }, 'avgHr'],
    ['avgHr 150.5', { avgHr: 150.5 }, 'avgHr'],
    ['avgHr -1', { avgHr: -1 }, 'avgHr'],
    ['avgHr NaN', { avgHr: Number.NaN }, 'avgHr'],
    ['maxHr 24', { maxHr: 24 }, 'maxHr'],
    ['maxHr 251', { maxHr: 251 }, 'maxHr'],
    ['maxHr 171.5', { maxHr: 171.5 }, 'maxHr'],
    ['cadence 301', { cadence: 301 }, 'cadence'],
    ['cadence -1', { cadence: -1 }, 'cadence'],
    ['cadence NaN', { cadence: Number.NaN }, 'cadence'],
    ['cadence Infinity', { cadence: Number.POSITIVE_INFINITY }, 'cadence'],
    ['elevationGainM -1', { elevationGainM: -1 }, 'elevationGainM'],
    ['elevationGainM 10000.01', { elevationGainM: 10000.01 }, 'elevationGainM'],
    ['elevationGainM NaN', { elevationGainM: Number.NaN }, 'elevationGainM'],
    ['rpe 0', { rpe: 0 }, 'rpe'],
    ['rpe 11', { rpe: 11 }, 'rpe'],
    ['rpe 5.5', { rpe: 5.5 }, 'rpe'],
    ['rpe -1', { rpe: -1 }, 'rpe'],
    ['rpe NaN', { rpe: Number.NaN }, 'rpe'],
    ["fileSha256 'abc'", { fileSha256: 'abc' }, 'fileSha256'],
    ["fileSha256 ''", { fileSha256: '' }, 'fileSha256'],
    ['fileSha256 uppercase hex', { fileSha256: 'A'.repeat(64) }, 'fileSha256'],
    ['fileSha256 63 chars', { fileSha256: 'a'.repeat(63) }, 'fileSha256'],
    ['fileSha256 65 chars', { fileSha256: 'a'.repeat(65) }, 'fileSha256'],
    ['fileSha256 non-hex char', { fileSha256: `g${'a'.repeat(63)}` }, 'fileSha256'],
    ['fileSha256 spaced', { fileSha256: `${'a'.repeat(32)} ${'a'.repeat(31)}` }, 'fileSha256'],
    ["plannedSessionId 'not-a-ulid'", { plannedSessionId: 'not-a-ulid' }, 'plannedSessionId'],
    [
      'plannedSessionId lowercase',
      { plannedSessionId: '01arz3ndektsv4rrffq69g5fav' },
      'plannedSessionId',
    ],
    [
      'plannedSessionId 25 chars',
      { plannedSessionId: VALID_ULID.slice(0, 25) },
      'plannedSessionId',
    ],
    ["plannedSessionId ''", { plannedSessionId: '' }, 'plannedSessionId'],
    ['plannedSessionId number', { plannedSessionId: 42 }, 'plannedSessionId'],
    ['painFlag undefined', { painFlag: undefined }, 'painFlag'],
    ['painFlag string', { painFlag: 'false' }, 'painFlag'],
    ['id non-ULID', { id: 'not-a-ulid' }, 'id'],
    ['schemaVersion 2', { schemaVersion: 2 }, 'schemaVersion'],
    ['createdAt with offset', { createdAt: '2026-12-06T05:30:00+07:00' }, 'createdAt'],
    ['updatedAt date-only', { updatedAt: '2026-12-06' }, 'updatedAt'],
    ['deletedAt undefined', { deletedAt: undefined }, 'deletedAt'],
    ["deletedAt 'yesterday'", { deletedAt: 'yesterday' }, 'deletedAt'],
    ['laps not an array', { laps: 'none' }, 'laps'],
    ['laps array of non-objects', { laps: ['lap'] }, 'laps.0'],
  ];

  it.each(ACTIVITY_REJECTIONS)(
    'rejects %s with a readable issue on its path',
    (label, override, path) => {
      expectIssueAtPath(activitySchema, validActivity(override), path, label);
    },
  );

  it('rejects an activity missing each envelope field (required, only deletedAt is nullable)', () => {
    for (const field of ENVELOPE_KEYS) {
      const input = validActivity();
      delete input[field];
      expectIssueAtPath(activitySchema, input, field, `missing ${field}`);
    }
  });

  it.each([
    ['paceSecPerKm', 300],
    ['extra', 'x'],
    ['start_time', '2026-12-06T05:30:00.000Z'],
    ['source_file', 'run.fit'],
  ])('rejects the unknown root key %s (strict object, DR-17)', (key, value) => {
    expectUnrecognizedKey(
      activitySchema,
      { ...validActivity(), [key]: value },
      key,
      '',
      `activity + ${key}`,
    );
  });

  it('rejects an own __proto__ key created by JSON.parse (no prototype pollution)', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":true},"source":"manual","startTime":"2026-12-06T05:30:00.000Z",' +
        '"localDate":"2026-12-06","distanceM":8000,"movingTimeS":2700,"avgHr":null,"maxHr":null,' +
        '"cadence":null,"elevationGainM":null,"rpe":null,"painFlag":false,"note":null,' +
        '"plannedSessionId":null,"fileSha256":null,"laps":[],' +
        `"id":"${VALID_ULID}","schemaVersion":1,"createdAt":"2026-12-06T05:30:00.000Z",` +
        '"updatedAt":"2026-12-06T05:30:00.000Z","deletedAt":null}',
    ) as Record<string, unknown>;
    expect(Object.keys(payload)).toContain('__proto__');
    expect(activitySchema.safeParse(payload).success).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('accepts the numeric and string boundaries the contract allows', () => {
    const accepted: Array<Record<string, unknown>> = [
      { distanceM: 0.5 },
      { distanceM: 8000 },
      { distanceM: 42195.5 },
      { distanceM: 500000 },
      { movingTimeS: 0 },
      { movingTimeS: 604800 },
      { avgHr: 25 },
      { avgHr: 250 },
      { maxHr: 25 },
      { maxHr: 250 },
      { cadence: 0 },
      { cadence: 300 },
      { elevationGainM: 0 },
      { elevationGainM: 10000 },
      { rpe: 1 },
      { rpe: 10 },
      { fileSha256: VALID_SHA256 },
      { fileSha256: 'a'.repeat(64) },
      { painFlag: true },
      { startTime: '2026-12-06T22:59:59.999Z' },
    ];
    accepted.forEach((override, index) => {
      expect(
        activitySchema.safeParse(validActivity(override)).success,
        `accepted vector ${index}: ${JSON.stringify(override)}`,
      ).toBe(true);
    });
  });
});

describe('AC-F04-3 — Activity.note is untrusted free text', () => {
  const CONTROL_CHARS = [
    '\u0000',
    '\u0001',
    '\u0007',
    '\u000b',
    '\u000c',
    '\u001f',
    '\u007f',
    '\u009b',
  ];

  it('accepts note: null (the manual form may leave notes empty)', () => {
    expect(activitySchema.safeParse(validActivity({ note: null })).success).toBe(true);
  });

  it('accepts an empty note and a 200-character note', () => {
    for (const note of ['', 'x'.repeat(200)]) {
      expect(
        activitySchema.safeParse(validActivity({ note })).success,
        `note len ${note.length}`,
      ).toBe(true);
    }
  });

  it('rejects a 201-character note (max 200, never silently truncated)', () => {
    expectIssueAtPath(
      activitySchema,
      validActivity({ note: 'x'.repeat(201) }),
      'note',
      'note 201 chars',
    );
  });

  it.each([
    ['number', 42],
    ['boolean', true],
    ['array', ['a']],
    ['object', { a: 1 }],
  ])('rejects a %s note', (_label, note) => {
    expect(activitySchema.safeParse(validActivity({ note })).success).toBe(false);
  });

  it('rejects note: undefined (the key is required and nullable, not optional)', () => {
    expect(activitySchema.safeParse(validActivity({ note: undefined })).success).toBe(false);
  });

  it.each(CONTROL_CHARS)('strips the control character %j from the note', (char) => {
    const result = activitySchema.safeParse(validActivity({ note: `a${char}b` }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe('ab');
    }
  });

  it('keeps newline and tab while stripping other control characters', () => {
    const result = activitySchema.safeParse(
      validActivity({ note: 'line one\nline two\tend\u0000\u0007\u007f' }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe('line one\nline two\tend');
    }
  });

  it('stores HTML payloads verbatim as plain text (no escaping, no evaluation)', () => {
    const payloads = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '<b>bold</b> &amp; <i>italic</i>',
      '"><svg/onload=alert(1)>',
    ];
    for (const note of payloads) {
      const result = activitySchema.safeParse(validActivity({ note }));
      expect(result.success, note).toBe(true);
      if (result.success) {
        expect(result.data.note, note).toBe(note);
        expect(typeof result.data.note, note).toBe('string');
      }
    }
  });

  it('never truncates a 201-char note that would shrink below 200 after stripping', () => {
    const note = `${'y'.repeat(200)}\u0000`;
    expect(activitySchema.safeParse(validActivity({ note })).success).toBe(false);
  });

  it('strips a control character from a ranging note of 200 characters', () => {
    const note = `${'y'.repeat(199)}\u0000`;
    const result = activitySchema.safeParse(validActivity({ note }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe('y'.repeat(199));
    }
  });
});

describe('AC-F04-4 — ActivityLap bounds and the laps ceiling', () => {
  it('exposes exactly the contracted 4-key shape and no envelope', () => {
    expect(Object.keys(activityLapSchema.shape).sort()).toEqual([...LAP_KEYS]);
    for (const field of ENVELOPE_KEYS) {
      expect(field in activityLapSchema.shape, `lap must not carry ${field}`).toBe(false);
    }
  });

  it('accepts avgHr: null and every lap boundary', () => {
    const accepted: Array<Record<string, unknown>> = [
      { avgHr: null },
      { index: 1 },
      { index: 500 },
      { distanceM: 0.5 },
      { distanceM: 200000 },
      { durationS: 0 },
      { durationS: 604800 },
      { avgHr: 25 },
      { avgHr: 250 },
    ];
    accepted.forEach((override, index) => {
      expect(
        activityLapSchema.safeParse(validLap(override)).success,
        `accepted lap vector ${index}: ${JSON.stringify(override)}`,
      ).toBe(true);
    });
  });

  const LAP_REJECTIONS: Array<[string, Record<string, unknown>, string]> = [
    ['index 0', { index: 0 }, 'index'],
    ['index 501', { index: 501 }, 'index'],
    ['index -1', { index: -1 }, 'index'],
    ['index 1.5', { index: 1.5 }, 'index'],
    ['index NaN', { index: Number.NaN }, 'index'],
    ["index '1'", { index: '1' }, 'index'],
    ['index null', { index: null }, 'index'],
    ['distanceM 0', { distanceM: 0 }, 'distanceM'],
    ['distanceM -1', { distanceM: -1 }, 'distanceM'],
    ['distanceM 200000.01', { distanceM: 200000.01 }, 'distanceM'],
    ['distanceM NaN', { distanceM: Number.NaN }, 'distanceM'],
    ['durationS -1', { durationS: -1 }, 'durationS'],
    ['durationS 604800.01', { durationS: 604800.01 }, 'durationS'],
    ['durationS NaN', { durationS: Number.NaN }, 'durationS'],
    ['avgHr 300', { avgHr: 300 }, 'avgHr'],
    ['avgHr 24', { avgHr: 24 }, 'avgHr'],
    ['avgHr 150.5', { avgHr: 150.5 }, 'avgHr'],
    ['avgHr undefined', { avgHr: undefined }, 'avgHr'],
  ];

  it.each(LAP_REJECTIONS)(
    'rejects lap %s with a readable issue on its path',
    (label, override, path) => {
      expectIssueAtPath(activityLapSchema, validLap(override), path, `lap ${label}`);
    },
  );

  it('rejects a lap with a missing field and an extra key', () => {
    for (const field of LAP_KEYS) {
      const input = validLap();
      delete input[field];
      expectIssueAtPath(activityLapSchema, input, field, `lap missing ${field}`);
    }
    expectUnrecognizedKey(
      activityLapSchema,
      { ...validLap(), pace: 300 },
      'pace',
      '',
      'lap + pace',
    );
  });

  it('reports nested lap failures on paths inside laps[]', () => {
    const index0 = validActivity({ laps: [validLap({ index: 0 })] });
    expectIssueAtPath(activitySchema, index0, 'laps.0.index', 'activity laps[0].index 0');
    const distance0 = validActivity({ laps: [validLap(), validLap({ distanceM: 0 })] });
    expectIssueAtPath(
      activitySchema,
      distance0,
      'laps.1.distanceM',
      'activity laps[1].distanceM 0',
    );
    const duration = validActivity({ laps: [validLap({ durationS: -1 })] });
    expectIssueAtPath(
      activitySchema,
      duration,
      'laps.0.durationS',
      'activity laps[0].durationS -1',
    );
    const hr = validActivity({ laps: [validLap({ avgHr: 300 })] });
    expectIssueAtPath(activitySchema, hr, 'laps.0.avgHr', 'activity laps[0].avgHr 300');
  });

  it('rejects an extra key inside a lap on the parent lap path', () => {
    expectUnrecognizedKey(
      activitySchema,
      validActivity({ laps: [{ ...validLap(), extra: 1 }] }),
      'extra',
      'laps.0',
      'activity laps[0] + extra',
    );
  });

  it('accepts 200 and 201 laps and a full 500-lap activity', () => {
    for (const count of [200, 201, 500]) {
      const laps = Array.from({ length: count }, (_value, index) => lapAt(index + 1));
      const result = activitySchema.safeParse(validActivity({ laps }));
      expect(result.success, `${count} laps`).toBe(true);
      if (result.success) {
        expect(result.data.laps.length, `${count} laps`).toBe(count);
      }
    }
  });

  it('rejects a 501-lap activity on path laps (the array ceiling, not the lap fields)', () => {
    const laps = Array.from({ length: 501 }, (_value, index) => lapAt(index + 1));
    const issues = issuesOf(activitySchema, validActivity({ laps }), '501 laps');
    expect(issues.some((issue) => issue.path.join('.') === 'laps')).toBe(true);
    expect(issues.some((issue) => issue.path.join('.').startsWith('laps.'))).toBe(false);
  });

  it('accepts an empty laps array', () => {
    expect(activitySchema.safeParse(validActivity({ laps: [] })).success).toBe(true);
  });
});

describe('AC-F04-10 — parsing is total and failure never throws', () => {
  it.each([null, undefined, 42, 'text', true, [], [{}]])(
    'fails without throwing for %s input',
    (input) => {
      expect(() => activitySchema.safeParse(input)).not.toThrow();
      expect(activitySchema.safeParse(input).success).toBe(false);
      expect(() => activityLapSchema.safeParse(input)).not.toThrow();
      expect(activityLapSchema.safeParse(input).success).toBe(false);
    },
  );

  it('never throws and never reports an empty message for a structurally broken payload', () => {
    const broken: unknown[] = [
      {},
      { laps: 'none' },
      { laps: [null] },
      { ...envelope() },
      'just a string',
      [validLap()],
    ];
    for (const input of broken) {
      const issues = issuesOf(activitySchema, input, 'broken payload');
      for (const issue of issues) {
        expect(typeof issue.message).toBe('string');
        expect(issue.message.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('reports every failing field path in one parse (multi-field payload)', () => {
    const input = validActivity({
      source: 'garmin',
      distanceM: 0,
      rpe: 11,
      fileSha256: 'abc',
    });
    const paths = issuesOf(activitySchema, input, 'multi-field').map((issue) =>
      issue.path.join('.'),
    );
    for (const expected of ['source', 'distanceM', 'rpe', 'fileSha256']) {
      expect(paths, expected).toContain(expected);
    }
  });
});
