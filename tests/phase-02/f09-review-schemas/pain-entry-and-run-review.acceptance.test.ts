/**
 * F09 — `PainEntry` and `RunReview` acceptance tests (AC-F09-1 … AC-F09-8).
 *
 * Written from the F09 card and `COACH_APP_REVIEW_SPEC.md` §5 + §2.2 before
 * reading the implementation. Covers the happy paths (quick / full / skipped),
 * the required-field matrix, the completion-reason rule, the challenge and pain
 * bounds, the stored-`painLevel` derivation (the safety-critical rule) and the
 * untrusted free-text rules.
 */
import { describe, expect, it } from 'vitest';

import { painEntrySchema, runReviewSchema } from '../../../packages/shared/src/review/schemas';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  ENVELOPE_KEYS,
  ESCALATING_CHARACTERS,
  ESCALATING_EFFECTS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_SIDES,
  PAIN_WHEN,
  REVIEWED_AT,
  SECOND_ULID,
  VALID_ULID,
  expectAccepts,
  expectIssueAtPath,
  expectRejects,
  expectUnrecognizedKey,
  fullPainEntry,
  fullRunReview,
  hasStrippedControlChar,
  issuesOf,
  parsedOf,
  quickRunReview,
  skippedRunReview,
  validPainEntry,
  PAIN_ENTRY_KEYS,
  RUN_REVIEW_KEYS,
} from './f09-fixtures';

/**
 * `.shape` probe that works whether the exported schema is typed as a
 * `ZodObject` or as a `ZodType` (the card's Interface Contract allows both; the
 * refined object keeps its shape, the F04/F05 precedent).
 */
function shapeKeys(schema: unknown): string[] {
  const shape = (schema as { shape?: Record<string, unknown> }).shape;
  return Object.keys(shape ?? {}).sort();
}

describe('REQ-F09-1 / AC-F09-8 — painEntrySchema', () => {
  it('declares exactly the six §5 fields', () => {
    expect(shapeKeys(painEntrySchema)).toEqual([...PAIN_ENTRY_KEYS]);
  });

  it('accepts a minimal entry and an entry with both optional blocks', () => {
    expectAccepts(painEntrySchema, validPainEntry(), 'minimal pain entry');
    expectAccepts(painEntrySchema, fullPainEntry(), 'full pain entry');
  });

  it.each(BODY_AREAS)('accepts area %s', (area) => {
    expectAccepts(painEntrySchema, validPainEntry({ area }), `area ${area}`);
  });

  it.each(PAIN_EFFECTS)('accepts effect %s', (effect) => {
    expectAccepts(painEntrySchema, validPainEntry({ effect }), `effect ${effect}`);
  });

  it.each(PAIN_SIDES)('accepts side %s', (side) => {
    expectAccepts(painEntrySchema, validPainEntry({ side }), `side ${side}`);
  });

  it.each(PAIN_CHARACTERS)('accepts character %s', (character) => {
    expectAccepts(painEntrySchema, validPainEntry({ character }), `character ${character}`);
  });

  it.each(PAIN_WHEN)('accepts when %s', (when) => {
    expectAccepts(painEntrySchema, validPainEntry({ when }), `when ${when}`);
  });

  it.each([0, 3, 4, 10])('accepts integer severity %s (0-10)', (severity) => {
    expectAccepts(painEntrySchema, validPainEntry({ severity }), `severity ${severity}`);
  });

  it.each([11, -1, 4.5, '4', null, Number.NaN, true])(
    'rejects severity %s on the severity path',
    (severity) => {
      expectIssueAtPath(
        painEntrySchema,
        validPainEntry({ severity }),
        'severity',
        `severity ${String(severity)}`,
      );
    },
  );

  it("rejects area 'elbow' on the area path", () => {
    expectIssueAtPath(painEntrySchema, validPainEntry({ area: 'elbow' }), 'area', 'area elbow');
  });

  it('rejects an unknown effect and a missing effect', () => {
    expectIssueAtPath(
      painEntrySchema,
      validPainEntry({ effect: 'ignored' }),
      'effect',
      'bad effect',
    );
    const missing = validPainEntry();
    delete missing.effect;
    expectIssueAtPath(painEntrySchema, missing, 'effect', 'missing effect');
  });

  it('rejects a null character and a null when (optional, not nullable)', () => {
    expectIssueAtPath(
      painEntrySchema,
      validPainEntry({ character: null }),
      'character',
      'null character',
    );
    expectIssueAtPath(painEntrySchema, validPainEntry({ when: null }), 'when', 'null when');
  });

  it('rejects an unknown key on the parent path (strict object, DR-25 B)', () => {
    expectUnrecognizedKey(
      painEntrySchema,
      { ...fullPainEntry(), painLevel: 'pain' },
      'painLevel',
      '',
      'pain entry with painLevel',
    );
  });

  it.each([null, undefined, 42, 'pain', [], true])(
    'never throws on non-object input %s',
    (value) => {
      expectRejects(painEntrySchema, value, `pain entry ${String(value)}`);
    },
  );
});

describe('AC-F09-1 — runReviewSchema happy paths', () => {
  it('declares exactly the §5 fields plus the record envelope', () => {
    expect(shapeKeys(runReviewSchema)).toEqual([...RUN_REVIEW_KEYS].sort());
  });

  it('parses the minimal quick review', () => {
    const parsed = parsedOf(runReviewSchema, quickRunReview(), 'quick review') as Record<
      string,
      unknown
    >;
    expect(parsed.painLevel).toBe('none');
    expect(parsed.pain).toEqual([]);
    expect(parsed.challenges).toEqual([]);
    expect(parsed.feltStrength).toBe(3);
    expect(parsed.rpe).toBe(6);
  });

  it('parses the full review (completion, reason, pain, soreness, tank, sleep, note)', () => {
    const parsed = parsedOf(runReviewSchema, fullRunReview(), 'full review') as Record<
      string,
      unknown
    >;
    expect(parsed.completion).toBe('shortened');
    expect(parsed.completionReason).toBe('time');
    expect(parsed.painLevel).toBe('niggle');
    expect(Array.isArray(parsed.pain)).toBe(true);
    expect((parsed.pain as unknown[]).length).toBe(1);
    expect(parsed.legSoreness).toBe(2);
    expect(parsed.tank).toBe('little');
    expect(parsed.sleepQuality).toBe(4);
    expect(parsed.note).toBe('cut the last interval short because of traffic');
  });

  it('parses the skipped review with null effort fields (§2.1 + DR-19)', () => {
    const parsed = parsedOf(runReviewSchema, skippedRunReview(), 'skipped review') as Record<
      string,
      unknown
    >;
    expect(parsed.completion).toBe('skipped');
    expect(parsed.feltStrength).toBeNull();
    expect(parsed.rpe).toBeNull();
    expect(parsed.completionReason).toBe('pain');
  });

  it('accepts non-null plannedSessionId and activityId', () => {
    expectAccepts(
      runReviewSchema,
      quickRunReview({ plannedSessionId: VALID_ULID }),
      'planned link',
    );
    expectAccepts(runReviewSchema, quickRunReview({ activityId: SECOND_ULID }), 'activity link');
  });

  it('reports a nested pain-entry error on the nested path', () => {
    expectIssueAtPath(
      runReviewSchema,
      fullRunReview({ pain: [fullPainEntry({ severity: 11 })], painLevel: 'niggle' }),
      'pain.0.severity',
      'nested severity',
    );
  });
});

describe('AC-F09-2 — required fields and the skipped-session conditional', () => {
  it.each([1, 10])('accepts rpe %s', (rpe) => {
    expectAccepts(runReviewSchema, quickRunReview({ rpe }), `rpe ${rpe}`);
  });

  it.each([0, 11, 6.5, '6', null])('rejects rpe %s on the rpe path', (rpe) => {
    expectIssueAtPath(runReviewSchema, quickRunReview({ rpe }), 'rpe', `rpe ${String(rpe)}`);
  });

  it.each([1, 5])('accepts feltStrength %s', (feltStrength) => {
    expectAccepts(runReviewSchema, quickRunReview({ feltStrength }), `felt ${feltStrength}`);
  });

  it.each([0, 6, 3.5, '3', null])(
    'rejects feltStrength %s on the feltStrength path',
    (feltStrength) => {
      expectIssueAtPath(
        runReviewSchema,
        quickRunReview({ feltStrength }),
        'feltStrength',
        `felt ${String(feltStrength)}`,
      );
    },
  );

  it.each(['as_planned', 'shortened', 'extended', 'stopped_early'])(
    'rejects a null feltStrength/rpe when completion is %s',
    (completion) => {
      const issues = expectRejects(
        runReviewSchema,
        quickRunReview({
          completion,
          completionReason: 'time',
          feltStrength: null,
          rpe: null,
        }),
        `null effort with completion ${completion}`,
      );
      const paths = issues.map((issue) => issue.path.join('.'));
      expect(paths, `completion ${completion}`).toContain('feltStrength');
      expect(paths, `completion ${completion}`).toContain('rpe');
    },
  );

  it('rejects a null feltStrength/rpe when completion is absent', () => {
    const issues = expectRejects(
      runReviewSchema,
      quickRunReview({ feltStrength: null, rpe: null }),
      'null effort without completion',
    );
    const paths = issues.map((issue) => issue.path.join('.'));
    expect(paths).toContain('feltStrength');
    expect(paths).toContain('rpe');
  });

  it('requires the effort keys to be present at all (undefined is not the nullable form)', () => {
    const withoutFelt = quickRunReview();
    delete withoutFelt.feltStrength;
    expectIssueAtPath(runReviewSchema, withoutFelt, 'feltStrength', 'absent feltStrength');
    const withoutRpe = quickRunReview();
    delete withoutRpe.rpe;
    expectIssueAtPath(runReviewSchema, withoutRpe, 'rpe', 'absent rpe');
  });
});

describe('AC-F09-3 — completion and completionReason', () => {
  it.each(COMPLETION_VALUES)('accepts completion %s with a reason', (completion) => {
    const overrides: Record<string, unknown> = { completion, completionReason: 'time' };
    if (completion === 'skipped') {
      overrides.feltStrength = null;
      overrides.rpe = null;
    }
    expectAccepts(runReviewSchema, quickRunReview(overrides), `completion ${completion}`);
  });

  it('accepts as_planned with and without a reason', () => {
    expectAccepts(runReviewSchema, quickRunReview({ completion: 'as_planned' }), 'as_planned');
    expectAccepts(
      runReviewSchema,
      quickRunReview({ completion: 'as_planned', completionReason: 'other' }),
      'as_planned with a reason',
    );
  });

  it('accepts an absent completion', () => {
    expectAccepts(runReviewSchema, quickRunReview(), 'absent completion');
  });

  it.each(['shortened', 'extended', 'stopped_early'])(
    'rejects completion %s without a completionReason (path completionReason)',
    (completion) => {
      expectIssueAtPath(
        runReviewSchema,
        quickRunReview({ completion }),
        'completionReason',
        `${completion} without reason`,
      );
    },
  );

  it('rejects a skipped review without a completionReason', () => {
    expectIssueAtPath(
      runReviewSchema,
      skippedRunReview({ completionReason: undefined }),
      'completionReason',
      'skipped without reason',
    );
  });

  it('rejects an unknown completion and an unknown reason', () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ completion: 'half' }),
      'completion',
      'unknown completion',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ completion: 'shortened', completionReason: 'lazy' }),
      'completionReason',
      'unknown reason',
    );
  });

  it.each(COMPLETION_REASONS)('accepts completion reason %s', (completionReason) => {
    expectAccepts(
      runReviewSchema,
      quickRunReview({ completion: 'shortened', completionReason }),
      `reason ${completionReason}`,
    );
  });
});

describe('AC-F09-4 — challenges: bound, membership and duplicates', () => {
  it('accepts an empty list and the four-id maximum', () => {
    expectAccepts(runReviewSchema, quickRunReview({ challenges: [] }), 'empty challenges');
    expectAccepts(
      runReviewSchema,
      quickRunReview({ challenges: CHALLENGE_IDS.slice(0, 4) }),
      'four challenges',
    );
  });

  it('rejects five challenges on the challenges path', () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: CHALLENGE_IDS.slice(0, 5) }),
      'challenges',
      'five challenges',
    );
  });

  it('rejects a duplicate challenge on the challenges path', () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: ['legs_heavy', 'legs_heavy'] }),
      'challenges',
      'duplicate challenge',
    );
  });

  it("rejects the unknown id 'legs_heavy_2' and a strength-only id", () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: ['legs_heavy_2'] }),
      'challenges.0',
      'unknown challenge',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: ['grip'] }),
      'challenges.0',
      'strength challenge in a run review',
    );
  });

  it.each(CHALLENGE_IDS)('accepts run challenge %s', (challenge) => {
    expectAccepts(
      runReviewSchema,
      quickRunReview({ challenges: [challenge] }),
      `challenge ${challenge}`,
    );
  });
});

describe('AC-F09-5 — the pain block bound and the label-needs-entries rule', () => {
  const entry = (severity: number) =>
    fullPainEntry({ severity, character: 'ache', effect: 'none' });

  it('accepts three entries and rejects four', () => {
    expectAccepts(
      runReviewSchema,
      fullRunReview({ pain: [entry(1), entry(2), entry(3)], painLevel: 'niggle' }),
      'three pain entries',
    );
    expectIssueAtPath(
      runReviewSchema,
      fullRunReview({ pain: [entry(1), entry(2), entry(3), entry(1)], painLevel: 'niggle' }),
      'pain',
      'four pain entries',
    );
  });

  it("rejects painLabel 'niggle' with no entries (path pain, §2.2 must-not-save)", () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ painLabel: 'niggle', pain: [], painLevel: 'none' }),
      'pain',
      'niggle without entries',
    );
  });

  it("rejects painLabel 'pain' with no entries (path pain)", () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ painLabel: 'pain', pain: [], painLevel: 'none' }),
      'pain',
      'pain without entries',
    );
  });

  it("accepts painLabel 'none' with no entries and painLevel 'none'", () => {
    expectAccepts(
      runReviewSchema,
      quickRunReview({ painLabel: 'none', pain: [], painLevel: 'none' }),
      'no pain block',
    );
  });
});

describe('AC-F09-6 — the stored painLevel must equal the derived level', () => {
  it("rejects a severity-4 entry stored as 'niggle' (path painLevel)", () => {
    expectIssueAtPath(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 4, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'painLevel',
      'severity 4 stored as niggle',
    );
  });

  it("accepts severity 3 + ache + none stored as 'niggle'", () => {
    expectAccepts(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 3, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'severity 3 niggle',
    );
  });

  it.each(ESCALATING_CHARACTERS)("character %s requires painLevel 'pain'", (character) => {
    const value = (painLevel: string) =>
      fullRunReview({
        painLabel: painLevel === 'pain' ? 'pain' : 'niggle',
        pain: [fullPainEntry({ severity: 1, character, effect: 'none' })],
        painLevel,
      });
    expectIssueAtPath(runReviewSchema, value('niggle'), 'painLevel', `${character} as niggle`);
    expectAccepts(runReviewSchema, value('pain'), `${character} as pain`);
  });

  it.each(ESCALATING_EFFECTS)("effect %s requires painLevel 'pain'", (effect) => {
    const value = (painLevel: string) =>
      fullRunReview({
        painLabel: painLevel === 'pain' ? 'pain' : 'niggle',
        pain: [fullPainEntry({ severity: 2, character: 'ache', effect })],
        painLevel,
      });
    expectIssueAtPath(runReviewSchema, value('niggle'), 'painLevel', `${effect} as niggle`);
    expectAccepts(runReviewSchema, value('pain'), `${effect} as pain`);
  });

  it('derives the level from the entries even when the label disagrees upward', () => {
    // §2.2: "the derived level overrides the label" — a niggle label with a
    // severity-5 sharp entry must be stored as pain.
    expectIssueAtPath(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 5, character: 'sharp', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'painLevel',
      'label niggle, entries pain',
    );
    expectAccepts(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 5, character: 'sharp', effect: 'none' })],
        painLevel: 'pain',
      }),
      'label niggle, stored pain',
    );
  });

  it("accepts painLabel 'none' with an entry when painLevel follows the entries", () => {
    expectAccepts(
      runReviewSchema,
      fullRunReview({
        painLabel: 'none',
        pain: [fullPainEntry({ severity: 2, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'none label with a niggle entry',
    );
  });

  it('names the derived level in the painLevel message', () => {
    const issues = issuesOf(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 4, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'message check',
    );
    const issue = issues.find((entry) => entry.path.join('.') === 'painLevel');
    expect(issue, 'a painLevel issue').toBeDefined();
    expect(issue?.message.toLowerCase()).toContain('pain');
  });
});

describe('AC-F09-7 — note rules (§5: max 200 chars, control characters stripped)', () => {
  it('accepts a 200-character note and rejects 201 and 500 characters', () => {
    expectAccepts(runReviewSchema, quickRunReview({ note: 'a'.repeat(200) }), '200-char note');
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ note: 'a'.repeat(201) }),
      'note',
      '201-char note',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ note: 'a'.repeat(500) }),
      'note',
      '500-char note',
    );
  });

  it('strips C0/C1 control characters while keeping newline and tab', () => {
    const parsed = parsedOf(
      runReviewSchema,
      quickRunReview({ note: 'before\u0000\u0001\u001b\u007f after\tand\nnext' }),
      'note with control characters',
    ) as Record<string, unknown>;
    const note = String(parsed.note);
    expect(note).toContain('before');
    expect(note).toContain('after');
    expect(hasStrippedControlChar(note), `note ${JSON.stringify(note)}`).toBe(false);
    expect(note).toContain('\n');
    expect(note).toContain('\t');
  });

  it('keeps an HTML note verbatim as plain text (never executed, never escaped)', () => {
    const payload = '<script>alert(1)</script>';
    const parsed = parsedOf(
      runReviewSchema,
      quickRunReview({ note: payload }),
      'html note',
    ) as Record<string, unknown>;
    expect(parsed.note).toBe(payload);
  });

  it('accepts an absent note and rejects null or a number', () => {
    expectAccepts(runReviewSchema, quickRunReview(), 'absent note');
    expectIssueAtPath(runReviewSchema, quickRunReview({ note: null }), 'note', 'null note');
    expectIssueAtPath(runReviewSchema, quickRunReview({ note: 42 }), 'note', 'numeric note');
  });
});

describe('REQ-F09-2 — remaining field bounds', () => {
  it.each([0, 3])('accepts legSoreness %s', (legSoreness) => {
    expectAccepts(runReviewSchema, quickRunReview({ legSoreness }), `soreness ${legSoreness}`);
  });

  it.each([4, -1, 1.5])('rejects legSoreness %s', (legSoreness) => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ legSoreness }),
      'legSoreness',
      `soreness ${legSoreness}`,
    );
  });

  it('accepts every tank value', () => {
    for (const tank of ['empty', 'little', 'plenty'] as const) {
      expectAccepts(runReviewSchema, quickRunReview({ tank }), `tank ${tank}`);
    }
  });

  it('rejects an unknown tank and an unknown sleepQuality', () => {
    expectIssueAtPath(runReviewSchema, quickRunReview({ tank: 'full' }), 'tank', 'unknown tank');
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ sleepQuality: 6 }),
      'sleepQuality',
      'sleepQuality 6',
    );
  });

  it.each([0, 8760, 42.25])('accepts lateByHours %s as given', (lateByHours) => {
    const parsed = parsedOf(
      runReviewSchema,
      quickRunReview({ lateByHours }),
      `lateByHours ${lateByHours}`,
    ) as Record<string, unknown>;
    expect(parsed.lateByHours).toBe(lateByHours);
  });

  it.each([-1, 8760.5, '0', null])('rejects lateByHours %s', (lateByHours) => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ lateByHours }),
      'lateByHours',
      `lateByHours ${String(lateByHours)}`,
    );
  });

  it('rejects a non-ULID plannedSessionId/activityId and a bad sessionDate/reviewedAt', () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ plannedSessionId: 'not-a-ulid' }),
      'plannedSessionId',
      'bad plannedSessionId',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ activityId: 'lowercase-ulid' }),
      'activityId',
      'bad activityId',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ sessionDate: '2026-02-30' }),
      'sessionDate',
      'impossible sessionDate',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ reviewedAt: '2026-12-06T07:00:00+07:00' }),
      'reviewedAt',
      'offset reviewedAt',
    );
  });

  it('keeps lateByHours caller-supplied (no clock, no derivation)', () => {
    // REQ-F09-8: the caller supplies the value; the schema stores it verbatim.
    for (const value of [0, 0.01, 7, 168, 8759.99]) {
      const parsed = parsedOf(
        runReviewSchema,
        quickRunReview({ lateByHours: value, reviewedAt: REVIEWED_AT }),
        `caller lateByHours ${value}`,
      ) as Record<string, unknown>;
      expect(parsed.lateByHours).toBe(value);
    }
  });
});

describe('DR-17 — the record envelope is required and strict', () => {
  it('rejects each missing envelope field', () => {
    for (const key of ENVELOPE_KEYS) {
      const value = quickRunReview();
      delete value[key];
      expectRejects(runReviewSchema, value, `missing envelope ${key}`);
    }
  });

  it('rejects deletedAt: undefined (absent is not nullable)', () => {
    expectRejects(runReviewSchema, quickRunReview({ deletedAt: undefined }), 'deletedAt undefined');
  });

  it('rejects a wrong schemaVersion, a bad ULID id and a non-Z createdAt', () => {
    expectIssueAtPath(runReviewSchema, quickRunReview({ schemaVersion: 2 }), 'schemaVersion', 'v2');
    expectIssueAtPath(runReviewSchema, quickRunReview({ id: 'nope' }), 'id', 'bad id');
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ createdAt: '2026-12-06T07:00:00' }),
      'createdAt',
      'naive createdAt',
    );
  });

  it('rejects an unknown key on the root path (strict object)', () => {
    expectUnrecognizedKey(
      runReviewSchema,
      quickRunReview({ painScore: 3 }),
      'painScore',
      '',
      'unknown root key',
    );
  });

  it('rejects an envelope-shaped copy with a second painLevel field inside pain', () => {
    expectUnrecognizedKey(
      runReviewSchema,
      quickRunReview({ pain: [{ ...validPainEntry(), level: 'pain' }] }),
      'level',
      'pain.0',
      'unknown key inside a pain entry',
    );
  });
});

describe('failure modes — safeParse never throws on hostile input', () => {
  it.each([null, undefined, 42, 'review', [], true, () => undefined, Promise.resolve(1)])(
    'returns a failure for %s',
    (value) => {
      expectRejects(runReviewSchema, value, `hostile root ${String(value)}`);
    },
  );

  it('rejects an empty object and a JSON string without throwing', () => {
    expectRejects(runReviewSchema, {}, 'empty object');
    expectRejects(runReviewSchema, '{', 'broken JSON text');
  });

  it('rejects wrong container types on field paths', () => {
    expectIssueAtPath(runReviewSchema, quickRunReview({ pain: 'none' }), 'pain', 'pain as string');
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: 'legs_heavy' }),
      'challenges',
      'challenges as string',
    );
    expectIssueAtPath(
      runReviewSchema,
      fullRunReview({ pain: { 0: validPainEntry() } }),
      'pain',
      'pain as object',
    );
  });
});

describe('security — untrusted text and oversized input', () => {
  it('accepts script payloads as plain text in the note (never escaped or executed)', () => {
    const payloads = [
      '<script>alert(1)</script>',
      '"><img src=x onerror=alert(1)>',
      'javascript:alert(1)',
      '${process.exit(1)}',
      '`rm -rf /`',
    ];
    for (const payload of payloads) {
      const parsed = parsedOf(
        runReviewSchema,
        quickRunReview({ note: payload }),
        'payload',
      ) as Record<string, unknown>;
      expect(parsed.note).toBe(payload);
    }
  });

  it('rejects an oversized note and an oversized challenges array', () => {
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ note: 'x'.repeat(10_000) }),
      'note',
      'oversized note',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({ challenges: Array.from({ length: 1000 }, () => 'other') }),
      'challenges',
      'oversized challenges',
    );
    expectIssueAtPath(
      runReviewSchema,
      quickRunReview({
        pain: [
          fullPainEntry({ severity: 1, character: 'ache', effect: 'none' }),
          fullPainEntry({ severity: 2, character: 'ache', effect: 'none' }),
          fullPainEntry({ severity: 3, character: 'ache', effect: 'none' }),
          fullPainEntry({ severity: 1, character: 'ache', effect: 'none' }),
        ],
        painLabel: 'niggle',
        painLevel: 'niggle',
      }),
      'pain',
      'oversized pain array',
    );
  });

  it('rejects an own __proto__ key from parsed JSON without polluting Object.prototype', () => {
    const hostile = JSON.parse(
      `{"__proto__":{"polluted":true},${JSON.stringify(quickRunReview()).slice(1)}`,
    ) as Record<string, unknown>;
    expectRejects(runReviewSchema, hostile, 'own __proto__ key');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('does not mutate the input object', () => {
    const input = quickRunReview({ note: 'x' });
    const snapshot = JSON.stringify(input);
    expectAccepts(runReviewSchema, input, 'no-mutation probe');
    expect(JSON.stringify(input)).toBe(snapshot);
  });
});

describe('AC-F09-13 — every rejection reports a path and a readable message', () => {
  it('reports at least six readable issues on a multiply-invalid review', () => {
    const issues = expectRejects(
      runReviewSchema,
      quickRunReview({
        rpe: 11,
        feltStrength: 9,
        pains: [],
        painLabel: 'pain',
        painLevel: 'none',
        completion: 'shortened',
        legSoreness: 9,
        note: 'x'.repeat(500),
        challenges: ['nope', 'nope'],
      }),
      'multiply invalid review',
    );
    expect(issues.length).toBeGreaterThanOrEqual(6);
    for (const issue of issues) {
      expect(typeof issue.message).toBe('string');
      expect(issue.message.length).toBeGreaterThan(0);
    }
  });

  it('pins the stable refine paths the UI keys off', () => {
    const painPath = expectRejects(
      runReviewSchema,
      quickRunReview({ painLabel: 'pain', pain: [], painLevel: 'none' }),
      'pain path',
    ).map((issue) => issue.path.join('.'));
    expect(painPath).toContain('pain');

    const levelPath = expectRejects(
      runReviewSchema,
      fullRunReview({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 6, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'painLevel path',
    ).map((issue) => issue.path.join('.'));
    expect(levelPath).toContain('painLevel');

    const reasonPath = expectRejects(
      runReviewSchema,
      quickRunReview({ completion: 'stopped_early' }),
      'completionReason path',
    ).map((issue) => issue.path.join('.'));
    expect(reasonPath).toContain('completionReason');
  });
});
