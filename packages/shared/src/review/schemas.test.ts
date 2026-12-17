import { describe, expect, it } from 'vitest';
import type { ZodSafeParseResult } from 'zod';

import * as barrel from '../index';
import { BODY_AREAS, PAIN_EFFECTS } from './enums';
import { derivePainLevel } from './pain';
import type { PainEntryLike } from './pain';
import {
  nextDayFollowUpSchema,
  painEntrySchema,
  runReviewSchema,
  strengthExerciseReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
} from './schemas';
import type {
  NextDayFollowUp,
  PainEntry,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
  WeeklyReview,
} from './schemas';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T18:00:00.000Z',
  updatedAt: '2026-12-06T18:00:00.000Z',
  deletedAt: null,
} as const;

const PLANNED_SESSION_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';
const ACTIVITY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAX';
const STRENGTH_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAY';
const REVIEWED_AT = '2026-12-06T19:30:00.000Z';

const PAIN_ENTRY: PainEntry = {
  area: 'knee',
  side: 'left',
  severity: 3,
  character: 'ache',
  effect: 'none',
};

/** The quick path: `feltStrength` and `rpe` only (Review §4, AC-F09-1). */
const QUICK_REVIEW: RunReview = {
  ...ENVELOPE,
  plannedSessionId: null,
  activityId: null,
  sessionDate: '2026-12-06',
  reviewedAt: REVIEWED_AT,
  lateByHours: 0,
  feltStrength: 3,
  rpe: 6,
  painLabel: 'none',
  pain: [],
  painLevel: 'none',
  challenges: [],
};

/** The standard and extra layers filled in (AC-F09-1). */
const FULL_REVIEW: RunReview = {
  ...QUICK_REVIEW,
  plannedSessionId: PLANNED_SESSION_ID,
  activityId: ACTIVITY_ID,
  lateByHours: 12.5,
  feltStrength: 2,
  rpe: 8,
  completion: 'shortened',
  completionReason: 'tired',
  painLabel: 'niggle',
  pain: [PAIN_ENTRY],
  painLevel: 'niggle',
  legSoreness: 2,
  challenges: ['legs_heavy', 'sleep_stress', 'heat_humidity', 'mental'],
  tank: 'little',
  sleepQuality: 3,
  note: 'Cut the last 2 km short.',
};

/** A skipped review: only the reason, the pain block and the note are asked (§2.1, DR-19). */
const SKIPPED_REVIEW: RunReview = {
  ...QUICK_REVIEW,
  feltStrength: null,
  rpe: null,
  completion: 'skipped',
  completionReason: 'pain',
  note: 'Knee still sore.',
};

const DONE_SET = {
  setNo: 1,
  plannedReps: 8,
  plannedWeightKg: 40,
  reps: 8,
  weightKg: 40,
  done: true,
};

const OPEN_SET = {
  setNo: 2,
  plannedReps: 8,
  plannedWeightKg: 40,
  reps: 0,
  weightKg: 0,
  done: false,
};

const EXERCISE_REVIEW: StrengthExerciseReview = {
  exerciseId: 'romanian_deadlift',
  skipped: false,
  sets: [DONE_SET, OPEN_SET],
  repsInReserve: 2,
  extraSetsPossible: 1,
  form: 'ok',
  difficulty: 'harder',
  jointDiscomfort: { area: 'knee', severity: 5 },
};

const SKIPPED_EXERCISE_REVIEW: StrengthExerciseReview = {
  exerciseId: 'plank',
  skipped: true,
  skipReason: 'time',
  sets: [],
};

const STRENGTH_REVIEW: StrengthReview = {
  ...ENVELOPE,
  plannedSessionId: null,
  date: '2026-12-06',
  template: 'A',
  exercises: [EXERCISE_REVIEW, SKIPPED_EXERCISE_REVIEW],
  strengthFeel: 4,
  rpe: 7,
  energyBefore: 2,
  challenges: ['low_energy', 'grip'],
  painLabel: 'none',
  pain: [],
  painLevel: 'none',
  note: 'Solid session.',
  reviewedAt: REVIEWED_AT,
  lateByHours: 1.5,
};

const FOLLOW_UP: NextDayFollowUp = {
  ...ENVELOPE,
  strengthReviewId: STRENGTH_REVIEW_ID,
  date: '2026-12-07',
  legSoreness: 2,
  areas: ['quads', 'calves'],
};

const WEEKLY_REVIEW: WeeklyReview = {
  ...ENVELOPE,
  weekNo: 12,
  energy: 3,
  motivation: 4,
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/**
 * Assert that a parse result failed and flatten its issues. Every issue must carry a non-empty
 * message (AC-F09-13); the paths are what the UI keys off.
 */
function failures<T>(result: ZodSafeParseResult<T>): Failure[] {
  expect(result.success).toBe(false);
  if (result.success) {
    return [];
  }

  for (const issue of result.error.issues) {
    expect(issue.message.length).toBeGreaterThan(0);
  }

  return result.error.issues.map((issue) => ({
    path: issue.path.map(String),
    message: issue.message,
    keys: issue.code === 'unrecognized_keys' ? [...issue.keys] : [],
  }));
}

/** The offending paths of a failed parse. */
function paths<T>(result: ZodSafeParseResult<T>): string[][] {
  return failures(result).map((failure) => failure.path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(issues: Failure[], parentPath: string[], key: string): void {
  const matches = issues.filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

/** Build `count` pain entries with distinct halves so only the array bound can fail. */
function buildPain(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    ...PAIN_ENTRY,
    side: position % 2 === 0 ? 'left' : 'right',
  }));
}

/** Build a review with `count` pain entries and a matching derived level. */
function reviewWithPain(count: number): unknown {
  const pain = buildPain(count);
  return { ...QUICK_REVIEW, pain, painLabel: 'niggle', painLevel: 'niggle' };
}

describe('painEntrySchema (REQ-F09-1, AC-F09-8)', () => {
  it('exposes exactly the six Section 5 fields and no record envelope', () => {
    expect(Object.keys(painEntrySchema.shape).sort()).toEqual([
      'area',
      'character',
      'effect',
      'severity',
      'side',
      'when',
    ]);
  });

  it('parses an entry with every field and one without the optional fields unchanged', () => {
    const full: PainEntry = {
      area: 'achilles',
      side: 'both',
      severity: 0,
      character: 'stiffness',
      when: 'next_morning',
      effect: 'stopped',
    };
    const minimal: PainEntry = { area: 'other', side: 'right', severity: 10, effect: 'none' };

    expect(painEntrySchema.parse(full)).toEqual(full);
    expect(painEntrySchema.parse(minimal)).toEqual(minimal);
    expect(painEntrySchema.parse(minimal).character).toBeUndefined();
    expect(painEntrySchema.parse(minimal).when).toBeUndefined();
  });

  it('accepts each of the 13 body areas and each of the 4 effects', () => {
    expect(BODY_AREAS).toHaveLength(13);
    expect(PAIN_EFFECTS).toEqual(['none', 'changed_form', 'slowed', 'stopped']);

    for (const area of BODY_AREAS) {
      expect(painEntrySchema.safeParse({ ...PAIN_ENTRY, area }).success, area).toBe(true);
    }

    for (const effect of PAIN_EFFECTS) {
      expect(painEntrySchema.safeParse({ ...PAIN_ENTRY, effect }).success, effect).toBe(true);
    }
  });

  it('accepts the severity bounds 0, 3, 4 and 10', () => {
    for (const severity of [0, 3, 4, 10]) {
      expect(
        painEntrySchema.safeParse({ ...PAIN_ENTRY, severity }).success,
        `severity ${severity}`,
      ).toBe(true);
    }
  });

  it('rejects severity 11, -1, 4.5 and a string, naming the severity path', () => {
    for (const severity of [11, -1, 4.5, '4', null, Number.NaN]) {
      const result = painEntrySchema.safeParse({ ...PAIN_ENTRY, severity });
      expect(result.success, String(severity)).toBe(false);
      expect(paths(result)).toContainEqual(['severity']);
    }
  });

  it('rejects an unknown area, an unknown effect and a missing effect', () => {
    expect(paths(painEntrySchema.safeParse({ ...PAIN_ENTRY, area: 'elbow' }))).toContainEqual([
      'area',
    ]);
    expect(paths(painEntrySchema.safeParse({ ...PAIN_ENTRY, effect: 'numb' }))).toContainEqual([
      'effect',
    ]);

    const { effect, ...withoutEffect } = PAIN_ENTRY;
    expect(effect).toBe('none');
    expect(paths(painEntrySchema.safeParse(withoutEffect))).toContainEqual(['effect']);
  });

  it('rejects null for the optional character and when fields with the field path', () => {
    expect(paths(painEntrySchema.safeParse({ ...PAIN_ENTRY, character: null }))).toContainEqual([
      'character',
    ]);
    expect(paths(painEntrySchema.safeParse({ ...PAIN_ENTRY, when: null }))).toContainEqual([
      'when',
    ]);
  });

  it('rejects an extra key on a pain entry', () => {
    const issues = failures(painEntrySchema.safeParse({ ...PAIN_ENTRY, areaLabel: 'Knee' }));
    expectUnknownKey(issues, [], 'areaLabel');
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'knee', [], [PAIN_ENTRY], true]) {
      expect(() => painEntrySchema.safeParse(value)).not.toThrow();
      expect(painEntrySchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('is assignable to PainEntryLike so derivePainLevel type-checks without a cast', () => {
    const entry: PainEntry = PAIN_ENTRY;
    const like: PainEntryLike = entry;

    expect(like).toEqual(PAIN_ENTRY);
    expect(derivePainLevel([PAIN_ENTRY])).toBe('niggle');
    expect(derivePainLevel([{ ...PAIN_ENTRY, severity: 4 }])).toBe('pain');
  });
});

describe('runReviewSchema — shape and happy path (REQ-F09-2, AC-F09-1)', () => {
  it('exposes exactly the envelope plus the Section 5 run review fields', () => {
    expect(Object.keys(runReviewSchema.shape).sort()).toEqual([
      'activityId',
      'challenges',
      'completion',
      'completionReason',
      'createdAt',
      'deletedAt',
      'feltStrength',
      'id',
      'lateByHours',
      'legSoreness',
      'note',
      'pain',
      'painLabel',
      'painLevel',
      'plannedSessionId',
      'reviewedAt',
      'rpe',
      'schemaVersion',
      'sessionDate',
      'sleepQuality',
      'tank',
      'updatedAt',
    ]);
  });

  it('parses the minimal quick review and returns it unchanged', () => {
    expect(runReviewSchema.safeParse(QUICK_REVIEW).success).toBe(true);
    expect(runReviewSchema.parse(QUICK_REVIEW)).toEqual(QUICK_REVIEW);
  });

  it('parses the full review with completion, reason, pain, soreness, tank, sleep and note', () => {
    expect(runReviewSchema.safeParse(FULL_REVIEW).success).toBe(true);
    expect(runReviewSchema.parse(FULL_REVIEW)).toEqual(FULL_REVIEW);
  });

  it('parses a skipped review with feltStrength and rpe null', () => {
    expect(runReviewSchema.safeParse(SKIPPED_REVIEW).success).toBe(true);

    const parsed = runReviewSchema.parse(SKIPPED_REVIEW);
    expect(parsed.feltStrength).toBeNull();
    expect(parsed.rpe).toBeNull();
    expect(parsed.completion).toBe('skipped');
    expect(parsed.completionReason).toBe('pain');
  });

  it('accepts a null and a present plannedSessionId and activityId', () => {
    expect(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        plannedSessionId: PLANNED_SESSION_ID,
        activityId: ACTIVITY_ID,
      }).success,
    ).toBe(true);
  });

  it('reuses the shared pain entry schema (an entry with a string as character fails)', () => {
    expect(
      paths(
        runReviewSchema.safeParse({ ...FULL_REVIEW, pain: [{ ...PAIN_ENTRY, character: 'x' }] }),
      ),
    ).toContainEqual(['pain', '0', 'character']);
  });
});

describe('runReviewSchema — required fields (AC-F09-2)', () => {
  it('accepts the rpe bounds 1 and 10 and the feltStrength bounds 1 and 5', () => {
    for (const rpe of [1, 10]) {
      expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, rpe }).success, `rpe ${rpe}`).toBe(true);
    }
    for (const feltStrength of [1, 5]) {
      expect(
        runReviewSchema.safeParse({ ...QUICK_REVIEW, feltStrength }).success,
        `feltStrength ${feltStrength}`,
      ).toBe(true);
    }
  });

  it('rejects rpe 0, 11 and 6.5 on the rpe path', () => {
    for (const rpe of [0, 11, 6.5, '6', Number.NaN]) {
      expect(
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, rpe })),
        String(rpe),
      ).toContainEqual(['rpe']);
    }
  });

  it('rejects feltStrength 0, 6 and 3.5 on the feltStrength path', () => {
    for (const feltStrength of [0, 6, 3.5, '3']) {
      expect(
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, feltStrength })),
        String(feltStrength),
      ).toContainEqual(['feltStrength']);
    }
  });

  it('rejects a null feltStrength or rpe unless completion is skipped', () => {
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, feltStrength: null })),
    ).toContainEqual(['feltStrength']);
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, rpe: null }))).toContainEqual([
      'rpe',
    ]);

    for (const completion of ['as_planned', 'shortened', 'extended', 'stopped_early']) {
      const result = runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        completion,
        completionReason: 'tired',
        feltStrength: null,
        rpe: null,
      });
      expect(paths(result), completion).toContainEqual(['feltStrength']);
      expect(paths(result), completion).toContainEqual(['rpe']);
    }
  });

  it('reports both null fields at once with readable messages', () => {
    const issues = failures(
      runReviewSchema.safeParse({ ...QUICK_REVIEW, feltStrength: null, rpe: null }),
    );
    const felt = issues.find((failure) => failure.path[0] === 'feltStrength');
    const effort = issues.find((failure) => failure.path[0] === 'rpe');

    expect(felt?.message).toContain('skipped');
    expect(effort?.message).toContain('skipped');
  });
});

describe('runReviewSchema — completion rules (AC-F09-3)', () => {
  it('accepts every completion value with a reason (or as_planned without one)', () => {
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, completion: 'as_planned' }).success).toBe(
      true,
    );
    expect(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        completion: 'as_planned',
        completionReason: 'heat',
      }).success,
    ).toBe(true);

    for (const completion of ['shortened', 'extended', 'stopped_early', 'skipped']) {
      expect(
        runReviewSchema.safeParse({ ...QUICK_REVIEW, completion, completionReason: 'time' })
          .success,
        completion,
      ).toBe(true);
    }
  });

  it('accepts an absent completion without a reason', () => {
    expect('completion' in QUICK_REVIEW).toBe(false);
    expect('completionReason' in QUICK_REVIEW).toBe(false);
    expect(runReviewSchema.safeParse(QUICK_REVIEW).success).toBe(true);
  });

  it('rejects a non-as_planned completion without a reason on the completionReason path', () => {
    for (const completion of ['shortened', 'extended', 'stopped_early', 'skipped']) {
      const result = runReviewSchema.safeParse({ ...QUICK_REVIEW, completion });
      expect(paths(result), completion).toContainEqual(['completionReason']);
    }
  });

  it('rejects an unknown completion value and an unknown completion reason', () => {
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, completion: 'skipped_late' })),
    ).toContainEqual(['completion']);
    expect(
      paths(
        runReviewSchema.safeParse({
          ...QUICK_REVIEW,
          completion: 'shortened',
          completionReason: 'bored',
        }),
      ),
    ).toContainEqual(['completionReason']);
  });
});

describe('runReviewSchema — challenges (AC-F09-4)', () => {
  it('accepts no challenges and the four-challenge maximum', () => {
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, challenges: [] }).success).toBe(true);
    expect(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        challenges: ['legs_heavy', 'breathing', 'mental', 'other'],
      }).success,
    ).toBe(true);
  });

  it('rejects five challenges on the challenges path', () => {
    const result = runReviewSchema.safeParse({
      ...QUICK_REVIEW,
      challenges: ['legs_heavy', 'breathing', 'mental', 'stomach', 'hydration'],
    });
    expect(paths(result)).toContainEqual(['challenges']);
  });

  it('rejects a duplicated challenge id on the challenges path', () => {
    const result = runReviewSchema.safeParse({
      ...QUICK_REVIEW,
      challenges: ['legs_heavy', 'mental', 'legs_heavy'],
    });
    expect(result.success).toBe(false);
    const duplicate = failures(result).find((failure) => failure.path[0] === 'challenges');
    expect(duplicate?.message).toContain('at most once');
  });

  it('rejects an unknown id and a strength challenge id', () => {
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, challenges: ['legs_heavy_2'] })),
    ).toContainEqual(['challenges', '0']);
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, challenges: ['grip'] })),
    ).toContainEqual(['challenges', '0']);
  });
});

describe('runReviewSchema — pain rules (AC-F09-5, AC-F09-6)', () => {
  it('accepts three pain entries and rejects four on the pain path', () => {
    expect(runReviewSchema.safeParse(reviewWithPain(3)).success).toBe(true);
    expect(paths(runReviewSchema.safeParse(reviewWithPain(4)))).toContainEqual(['pain']);
  });

  it('rejects a niggle or pain label without entries on the pain path', () => {
    for (const painLabel of ['niggle', 'pain']) {
      const result = runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        painLabel,
        pain: [],
        painLevel: painLabel === 'pain' ? 'pain' : 'niggle',
      });
      expect(paths(result), painLabel).toContainEqual(['pain']);
    }
  });

  it('accepts the none label with no entries and the none pain level', () => {
    expect(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        painLabel: 'none',
        pain: [],
        painLevel: 'none',
      }).success,
    ).toBe(true);
  });

  it('rejects a painLevel that is not the derived level', () => {
    const severe: PainEntry = { area: 'shin', side: 'both', severity: 4, effect: 'none' };

    expect(
      paths(
        runReviewSchema.safeParse({
          ...QUICK_REVIEW,
          painLabel: 'niggle',
          pain: [severe],
          painLevel: 'niggle',
        }),
      ),
    ).toContainEqual(['painLevel']);

    expect(
      paths(
        runReviewSchema.safeParse({
          ...QUICK_REVIEW,
          painLabel: 'none',
          pain: [PAIN_ENTRY],
          painLevel: 'none',
        }),
      ),
    ).toContainEqual(['painLevel']);
  });

  it('accepts severity 3 with ache and effect none as a niggle', () => {
    const result = runReviewSchema.safeParse({
      ...QUICK_REVIEW,
      painLabel: 'niggle',
      pain: [{ area: 'knee', side: 'left', severity: 3, character: 'ache', effect: 'none' }],
      painLevel: 'niggle',
    });

    expect(result.success).toBe(true);
    expect(derivePainLevel([{ severity: 3, character: 'ache', effect: 'none' }])).toBe('niggle');
  });

  it('requires the pain level for a sharp character, a slowed or a stopped effect', () => {
    const escalating: PainEntry[] = [
      { area: 'knee', side: 'left', severity: 1, character: 'sharp', effect: 'none' },
      { area: 'calf', side: 'right', severity: 1, character: 'burning', effect: 'none' },
      { area: 'heel', side: 'both', severity: 1, character: 'ache', effect: 'slowed' },
      { area: 'foot_arch', side: 'left', severity: 1, character: 'tightness', effect: 'stopped' },
    ];

    for (const entry of escalating) {
      const base = { ...QUICK_REVIEW, painLabel: 'niggle' as const, pain: [entry] };

      expect(
        paths(runReviewSchema.safeParse({ ...base, painLevel: 'niggle' })),
        entry.effect,
      ).toContainEqual(['painLevel']);
      expect(runReviewSchema.safeParse({ ...base, painLevel: 'pain' }).success, entry.effect).toBe(
        true,
      );
    }
  });

  it('lets the derived level override the user label (niggle label, derived pain)', () => {
    const parsed = runReviewSchema.parse({
      ...QUICK_REVIEW,
      painLabel: 'niggle',
      pain: [{ area: 'knee', side: 'left', severity: 5, character: 'sharp', effect: 'none' }],
      painLevel: 'pain',
    });

    expect(parsed.painLabel).toBe('niggle');
    expect(parsed.painLevel).toBe('pain');
    expect(derivePainLevel(parsed.pain)).toBe('pain');
  });

  it('names the derived level in the painLevel message', () => {
    const issues = failures(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        painLabel: 'niggle',
        pain: [PAIN_ENTRY],
        painLevel: 'pain',
      }),
    );
    const level = issues.find((failure) => failure.path[0] === 'painLevel');

    expect(level?.message).toContain('niggle');
  });
});

describe('runReviewSchema — note and other fields (AC-F09-7)', () => {
  it('accepts a 200-character note and rejects a 201- and a 500-character note', () => {
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, note: 'x'.repeat(200) }).success).toBe(
      true,
    );
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, note: 'x'.repeat(201) })),
    ).toContainEqual(['note']);
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, note: 'x'.repeat(500) })),
    ).toContainEqual(['note']);
  });

  it('strips control characters and keeps newlines and tabs', () => {
    const parsed = runReviewSchema.parse({
      ...QUICK_REVIEW,
      note: 'a\u0000b\u0007c\nd\te\u007f',
    });

    expect(parsed.note).toBe('abc\nd\te');
  });

  it('accepts an HTML note as plain text and returns it unchanged', () => {
    const html = '<script>alert(1)</script>';

    expect(runReviewSchema.parse({ ...QUICK_REVIEW, note: html }).note).toBe(html);
  });

  it('accepts an absent note and rejects a null or non-string note', () => {
    expect('note' in QUICK_REVIEW).toBe(false);
    expect(runReviewSchema.safeParse(QUICK_REVIEW).success).toBe(true);
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, note: null }))).toContainEqual([
      'note',
    ]);
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, note: 42 }))).toContainEqual([
      'note',
    ]);
  });

  it('accepts the legSoreness bounds and rejects 4 and -1', () => {
    for (const legSoreness of [0, 3]) {
      expect(
        runReviewSchema.safeParse({ ...QUICK_REVIEW, legSoreness }).success,
        `legSoreness ${legSoreness}`,
      ).toBe(true);
    }
    for (const legSoreness of [4, -1, 1.5]) {
      expect(
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, legSoreness })),
        String(legSoreness),
      ).toContainEqual(['legSoreness']);
    }
  });

  it('accepts the tank and sleepQuality enums and rejects unknown values', () => {
    for (const tank of ['empty', 'little', 'plenty']) {
      expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, tank }).success, tank).toBe(true);
    }
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, tank: 'full' }))).toContainEqual([
      'tank',
    ]);

    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, sleepQuality: 5 }).success).toBe(true);
    for (const sleepQuality of [0, 6, 2.5]) {
      expect(
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, sleepQuality })),
        String(sleepQuality),
      ).toContainEqual(['sleepQuality']);
    }
  });

  it('stores lateByHours as given: 0 and 8760 pass, -1 and 8760.5 fail', () => {
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, lateByHours: 0 }).success).toBe(true);
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, lateByHours: 8760 }).success).toBe(true);
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, lateByHours: 42.25 }).success).toBe(true);

    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, lateByHours: -1 }))).toContainEqual([
      'lateByHours',
    ]);
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, lateByHours: 8760.5 })),
    ).toContainEqual(['lateByHours']);
  });

  it('rejects a non-ULID session link, an impossible date and a non-UTC instant', () => {
    for (const plannedSessionId of ['not-a-ulid', '01arz3ndektsv4rrffq69g5fav', '']) {
      expect(
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, plannedSessionId })),
        plannedSessionId,
      ).toContainEqual(['plannedSessionId']);
    }
    expect(runReviewSchema.safeParse({ ...QUICK_REVIEW, plannedSessionId: null }).success).toBe(
      true,
    );

    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, activityId: 'not-a-ulid' })),
    ).toContainEqual(['activityId']);
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, sessionDate: '2026-02-30' })),
    ).toContainEqual(['sessionDate']);
    expect(
      paths(
        runReviewSchema.safeParse({ ...QUICK_REVIEW, reviewedAt: '2026-12-06T19:30:00+07:00' }),
      ),
    ).toContainEqual(['reviewedAt']);
  });

  it('rejects a broken envelope, an extra key and a missing envelope field', () => {
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, id: 'not-a-ulid' }))).toContainEqual([
      'id',
    ]);
    expect(paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, schemaVersion: 2 }))).toContainEqual([
      'schemaVersion',
    ]);
    expect(
      paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, deletedAt: undefined })),
    ).toContainEqual(['deletedAt']);

    const { deletedAt, ...withoutDeletedAt } = QUICK_REVIEW;
    expect(deletedAt).toBeNull();
    expect(paths(runReviewSchema.safeParse(withoutDeletedAt))).toContainEqual(['deletedAt']);

    expectUnknownKey(
      failures(runReviewSchema.safeParse({ ...QUICK_REVIEW, mood: 'good' })),
      [],
      'mood',
    );
  });

  it('rejects an own __proto__ key from parsed JSON', () => {
    const json = `${JSON.stringify(QUICK_REVIEW).slice(0, -1)},"__proto__":{"polluted":true}}`;
    const parsed: unknown = JSON.parse(json);

    expectUnknownKey(failures(runReviewSchema.safeParse(parsed)), [], '__proto__');
  });
});

describe('runReviewSchema — failure modes', () => {
  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [
      null,
      undefined,
      42,
      'review',
      [],
      [QUICK_REVIEW],
      true,
      () => FULL_REVIEW,
    ]) {
      expect(() => runReviewSchema.safeParse(value)).not.toThrow();
      expect(runReviewSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('never throws from safeParse on malformed input', () => {
    expect(() => runReviewSchema.safeParse({})).not.toThrow();
    expect(() => runReviewSchema.safeParse('{')).not.toThrow();
    expect(() => runReviewSchema.safeParse({ ...QUICK_REVIEW, pain: 'none' })).not.toThrow();
  });
});

describe('strengthExerciseReviewSchema (REQ-F09-4, AC-F09-9)', () => {
  it('exposes exactly the nine Section 5 fields and no record envelope', () => {
    expect(Object.keys(strengthExerciseReviewSchema.shape).sort()).toEqual([
      'difficulty',
      'exerciseId',
      'extraSetsPossible',
      'form',
      'jointDiscomfort',
      'repsInReserve',
      'sets',
      'skipReason',
      'skipped',
    ]);
  });

  it('parses a full exercise review and a skipped exercise unchanged', () => {
    expect(strengthExerciseReviewSchema.safeParse(EXERCISE_REVIEW).success).toBe(true);
    expect(strengthExerciseReviewSchema.parse(EXERCISE_REVIEW)).toEqual(EXERCISE_REVIEW);
    expect(strengthExerciseReviewSchema.parse(SKIPPED_EXERCISE_REVIEW)).toEqual(
      SKIPPED_EXERCISE_REVIEW,
    );
  });

  it('rejects repsInReserve or extraSetsPossible without a completed set on the sets path', () => {
    for (const field of ['repsInReserve', 'extraSetsPossible'] as const) {
      const result = strengthExerciseReviewSchema.safeParse({
        exerciseId: 'back_squat',
        sets: [OPEN_SET],
        [field]: 1,
      });

      expect(paths(result), field).toContainEqual(['sets']);
    }
  });

  it('accepts repsInReserve and extraSetsPossible with one completed set and empty sets', () => {
    expect(strengthExerciseReviewSchema.safeParse(EXERCISE_REVIEW).success).toBe(true);
    expect(
      strengthExerciseReviewSchema.safeParse({ exerciseId: 'back_squat', sets: [] }).success,
    ).toBe(true);
    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'back_squat',
        sets: [OPEN_SET, DONE_SET],
        repsInReserve: 4,
        extraSetsPossible: 3,
      }).success,
    ).toBe(true);
  });

  it('accepts repsInReserve 0 and 4 and extraSetsPossible 0 and 3', () => {
    for (const repsInReserve of [0, 4]) {
      expect(
        strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, repsInReserve }).success,
        `repsInReserve ${repsInReserve}`,
      ).toBe(true);
    }
    for (const extraSetsPossible of [0, 3]) {
      expect(
        strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, extraSetsPossible }).success,
        `extraSetsPossible ${extraSetsPossible}`,
      ).toBe(true);
    }
  });

  it('rejects repsInReserve 5 and extraSetsPossible 4 on their own paths', () => {
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, repsInReserve: 5 })),
    ).toContainEqual(['repsInReserve']);
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, extraSetsPossible: 4 })),
    ).toContainEqual(['extraSetsPossible']);
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, repsInReserve: 2.5 })),
    ).toContainEqual(['repsInReserve']);
  });

  it('rejects skipped true without a skipReason on the skipReason path', () => {
    const result = strengthExerciseReviewSchema.safeParse({
      exerciseId: 'plank',
      skipped: true,
      sets: [],
    });

    expect(paths(result)).toContainEqual(['skipReason']);
  });

  it('accepts a skipReason without skipped and an absent skipReason', () => {
    expect(strengthExerciseReviewSchema.safeParse({ exerciseId: 'plank', sets: [] }).success).toBe(
      true,
    );
    expect(
      strengthExerciseReviewSchema.safeParse({
        exerciseId: 'plank',
        skipReason: 'tired',
        sets: [],
      }).success,
    ).toBe(true);
    expect(
      paths(
        strengthExerciseReviewSchema.safeParse({
          exerciseId: 'plank',
          skipReason: 'ill',
          sets: [],
        }),
      ),
    ).toContainEqual(['skipReason']);
  });

  it('accepts jointDiscomfort null, absent and a real area with severity 5', () => {
    expect(
      strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, jointDiscomfort: null }).success,
    ).toBe(true);

    const { jointDiscomfort, ...withoutDiscomfort } = EXERCISE_REVIEW;
    expect(jointDiscomfort).toEqual({ area: 'knee', severity: 5 });
    expect(strengthExerciseReviewSchema.safeParse(withoutDiscomfort).success).toBe(true);
    expect(
      strengthExerciseReviewSchema.safeParse({
        ...EXERCISE_REVIEW,
        jointDiscomfort: { area: 'knee', severity: 5 },
      }).success,
    ).toBe(true);
  });

  it('rejects jointDiscomfort severity 11 and an unknown area', () => {
    expect(
      paths(
        strengthExerciseReviewSchema.safeParse({
          ...EXERCISE_REVIEW,
          jointDiscomfort: { area: 'knee', severity: 11 },
        }),
      ),
    ).toContainEqual(['jointDiscomfort', 'severity']);
    expect(
      paths(
        strengthExerciseReviewSchema.safeParse({
          ...EXERCISE_REVIEW,
          jointDiscomfort: { area: 'elbow', severity: 5 },
        }),
      ),
    ).toContainEqual(['jointDiscomfort', 'area']);
    expectUnknownKey(
      failures(
        strengthExerciseReviewSchema.safeParse({
          ...EXERCISE_REVIEW,
          jointDiscomfort: { area: 'knee', severity: 5, side: 'left' },
        }),
      ),
      ['jointDiscomfort'],
      'side',
    );
  });

  it('accepts the 20-set maximum and rejects 21 sets', () => {
    const build = (count: number): unknown => ({
      exerciseId: 'back_squat',
      sets: Array.from({ length: count }, (_unused, position) => ({
        ...DONE_SET,
        setNo: (position % 20) + 1,
      })),
    });

    expect(strengthExerciseReviewSchema.safeParse(build(20)).success).toBe(true);
    expect(paths(strengthExerciseReviewSchema.safeParse(build(21)))).toContainEqual(['sets']);
  });

  it('rejects an unknown form or difficulty, an extra key and an empty exercise id', () => {
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, form: 'sloppy' })),
    ).toContainEqual(['form']);
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, difficulty: 'same' })),
    ).toContainEqual(['difficulty']);
    expect(
      paths(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, exerciseId: '' })),
    ).toContainEqual(['exerciseId']);
    expect(
      paths(
        strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, exerciseId: 'x'.repeat(101) }),
      ),
    ).toContainEqual(['exerciseId']);

    expectUnknownKey(
      failures(strengthExerciseReviewSchema.safeParse({ ...EXERCISE_REVIEW, name: 'RDL' })),
      [],
      'name',
    );
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'squat', [], [EXERCISE_REVIEW], true]) {
      expect(() => strengthExerciseReviewSchema.safeParse(value)).not.toThrow();
      expect(strengthExerciseReviewSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('strengthReviewSchema (REQ-F09-5, AC-F09-10)', () => {
  it('exposes exactly the envelope plus the Section 5 strength review fields', () => {
    expect(Object.keys(strengthReviewSchema.shape).sort()).toEqual([
      'challenges',
      'createdAt',
      'date',
      'deletedAt',
      'energyBefore',
      'exercises',
      'id',
      'lateByHours',
      'note',
      'pain',
      'painLabel',
      'painLevel',
      'plannedSessionId',
      'reviewedAt',
      'rpe',
      'schemaVersion',
      'strengthFeel',
      'template',
      'updatedAt',
    ]);
  });

  it('parses a template A review with two exercises and energyBefore 2 unchanged', () => {
    expect(strengthReviewSchema.safeParse(STRENGTH_REVIEW).success).toBe(true);
    expect(strengthReviewSchema.parse(STRENGTH_REVIEW)).toEqual(STRENGTH_REVIEW);
  });

  it('accepts every template value, an absent energyBefore and an absent note', () => {
    for (const template of ['A', 'B', 'C'] as const) {
      expect(
        strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, template }).success,
        template,
      ).toBe(true);
    }

    const { energyBefore, note, ...withoutOptionals } = STRENGTH_REVIEW;
    expect(energyBefore).toBe(2);
    expect(note).toBe('Solid session.');
    expect(strengthReviewSchema.safeParse(withoutOptionals).success).toBe(true);
  });

  it('rejects an unknown template and energyBefore 0 or 6', () => {
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, template: 'D' })),
    ).toContainEqual(['template']);

    for (const energyBefore of [0, 6, 2.5]) {
      expect(
        paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, energyBefore })),
        String(energyBefore),
      ).toContainEqual(['energyBefore']);
    }
  });

  it('rejects the strengthFeel and rpe bounds', () => {
    for (const strengthFeel of [0, 6]) {
      expect(
        paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, strengthFeel })),
        `strengthFeel ${strengthFeel}`,
      ).toContainEqual(['strengthFeel']);
    }
    for (const rpe of [0, 11]) {
      expect(
        paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, rpe })),
        `rpe ${rpe}`,
      ).toContainEqual(['rpe']);
    }
  });

  it('accepts four strength challenges and rejects five, a duplicate and a run challenge id', () => {
    expect(
      strengthReviewSchema.safeParse({
        ...STRENGTH_REVIEW,
        challenges: ['low_energy', 'grip', 'balance', 'other'],
      }).success,
    ).toBe(true);

    expect(
      paths(
        strengthReviewSchema.safeParse({
          ...STRENGTH_REVIEW,
          challenges: ['low_energy', 'grip', 'balance', 'form_breaking', 'motivation'],
        }),
      ),
    ).toContainEqual(['challenges']);

    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, challenges: ['grip', 'grip'] })),
    ).toContainEqual(['challenges']);

    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, challenges: ['legs_heavy'] })),
    ).toContainEqual(['challenges', '0']);
  });

  it('rejects a non-ULID plannedSessionId, a bad date and lateByHours -1', () => {
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, plannedSessionId: 'not-a-ulid' })),
    ).toContainEqual(['plannedSessionId']);
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, date: '2026-13-01' })),
    ).toContainEqual(['date']);
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, lateByHours: -1 })),
    ).toContainEqual(['lateByHours']);
  });

  it('rejects a pain label without entries and a painLevel that is not derived', () => {
    expect(
      paths(
        strengthReviewSchema.safeParse({
          ...STRENGTH_REVIEW,
          painLabel: 'pain',
          pain: [],
          painLevel: 'pain',
        }),
      ),
    ).toContainEqual(['pain']);

    expect(
      paths(
        strengthReviewSchema.safeParse({
          ...STRENGTH_REVIEW,
          painLabel: 'niggle',
          pain: [{ area: 'knee', side: 'left', severity: 6, effect: 'none' }],
          painLevel: 'niggle',
        }),
      ),
    ).toContainEqual(['painLevel']);
  });

  it('accepts three pain entries and rejects four', () => {
    expect(
      strengthReviewSchema.safeParse({
        ...STRENGTH_REVIEW,
        painLabel: 'niggle',
        pain: buildPain(3),
        painLevel: 'niggle',
      }).success,
    ).toBe(true);
    expect(
      paths(
        strengthReviewSchema.safeParse({
          ...STRENGTH_REVIEW,
          painLabel: 'niggle',
          pain: buildPain(4),
          painLevel: 'niggle',
        }),
      ),
    ).toContainEqual(['pain']);
  });

  it('accepts 30 exercises and rejects 31 and a broken nested exercise', () => {
    const build = (count: number): unknown => ({
      ...STRENGTH_REVIEW,
      exercises: Array.from({ length: count }, (_unused, position) => ({
        ...EXERCISE_REVIEW,
        exerciseId: `exercise_${position + 1}`,
      })),
    });

    expect(strengthReviewSchema.safeParse(build(30)).success).toBe(true);
    expect(paths(strengthReviewSchema.safeParse(build(31)))).toContainEqual(['exercises']);
    expect(
      paths(
        strengthReviewSchema.safeParse({
          ...STRENGTH_REVIEW,
          exercises: [{ exerciseId: 'plank', skipped: true, sets: [] }],
        }),
      ),
    ).toContainEqual(['exercises', '0', 'skipReason']);
  });

  it('rejects a 500-character note, an unknown key and a broken envelope', () => {
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, note: 'x'.repeat(500) })),
    ).toContainEqual(['note']);
    expectUnknownKey(
      failures(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, weekNo: 1 })),
      [],
      'weekNo',
    );
    expect(
      paths(strengthReviewSchema.safeParse({ ...STRENGTH_REVIEW, updatedAt: '2026-12-06' })),
    ).toContainEqual(['updatedAt']);
  });

  it('strips control characters and keeps HTML notes as text', () => {
    const parsed = strengthReviewSchema.parse({
      ...STRENGTH_REVIEW,
      note: '<b>ok</b>\u0000\u0001',
    });

    expect(parsed.note).toBe('<b>ok</b>');
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'strength', [], true]) {
      expect(() => strengthReviewSchema.safeParse(value)).not.toThrow();
      expect(strengthReviewSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('nextDayFollowUpSchema (REQ-F09-6, AC-F09-11)', () => {
  it('exposes exactly the envelope plus the Section 5 follow-up fields', () => {
    expect(Object.keys(nextDayFollowUpSchema.shape).sort()).toEqual([
      'areas',
      'createdAt',
      'date',
      'deletedAt',
      'id',
      'legSoreness',
      'schemaVersion',
      'strengthReviewId',
      'updatedAt',
    ]);
  });

  it('parses legSoreness 2 with the quads and calves areas unchanged', () => {
    expect(nextDayFollowUpSchema.safeParse(FOLLOW_UP).success).toBe(true);
    expect(nextDayFollowUpSchema.parse(FOLLOW_UP)).toEqual(FOLLOW_UP);
  });

  it('accepts an absent area list, the legSoreness bounds and the five areas', () => {
    const { areas, ...withoutAreas } = FOLLOW_UP;
    expect(areas).toEqual(['quads', 'calves']);
    expect(nextDayFollowUpSchema.safeParse(withoutAreas).success).toBe(true);

    for (const legSoreness of [0, 3]) {
      expect(
        nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, legSoreness }).success,
        `legSoreness ${legSoreness}`,
      ).toBe(true);
    }

    expect(
      nextDayFollowUpSchema.safeParse({
        ...FOLLOW_UP,
        areas: ['quads', 'hamstrings', 'glutes', 'calves', 'other'],
      }).success,
    ).toBe(true);
  });

  it('rejects legSoreness 4 and -1 on the legSoreness path', () => {
    for (const legSoreness of [4, -1, 2.5]) {
      expect(
        paths(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, legSoreness })),
        String(legSoreness),
      ).toContainEqual(['legSoreness']);
    }
  });

  it('rejects a wrong-vocabulary area, six areas and duplicate areas', () => {
    expect(
      paths(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, areas: ['quad'] })),
    ).toContainEqual(['areas', '0']);

    expect(
      paths(
        nextDayFollowUpSchema.safeParse({
          ...FOLLOW_UP,
          areas: ['quads', 'hamstrings', 'glutes', 'calves', 'other', 'knee'],
        }),
      ),
    ).toContainEqual(['areas']);

    expect(
      paths(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, areas: ['quads', 'quads'] })),
    ).toContainEqual(['areas']);
  });

  it('rejects a non-ULID strengthReviewId, a bad date and an extra key', () => {
    expect(
      paths(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, strengthReviewId: 'not-a-ulid' })),
    ).toContainEqual(['strengthReviewId']);
    expect(
      paths(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, date: '2026-02-30' })),
    ).toContainEqual(['date']);
    expectUnknownKey(
      failures(nextDayFollowUpSchema.safeParse({ ...FOLLOW_UP, note: 'sore' })),
      [],
      'note',
    );
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'follow', [], true]) {
      expect(() => nextDayFollowUpSchema.safeParse(value)).not.toThrow();
      expect(nextDayFollowUpSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('weeklyReviewSchema (REQ-F09-7, AC-F09-12)', () => {
  it('exposes exactly the envelope plus the Section 5 weekly review fields', () => {
    expect(Object.keys(weeklyReviewSchema.shape).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'energy',
      'id',
      'motivation',
      'note',
      'schemaVersion',
      'sleepAvg',
      'stress',
      'topChallenge',
      'updatedAt',
      'weekNo',
    ]);
  });

  it('parses weekNo 12 with energy 3 and motivation 4 unchanged', () => {
    expect(weeklyReviewSchema.safeParse(WEEKLY_REVIEW).success).toBe(true);
    expect(weeklyReviewSchema.parse(WEEKLY_REVIEW)).toEqual(WEEKLY_REVIEW);
  });

  it('accepts the optional fields present and absent', () => {
    expect(
      weeklyReviewSchema.safeParse({
        ...WEEKLY_REVIEW,
        sleepAvg: 4,
        stress: 2,
        topChallenge: 'sleep_stress',
        note: 'Good week.',
      }).success,
    ).toBe(true);
    for (const field of ['sleepAvg', 'stress', 'topChallenge', 'note']) {
      expect(field in WEEKLY_REVIEW, field).toBe(false);
    }
  });

  it('accepts weekNo 1 and 104 and rejects 0, 105 and 12.5', () => {
    for (const weekNo of [1, 104]) {
      expect(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, weekNo }).success, `${weekNo}`).toBe(
        true,
      );
    }
    for (const weekNo of [0, 105, 12.5]) {
      expect(
        paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, weekNo })),
        String(weekNo),
      ).toContainEqual(['weekNo']);
    }
  });

  it('accepts energy and motivation 1 and 5 and rejects 0 and 6', () => {
    for (const value of [1, 5]) {
      expect(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, energy: value }).success).toBe(true);
      expect(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, motivation: value }).success).toBe(
        true,
      );
    }
    for (const value of [0, 6]) {
      expect(
        paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, energy: value })),
        `energy ${value}`,
      ).toContainEqual(['energy']);
      expect(
        paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, motivation: value })),
        `motivation ${value}`,
      ).toContainEqual(['motivation']);
    }
  });

  it('rejects stress 5.5 and a sleepAvg of 0', () => {
    expect(paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, stress: 5.5 }))).toContainEqual([
      'stress',
    ]);
    expect(paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, sleepAvg: 0 }))).toContainEqual([
      'sleepAvg',
    ]);
  });

  it('rejects an unknown topChallenge and a strength challenge id', () => {
    expect(
      paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, topChallenge: 'not_a_challenge' })),
    ).toContainEqual(['topChallenge']);
    expect(
      paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, topChallenge: 'grip' })),
    ).toContainEqual(['topChallenge']);
  });

  it('accepts a 200-character note and rejects a 500-character note', () => {
    expect(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, note: 'x'.repeat(200) }).success).toBe(
      true,
    );
    expect(
      paths(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, note: 'x'.repeat(500) })),
    ).toContainEqual(['note']);
  });

  it('strips control characters, keeps HTML as text and rejects an extra key', () => {
    const html = '<img src=x onerror=alert(1)>\u0000';

    expect(weeklyReviewSchema.parse({ ...WEEKLY_REVIEW, note: html }).note).toBe(
      '<img src=x onerror=alert(1)>',
    );
    expectUnknownKey(
      failures(weeklyReviewSchema.safeParse({ ...WEEKLY_REVIEW, week: 12 })),
      [],
      'week',
    );
  });

  it('rejects non-object input without throwing', () => {
    for (const value of [null, undefined, 42, 'week', [], true]) {
      expect(() => weeklyReviewSchema.safeParse(value)).not.toThrow();
      expect(weeklyReviewSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('review schemas — error shape (AC-F09-13)', () => {
  it('reports a stable, readable message on each cross-field path', () => {
    const runPaths: [string, string[][], string[]][] = [
      [
        'feltStrength',
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, feltStrength: null })),
        ['feltStrength'],
      ],
      ['rpe', paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, rpe: null })), ['rpe']],
      [
        'completionReason',
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, completion: 'shortened' })),
        ['completionReason'],
      ],
      [
        'pain',
        paths(runReviewSchema.safeParse({ ...QUICK_REVIEW, painLabel: 'niggle' })),
        ['pain'],
      ],
      [
        'painLevel',
        paths(
          runReviewSchema.safeParse({ ...QUICK_REVIEW, pain: [PAIN_ENTRY], painLabel: 'niggle' }),
        ),
        ['painLevel'],
      ],
    ];

    for (const [label, actual, expectedPath] of runPaths) {
      expect(actual, label).toContainEqual(expectedPath);
    }

    expect(
      paths(
        strengthExerciseReviewSchema.safeParse({
          exerciseId: 'plank',
          sets: [OPEN_SET],
          repsInReserve: 1,
        }),
      ),
    ).toContainEqual(['sets']);
  });

  it('reports a non-empty message for every issue of a multiply-invalid review', () => {
    const issues = failures(
      runReviewSchema.safeParse({
        ...QUICK_REVIEW,
        feltStrength: null,
        rpe: null,
        completion: 'shortened',
        painLabel: 'niggle',
        pain: [],
        painLevel: 'pain',
        lateByHours: -1,
        note: 'x'.repeat(201),
        extra: true,
      }),
    );

    expect(issues.length).toBeGreaterThanOrEqual(6);
    for (const issue of issues) {
      expect(issue.message.length).toBeGreaterThan(0);
    }
    expect(issues.some((issue) => issue.keys.includes('extra'))).toBe(true);
  });
});

describe('@coach/shared barrel — F09 review schema exports (REQ-F09-9)', () => {
  it('re-exports the six schemas as the exact module bindings', () => {
    expect(barrel.painEntrySchema).toBe(painEntrySchema);
    expect(barrel.runReviewSchema).toBe(runReviewSchema);
    expect(barrel.strengthExerciseReviewSchema).toBe(strengthExerciseReviewSchema);
    expect(barrel.strengthReviewSchema).toBe(strengthReviewSchema);
    expect(barrel.nextDayFollowUpSchema).toBe(nextDayFollowUpSchema);
    expect(barrel.weeklyReviewSchema).toBe(weeklyReviewSchema);
  });

  it('keeps the six inferred types out of the runtime surface', () => {
    for (const name of [
      'PainEntry',
      'RunReview',
      'StrengthExerciseReview',
      'StrengthReview',
      'NextDayFollowUp',
      'WeeklyReview',
    ]) {
      expect(name in barrel, name).toBe(false);
    }
  });

  it('validates a review through the barrel', () => {
    expect(barrel.runReviewSchema.safeParse(FULL_REVIEW).success).toBe(true);
    expect(barrel.runReviewSchema.safeParse({ ...FULL_REVIEW, rpe: 11 }).success).toBe(false);
    expect(barrel.weeklyReviewSchema.parse(WEEKLY_REVIEW).weekNo).toBe(12);
  });
});
