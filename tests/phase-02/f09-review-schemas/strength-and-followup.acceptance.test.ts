/**
 * F09 — `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp` and
 * `WeeklyReview` acceptance tests (AC-F09-9 … AC-F09-12).
 *
 * Written from the F09 card and `COACH_APP_REVIEW_SPEC.md` §5 (plus §3.1-§3.4
 * as the card restates them) before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import {
  nextDayFollowUpSchema,
  strengthExerciseReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
} from '../../../packages/shared/src/review/schemas';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  ENVELOPE_KEYS,
  NEXT_DAY_AREAS,
  NEXT_DAY_FOLLOW_UP_KEYS,
  STRENGTH_CHALLENGE_IDS,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_EXERCISE_REVIEW_KEYS,
  STRENGTH_FORM_VALUES,
  STRENGTH_REVIEW_KEYS,
  TEMPLATES,
  VALID_ULID,
  WEEKLY_REVIEW_KEYS,
  expectAccepts,
  expectIssueAtPath,
  expectRejects,
  expectUnrecognizedKey,
  fullPainEntry,
  minimalExerciseReview,
  nextDayFixture,
  parsedOf,
  strengthReviewFixture,
  validExerciseReview,
  validStrengthSet,
  weeklyReviewFixture,
} from './f09-fixtures';

/** `.shape` probe (the card allows a refined `ZodObject` or a `ZodType`). */
function shapeKeys(schema: unknown): string[] {
  const shape = (schema as { shape?: Record<string, unknown> }).shape;
  return Object.keys(shape ?? {}).sort();
}

describe('AC-F09-9 — strengthExerciseReviewSchema', () => {
  it('declares exactly the nine §5 fields (no envelope)', () => {
    expect(shapeKeys(strengthExerciseReviewSchema)).toEqual([...STRENGTH_EXERCISE_REVIEW_KEYS]);
  });

  it('parses a full and a minimal exercise review', () => {
    expectAccepts(strengthExerciseReviewSchema, validExerciseReview(), 'full exercise review');
    expectAccepts(strengthExerciseReviewSchema, minimalExerciseReview(), 'minimal exercise review');
  });

  it('parses a skipped exercise with a skipReason', () => {
    expectAccepts(
      strengthExerciseReviewSchema,
      { exerciseId: 'romanian-deadlift', skipped: true, skipReason: 'pain', sets: [] },
      'skipped exercise',
    );
  });

  it.each(['repsInReserve', 'extraSetsPossible'])(
    'rejects %s with no done:true set (path sets)',
    (field) => {
      expectIssueAtPath(
        strengthExerciseReviewSchema,
        validExerciseReview({ [field]: 1, sets: [validStrengthSet({ done: false })] }),
        'sets',
        `${field} without a completed set`,
      );
      expectIssueAtPath(
        strengthExerciseReviewSchema,
        validExerciseReview({ [field]: 1, sets: [] }),
        'sets',
        `${field} with no sets`,
      );
    },
  );

  it('accepts repsInReserve/extraSetsPossible with one completed set', () => {
    expectAccepts(
      strengthExerciseReviewSchema,
      validExerciseReview({
        repsInReserve: 4,
        extraSetsPossible: 3,
        sets: [validStrengthSet({ done: false }), validStrengthSet({ setNo: 2, done: true })],
      }),
      'one completed set',
    );
  });

  it.each([0, 4])('accepts repsInReserve %s', (repsInReserve) => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ repsInReserve }),
      `repsInReserve ${repsInReserve}`,
    );
  });

  it.each([0, 3])('accepts extraSetsPossible %s', (extraSetsPossible) => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ extraSetsPossible }),
      `extraSetsPossible ${extraSetsPossible}`,
    );
  });

  it('rejects repsInReserve 5 and extraSetsPossible 4 on their own paths', () => {
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ repsInReserve: 5 }),
      'repsInReserve',
      'repsInReserve 5',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ extraSetsPossible: 4 }),
      'extraSetsPossible',
      'extraSetsPossible 4',
    );
  });

  it('rejects skipped: true without a skipReason (path skipReason, §3.1)', () => {
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      { exerciseId: 'goblet-squat', skipped: true, sets: [] },
      'skipReason',
      'skipped without reason',
    );
  });

  it('accepts a skipReason on its own and rejects an unknown one', () => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ skipReason: 'time' }),
      'lone skipReason',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      { exerciseId: 'goblet-squat', skipped: true, skipReason: 'lazy', sets: [] },
      'skipReason',
      'unknown skipReason',
    );
  });

  it('accepts jointDiscomfort null, absent and a valid object', () => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: null }),
      'null jointDiscomfort',
    );
    expectAccepts(strengthExerciseReviewSchema, minimalExerciseReview(), 'absent jointDiscomfort');
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'knee', severity: 5 } }),
      'valid jointDiscomfort',
    );
  });

  it('rejects an out-of-range jointDiscomfort severity and an unknown area', () => {
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'knee', severity: 11 } }),
      'jointDiscomfort.severity',
      'severity 11',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'elbow', severity: 5 } }),
      'jointDiscomfort.area',
      'area elbow',
    );
  });

  it('rejects an extra key inside jointDiscomfort on the parent path', () => {
    expectUnrecognizedKey(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'knee', severity: 5, side: 'left' } }),
      'side',
      'jointDiscomfort',
      'extra jointDiscomfort key',
    );
  });

  it('accepts 20 sets and rejects 21', () => {
    const sets = (count: number) =>
      Array.from({ length: count }, (_, index) => validStrengthSet({ setNo: index + 1 }));
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ sets: sets(20) }),
      '20 sets',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ sets: sets(21) }),
      'sets',
      '21 sets',
    );
  });

  it('rejects unknown form/difficulty and an empty or over-long exerciseId', () => {
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ form: 'sloppy' }),
      'form',
      'unknown form',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ difficulty: 'impossible' }),
      'difficulty',
      'unknown difficulty',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ exerciseId: '' }),
      'exerciseId',
      'empty exerciseId',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ exerciseId: 'e'.repeat(101) }),
      'exerciseId',
      '101-char exerciseId',
    );
  });

  it.each(STRENGTH_FORM_VALUES)('accepts form %s', (form) => {
    expectAccepts(strengthExerciseReviewSchema, minimalExerciseReview({ form }), `form ${form}`);
  });

  it.each(STRENGTH_DIFFICULTY_VALUES)('accepts difficulty %s', (difficulty) => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ difficulty }),
      `difficulty ${difficulty}`,
    );
  });

  it('rejects an unknown key and non-object input', () => {
    expectUnrecognizedKey(
      strengthExerciseReviewSchema,
      { ...minimalExerciseReview(), name: 'Goblet squat' },
      'name',
      '',
      'unknown exercise-review key',
    );
    expectRejects(strengthExerciseReviewSchema, null, 'null exercise review');
    expectRejects(strengthExerciseReviewSchema, [], 'array exercise review');
  });

  it('reuses the F04 strengthSetSchema shape (no second set definition)', () => {
    const issues = expectRejects(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ sets: [{ setNo: 1, reps: 5, done: true }] }),
      'set missing required fields',
    );
    const paths = issues.map((issue) => issue.path.join('.'));
    expect(paths.some((path) => path.startsWith('sets.0.'))).toBe(true);
    expect(paths).toContain('sets.0.plannedReps');
    expect(paths).toContain('sets.0.weightKg');
  });
});

describe('AC-F09-10 — strengthReviewSchema', () => {
  it('declares exactly the §5 fields plus the record envelope', () => {
    expect(shapeKeys(strengthReviewSchema)).toEqual([...STRENGTH_REVIEW_KEYS].sort());
  });

  it('parses template A with two exercises and energyBefore 2', () => {
    const parsed = parsedOf(
      strengthReviewSchema,
      strengthReviewFixture(),
      'strength review',
    ) as Record<string, unknown>;
    expect(parsed.template).toBe('A');
    expect((parsed.exercises as unknown[]).length).toBe(2);
    expect(parsed.energyBefore).toBe(2);
    expect(parsed.strengthFeel).toBe(3);
  });

  it.each(TEMPLATES)('accepts template %s', (template) => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ template }),
      `template ${template}`,
    );
  });

  it('accepts an absent energyBefore and an absent note', () => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ energyBefore: undefined, note: undefined }),
      'minimal strength review',
    );
  });

  it('rejects template D and energyBefore 0/6/2.5', () => {
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ template: 'D' }),
      'template',
      'template D',
    );
    for (const energyBefore of [0, 6, 2.5]) {
      expectIssueAtPath(
        strengthReviewSchema,
        strengthReviewFixture({ energyBefore }),
        'energyBefore',
        `energyBefore ${energyBefore}`,
      );
    }
  });

  it('rejects strengthFeel 0/6 and rpe 0/11', () => {
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ strengthFeel: 0 }),
      'strengthFeel',
      'strengthFeel 0',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ strengthFeel: 6 }),
      'strengthFeel',
      'strengthFeel 6',
    );
    expectIssueAtPath(strengthReviewSchema, strengthReviewFixture({ rpe: 0 }), 'rpe', 'rpe 0');
    expectIssueAtPath(strengthReviewSchema, strengthReviewFixture({ rpe: 11 }), 'rpe', 'rpe 11');
  });

  it('accepts four strength challenges and rejects five, a duplicate and a run id', () => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ challenges: STRENGTH_CHALLENGE_IDS.slice(0, 4) }),
      'four strength challenges',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ challenges: STRENGTH_CHALLENGE_IDS.slice(0, 5) }),
      'challenges',
      'five strength challenges',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ challenges: ['grip', 'grip'] }),
      'challenges',
      'duplicate strength challenge',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ challenges: ['legs_heavy'] }),
      'challenges.0',
      'run challenge in a strength review',
    );
  });

  it.each(STRENGTH_CHALLENGE_IDS)('accepts strength challenge %s', (challenge) => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ challenges: [challenge] }),
      `challenge ${challenge}`,
    );
  });

  it('rejects a non-ULID plannedSessionId, an impossible date and negative lateByHours', () => {
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ plannedSessionId: 'nope' }),
      'plannedSessionId',
      'bad plannedSessionId',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ date: '2026-13-01' }),
      'date',
      'month 13',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ lateByHours: -1 }),
      'lateByHours',
      'negative lateByHours',
    );
  });

  it('accepts a non-null plannedSessionId', () => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ plannedSessionId: VALID_ULID }),
      'linked plannedSessionId',
    );
  });

  it('requires plannedSessionId to be present (nullable, not optional)', () => {
    const value = strengthReviewFixture();
    delete value.plannedSessionId;
    expectIssueAtPath(strengthReviewSchema, value, 'plannedSessionId', 'absent plannedSessionId');
  });

  it("rejects painLabel 'pain' with no entries and a non-derived painLevel", () => {
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ painLabel: 'pain', pain: [], painLevel: 'none' }),
      'pain',
      'pain label without entries',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({
        painLabel: 'niggle',
        pain: [fullPainEntry({ severity: 4, character: 'ache', effect: 'none' })],
        painLevel: 'niggle',
      }),
      'painLevel',
      'severity 4 stored as niggle',
    );
  });

  it('accepts three pain entries and rejects four', () => {
    const entries = (count: number) =>
      Array.from({ length: count }, (_, index) =>
        fullPainEntry({ severity: index, character: 'ache', effect: 'none' }),
      );
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ painLabel: 'niggle', pain: entries(3), painLevel: 'niggle' }),
      'three pain entries',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ painLabel: 'niggle', pain: entries(4), painLevel: 'niggle' }),
      'pain',
      'four pain entries',
    );
  });

  it('accepts 30 exercises and rejects 31, reporting a nested broken exercise', () => {
    const exercises = (count: number) =>
      Array.from({ length: count }, (_, index) =>
        validExerciseReview({ exerciseId: `exercise-${index}` }),
      );
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ exercises: exercises(30) }),
      '30 exercises',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ exercises: exercises(31) }),
      'exercises',
      '31 exercises',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({
        exercises: [{ exerciseId: 'goblet-squat', skipped: true, sets: [] }],
      }),
      'exercises.0.skipReason',
      'nested skipped exercise without reason',
    );
  });

  it('rejects a 500-character note, an unknown key and a bad updatedAt', () => {
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ note: 'x'.repeat(500) }),
      'note',
      '500-char note',
    );
    expectUnrecognizedKey(
      strengthReviewSchema,
      strengthReviewFixture({ sessionDate: '2026-12-07' }),
      'sessionDate',
      '',
      'run-review key on a strength review',
    );
    expectIssueAtPath(
      strengthReviewSchema,
      strengthReviewFixture({ updatedAt: '2026-12-07 09:00' }),
      'updatedAt',
      'bad updatedAt',
    );
  });

  it('strips control characters and keeps HTML as text in the note', () => {
    const parsed = parsedOf(
      strengthReviewSchema,
      strengthReviewFixture({ note: '<b>ok</b>\u0000\u0007' }),
      'html strength note',
    ) as Record<string, unknown>;
    expect(parsed.note).toBe('<b>ok</b>');
  });

  it('rejects non-object input', () => {
    expectRejects(strengthReviewSchema, 'review', 'string strength review');
    expectRejects(strengthReviewSchema, null, 'null strength review');
  });

  it('requires the envelope fields', () => {
    for (const key of ENVELOPE_KEYS) {
      const value = strengthReviewFixture();
      delete value[key];
      expectRejects(strengthReviewSchema, value, `missing envelope ${key}`);
    }
  });
});

describe('AC-F09-11 — nextDayFollowUpSchema', () => {
  it('declares exactly the §5 fields plus the record envelope', () => {
    expect(shapeKeys(nextDayFollowUpSchema)).toEqual([...NEXT_DAY_FOLLOW_UP_KEYS].sort());
  });

  it("parses legSoreness 2 with areas ['quads','calves']", () => {
    const parsed = parsedOf(
      nextDayFollowUpSchema,
      nextDayFixture(),
      'next-day follow-up',
    ) as Record<string, unknown>;
    expect(parsed.legSoreness).toBe(2);
    expect(parsed.areas).toEqual(['quads', 'calves']);
  });

  it('accepts absent areas and legSoreness 0/3', () => {
    expectAccepts(nextDayFollowUpSchema, nextDayFixture({ areas: undefined }), 'absent areas');
    expectAccepts(nextDayFollowUpSchema, nextDayFixture({ legSoreness: 0 }), 'soreness 0');
    expectAccepts(nextDayFollowUpSchema, nextDayFixture({ legSoreness: 3 }), 'soreness 3');
  });

  it('accepts every next-day area', () => {
    for (const area of NEXT_DAY_AREAS) {
      expectAccepts(nextDayFollowUpSchema, nextDayFixture({ areas: [area] }), `area ${area}`);
    }
  });

  it('accepts five areas and rejects six and duplicates', () => {
    expectAccepts(
      nextDayFollowUpSchema,
      nextDayFixture({ areas: [...NEXT_DAY_AREAS] }),
      'five areas',
    );
    expectIssueAtPath(
      nextDayFollowUpSchema,
      nextDayFixture({ areas: [...NEXT_DAY_AREAS, 'other'] }),
      'areas',
      'six areas',
    );
    expectIssueAtPath(
      nextDayFollowUpSchema,
      nextDayFixture({ areas: ['quads', 'quads'] }),
      'areas',
      'duplicate areas',
    );
  });

  it('rejects legSoreness 4/-1/2.5', () => {
    for (const legSoreness of [4, -1, 2.5]) {
      expectIssueAtPath(
        nextDayFollowUpSchema,
        nextDayFixture({ legSoreness }),
        'legSoreness',
        `soreness ${legSoreness}`,
      );
    }
  });

  it("rejects the wrong vocabulary 'quad' on the nested path", () => {
    expectIssueAtPath(
      nextDayFollowUpSchema,
      nextDayFixture({ areas: ['quad'] }),
      'areas.0',
      'area quad',
    );
  });

  it('rejects a non-ULID strengthReviewId, a bad date and an extra key', () => {
    expectIssueAtPath(
      nextDayFollowUpSchema,
      nextDayFixture({ strengthReviewId: 'nope' }),
      'strengthReviewId',
      'bad strengthReviewId',
    );
    expectIssueAtPath(
      nextDayFollowUpSchema,
      nextDayFixture({ date: '2026-02-30' }),
      'date',
      'impossible date',
    );
    expectUnrecognizedKey(
      nextDayFollowUpSchema,
      nextDayFixture({ note: 'sore' }),
      'note',
      '',
      'extra follow-up key',
    );
  });

  it('rejects non-object input', () => {
    expectRejects(nextDayFollowUpSchema, 42, 'numeric follow-up');
    expectRejects(nextDayFollowUpSchema, undefined, 'undefined follow-up');
  });
});

describe('AC-F09-12 — weeklyReviewSchema', () => {
  it('declares exactly the §5 fields plus the record envelope', () => {
    expect(shapeKeys(weeklyReviewSchema)).toEqual([...WEEKLY_REVIEW_KEYS].sort());
  });

  it('parses weekNo 12 with energy 3 and motivation 4', () => {
    const parsed = parsedOf(weeklyReviewSchema, weeklyReviewFixture(), 'weekly review') as Record<
      string,
      unknown
    >;
    expect(parsed.weekNo).toBe(12);
    expect(parsed.energy).toBe(3);
    expect(parsed.motivation).toBe(4);
  });

  it('accepts the optional blocks present and absent', () => {
    expectAccepts(
      weeklyReviewSchema,
      weeklyReviewFixture({ sleepAvg: 1, stress: 5 }),
      'optional present',
    );
    expectAccepts(
      weeklyReviewSchema,
      weeklyReviewFixture({
        sleepAvg: undefined,
        stress: undefined,
        topChallenge: undefined,
        note: undefined,
      }),
      'optional absent',
    );
  });

  it('accepts weekNo 1 and 104, and rejects 0/105/12.5/-1', () => {
    expectAccepts(weeklyReviewSchema, weeklyReviewFixture({ weekNo: 1 }), 'weekNo 1');
    expectAccepts(weeklyReviewSchema, weeklyReviewFixture({ weekNo: 104 }), 'weekNo 104');
    for (const weekNo of [0, 105, 12.5, -1]) {
      expectIssueAtPath(
        weeklyReviewSchema,
        weeklyReviewFixture({ weekNo }),
        'weekNo',
        `weekNo ${weekNo}`,
      );
    }
  });

  it('accepts energy/motivation 1 and 5 and rejects 0 and 6', () => {
    for (const value of [1, 5]) {
      expectAccepts(weeklyReviewSchema, weeklyReviewFixture({ energy: value }), `energy ${value}`);
      expectAccepts(
        weeklyReviewSchema,
        weeklyReviewFixture({ motivation: value }),
        `motivation ${value}`,
      );
    }
    expectIssueAtPath(weeklyReviewSchema, weeklyReviewFixture({ energy: 6 }), 'energy', 'energy 6');
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ motivation: 0 }),
      'motivation',
      'motivation 0',
    );
    expectIssueAtPath(weeklyReviewSchema, weeklyReviewFixture({ energy: 0 }), 'energy', 'energy 0');
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ motivation: 6 }),
      'motivation',
      'motivation 6',
    );
  });

  it('rejects stress 5.5 and sleepAvg 0', () => {
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ stress: 5.5 }),
      'stress',
      'stress 5.5',
    );
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ sleepAvg: 0 }),
      'sleepAvg',
      'sleepAvg 0',
    );
  });

  it('rejects an unknown topChallenge and a strength-only id', () => {
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ topChallenge: 'not_a_challenge' }),
      'topChallenge',
      'unknown topChallenge',
    );
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ topChallenge: 'grip' }),
      'topChallenge',
      'strength challenge as topChallenge',
    );
  });

  it.each(CHALLENGE_IDS)('accepts run challenge %s as topChallenge', (topChallenge) => {
    expectAccepts(
      weeklyReviewSchema,
      weeklyReviewFixture({ topChallenge }),
      `topChallenge ${topChallenge}`,
    );
  });

  it('accepts a 200-character note and rejects 500', () => {
    expectAccepts(
      weeklyReviewSchema,
      weeklyReviewFixture({ note: 'n'.repeat(200) }),
      '200-char note',
    );
    expectIssueAtPath(
      weeklyReviewSchema,
      weeklyReviewFixture({ note: 'n'.repeat(500) }),
      'note',
      '500-char note',
    );
  });

  it('strips control characters, keeps HTML as text and rejects an extra key', () => {
    const parsed = parsedOf(
      weeklyReviewSchema,
      weeklyReviewFixture({ note: '<script>alert(1)</script>\u0000' }),
      'html weekly note',
    ) as Record<string, unknown>;
    expect(parsed.note).toBe('<script>alert(1)</script>');
    expectUnrecognizedKey(
      weeklyReviewSchema,
      weeklyReviewFixture({ weekNumber: 12 }),
      'weekNumber',
      '',
      'unknown weekly key',
    );
  });

  it('rejects non-object input', () => {
    expectRejects(weeklyReviewSchema, [], 'array weekly review');
    expectRejects(weeklyReviewSchema, 'week', 'string weekly review');
  });
});

describe('F09 boundaries — empty lists and tombstones', () => {
  it('accepts empty exercises, empty sets and empty areas (the bounds are ceilings only)', () => {
    expectAccepts(strengthReviewSchema, strengthReviewFixture({ exercises: [] }), 'no exercises');
    expectAccepts(
      strengthExerciseReviewSchema,
      { exerciseId: 'goblet-squat', sets: [] },
      'no sets and no effort fields',
    );
    expectAccepts(nextDayFollowUpSchema, nextDayFixture({ areas: [] }), 'no areas');
  });

  it('accepts a tombstoned record (deletedAt set) on every record schema', () => {
    const deletedAt = '2026-12-09T10:00:00.000Z';
    expectAccepts(nextDayFollowUpSchema, nextDayFixture({ deletedAt }), 'tombstoned follow-up');
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ deletedAt }),
      'tombstoned strength',
    );
    expectAccepts(weeklyReviewSchema, weeklyReviewFixture({ deletedAt }), 'tombstoned weekly');
  });
});

describe('REQ-F09-8 — no schema validates the 7-day window or computes lateByHours', () => {
  it('accepts a very late review and a zero-lag review verbatim', () => {
    for (const lateByHours of [0, 168, 720, 8760]) {
      const parsed = parsedOf(
        strengthReviewSchema,
        strengthReviewFixture({ lateByHours }),
        `strength lateByHours ${lateByHours}`,
      ) as Record<string, unknown>;
      expect(parsed.lateByHours).toBe(lateByHours);
    }
  });

  it('does not cross-check reviewedAt against the session date (no clock in the schema)', () => {
    expectAccepts(
      strengthReviewSchema,
      strengthReviewFixture({ reviewedAt: '2026-12-31T23:59:59.000Z', lateByHours: 576 }),
      'late review beyond the 7-day window',
    );
  });
});

describe('AC-F09-9/10 — joint discomfort and pain vocabularies come from §2.2', () => {
  it('accepts every §2.2 body area as a jointDiscomfort area', () => {
    for (const area of BODY_AREAS) {
      expectAccepts(
        strengthExerciseReviewSchema,
        minimalExerciseReview({ jointDiscomfort: { area, severity: 0 } }),
        `jointDiscomfort area ${area}`,
      );
    }
  });

  it('accepts severity 0 and 10 in jointDiscomfort and rejects 4.5', () => {
    expectAccepts(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'knee', severity: 10 } }),
      'severity 10',
    );
    expectIssueAtPath(
      strengthExerciseReviewSchema,
      minimalExerciseReview({ jointDiscomfort: { area: 'knee', severity: 4.5 } }),
      'jointDiscomfort.severity',
      'severity 4.5',
    );
  });
});
