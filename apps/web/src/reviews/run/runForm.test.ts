import {
  REVIEW_TRANSLATION_EN,
  runReviewSchema,
  type Activity,
  type Plan,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { REVIEW_UI_EN } from '../translation';
import {
  CHALLENGE_LIMIT,
  NOTE_LIMIT,
  PAIN_ENTRY_LIMIT,
  buildRunDraft,
  buildRunReview,
  canSaveQuick,
  canSaveRunReview,
  completePainEntries,
  emptyRunReviewForm,
  formFromDraft,
  formFromReview,
  isSkippedRunReview,
  painBlockIssues,
  painSeverityBand,
  runReviewBlockReason,
  toggleChallenge,
  type RunReviewFormState,
} from './runForm';

/**
 * Unit tests for the pure run review form module (REQ-F02-1 … REQ-F02-8).
 *
 * Everything here is deterministic: the clock and the zone are injected, the session and the
 * activity are synthetic fixtures, and no store, network or timer is involved.
 */

const NOW = '2026-12-06T05:00:00.000Z';
const LATER = '2026-12-07T09:30:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const SESSION_ID = '01J000000000000000000000A1';
const ACTIVITY_ID = '01J000000000000000000000B1';
const REVIEW_ID = '01J000000000000000000000R1';

const SERVICES = { now: () => NOW, timeZone: TIME_ZONE };

const SESSION: PlannedSession = {
  id: SESSION_ID,
  weekNo: 1,
  day: 'sun',
  date: '2026-12-06',
  slot: 'quality',
  kind: 'interval',
  title: 'Intervals',
  plannedDistanceM: 8_000,
  targets: [],
  strengthTemplate: null,
  templateSessionId: null,
};

const ACTIVITY: Activity = {
  id: ACTIVITY_ID,
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  source: 'manual',
  startTime: '2026-12-06T00:30:00.000Z',
  localDate: '2026-12-06',
  distanceM: 8_100,
  movingTimeS: 2_700,
  avgHr: 150,
  maxHr: 170,
  cadence: null,
  elevationGainM: null,
  rpe: null,
  painFlag: false,
  note: null,
  plannedSessionId: SESSION_ID,
  fileSha256: null,
  laps: [],
};

const PLAN: Plan = {
  id: '01J000000000000000000000P1',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'template',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 20,
      isRecovery: false,
      sessions: [SESSION],
    },
  ],
};

function quick(overrides: Partial<RunReviewFormState> = {}): RunReviewFormState {
  return { ...emptyRunReviewForm(), feltStrength: 3, rpe: 5, ...overrides };
}

const PAIN_ENTRY = {
  area: 'calf',
  side: 'left',
  severity: 5,
  character: 'sharp',
  when: 'during',
  effect: 'slowed',
} as const;

describe('the review form starts empty (REQ-F02-1, §1.6 no anchoring)', () => {
  it('AC-F02-2: every field of a fresh form is unanswered', () => {
    const form = emptyRunReviewForm();

    expect(form.feltStrength).toBeNull();
    expect(form.rpe).toBeNull();
    expect(form.completion).toBeNull();
    expect(form.completionReason).toBeNull();
    expect(form.painLabel).toBeNull();
    expect(form.pain).toStrictEqual([]);
    expect(form.legSoreness).toBeNull();
    expect(form.challenges).toStrictEqual([]);
    expect(form.tank).toBeNull();
    expect(form.sleepQuality).toBeNull();
    expect(form.note).toBe('');
  });

  it('AC-F02-2: canSaveQuick is true only with both ratings set', () => {
    expect(canSaveQuick(emptyRunReviewForm())).toBe(false);
    expect(canSaveQuick(quick({ rpe: null }))).toBe(false);
    expect(canSaveQuick(quick({ feltStrength: null }))).toBe(false);
    expect(canSaveQuick(quick())).toBe(true);
  });
});

describe('the save gate (REQ-F02-2/4/5)', () => {
  it('blocks the quick path until both ratings are set', () => {
    expect(runReviewBlockReason(emptyRunReviewForm())).toBe('quick');
    expect(runReviewBlockReason(quick({ rpe: null }))).toBe('quick');
    expect(canSaveRunReview(quick())).toBe(true);
  });

  it('requires a reason when the completion is not as_planned', () => {
    expect(runReviewBlockReason(quick({ completion: 'shortened' }))).toBe('reason');
    expect(runReviewBlockReason(quick({ completion: 'as_planned' }))).toBeNull();
    expect(
      runReviewBlockReason(quick({ completion: 'shortened', completionReason: 'time' })),
    ).toBeNull();
  });

  it('AC-F02-3: blocks a pain label that has no complete entry', () => {
    expect(runReviewBlockReason(quick({ painLabel: 'pain' }))).toBe('pain');
    expect(runReviewBlockReason(quick({ painLabel: 'pain', pain: [PAIN_ENTRY] }))).toBeNull();
  });

  it('AC-F02-6: refuses a note over 200 characters instead of truncating it', () => {
    expect(runReviewBlockReason(quick({ note: 'a'.repeat(NOTE_LIMIT) }))).toBeNull();
    expect(runReviewBlockReason(quick({ note: 'a'.repeat(NOTE_LIMIT + 1) }))).toBe('note');
  });

  it('AC-F02-8: the skipped path needs only a reason and hides the quick fields', () => {
    const skipped = quick({
      completion: 'skipped',
      feltStrength: null,
      rpe: null,
    });

    expect(isSkippedRunReview(skipped)).toBe(true);
    expect(runReviewBlockReason(skipped)).toBe('reason');
    expect(canSaveRunReview({ ...skipped, completionReason: 'tired' })).toBe(true);
    // A skipped form with ratings still set is saved with `null`s; the gate ignores them.
    expect(canSaveRunReview({ ...skipped, feltStrength: 4, completionReason: 'sick' })).toBe(true);
  });
});

describe('painBlockIssues is pure and total (REQ-F02-4)', () => {
  it('AC-F02-3: reports every missing required field of a touched entry', () => {
    const issues = painBlockIssues({ painLabel: 'pain', pain: [{ ...PAIN_ENTRY, area: null }] });

    expect(issues.map((issue) => issue.path)).toStrictEqual(['pain.0.area']);
  });

  it('AC-F02-3: an untouched entry neither blocks nor counts', () => {
    const blank = {
      area: null,
      side: null,
      severity: null,
      character: null,
      when: null,
      effect: null,
    };

    expect(painBlockIssues({ painLabel: null, pain: [blank] })).toStrictEqual([]);
    expect(
      painBlockIssues({ painLabel: 'pain', pain: [blank] }).map((issue) => issue.path),
    ).toStrictEqual(['pain']);
  });

  it('total: a missing, null or malformed block never throws', () => {
    expect(painBlockIssues()).toStrictEqual([]);
    expect(painBlockIssues({ painLabel: 'none' })).toStrictEqual([]);
    expect(painBlockIssues({ pain: null })).toStrictEqual([]);
    // Cast through `unknown`: a stored draft could hold anything, and the helper must survive it.
    const junk = { painLabel: 'pain', pain: [null, 'text', 42] } as unknown as {
      painLabel: 'pain';
      pain: [];
    };

    expect(() => painBlockIssues(junk)).not.toThrow();
    expect(painBlockIssues(junk).length).toBeGreaterThan(0);
  });

  it('boundaries: an out-of-range severity is not a complete answer', () => {
    expect(
      painBlockIssues({ painLabel: 'pain', pain: [{ ...PAIN_ENTRY, severity: 11 }] }).map(
        (issue) => issue.path,
      ),
    ).toStrictEqual(['pain.0.severity']);
    expect(
      painBlockIssues({ painLabel: 'pain', pain: [{ ...PAIN_ENTRY, severity: 0 }] }),
    ).toStrictEqual([]);
  });

  it('boundaries: more than three entries is reported', () => {
    const four = [PAIN_ENTRY, PAIN_ENTRY, PAIN_ENTRY, PAIN_ENTRY];

    expect(
      painBlockIssues({ painLabel: 'pain', pain: four }).map((issue) => issue.path),
    ).toStrictEqual(['pain']);
    expect(PAIN_ENTRY_LIMIT).toBe(3);
  });

  it('completePainEntries keeps only complete entries, capped at three', () => {
    const partial = { ...PAIN_ENTRY, effect: null } as unknown as typeof PAIN_ENTRY;

    expect(completePainEntries(quick({ pain: [PAIN_ENTRY, partial] }))).toStrictEqual([PAIN_ENTRY]);
    expect(
      completePainEntries(quick({ pain: [PAIN_ENTRY, PAIN_ENTRY, PAIN_ENTRY, PAIN_ENTRY] })),
    ).toHaveLength(3);
  });

  it('the severity descriptor band covers 0-10', () => {
    expect([0, 1, 3, 4, 6, 7, 9, 10].map(painSeverityBand)).toStrictEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });
});

describe('toggleChallenge (REQ-F02-3, AC-F02-5)', () => {
  it('adds and removes one id without mutating the input', () => {
    const selected = ['legs_heavy'] as const;
    const added = toggleChallenge(selected, 'breathing');

    expect(added).toStrictEqual(['legs_heavy', 'breathing']);
    expect(toggleChallenge(added, 'breathing')).toStrictEqual(['legs_heavy']);
    expect(selected).toStrictEqual(['legs_heavy']);
  });

  it('AC-F02-5: refuses a fifth id and returns the same array reference', () => {
    const four = ['legs_heavy', 'breathing', 'stomach', 'mental'] as const;
    const refused = toggleChallenge(four, 'hydration');

    expect(CHALLENGE_LIMIT).toBe(4);
    expect(refused).toBe(four);
    expect(refused).toHaveLength(CHALLENGE_LIMIT);
    // Removing a selected chip still works at the cap.
    expect(toggleChallenge(four, 'mental')).toStrictEqual(['legs_heavy', 'breathing', 'stomach']);
  });

  it('honours a custom cap', () => {
    expect(toggleChallenge(['a'], 'b', 1)).toStrictEqual(['a']);
  });
});

describe('buildRunReview (REQ-F02-2/4/7/8)', () => {
  it('AC-F02-10: builds a schema-valid quick record with the injected clock and session', () => {
    const result = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: ACTIVITY_ID,
    });

    if ('errors' in result) {
      throw new Error(`expected a review, got ${JSON.stringify(result.errors)}`);
    }

    const { review } = result;

    expect(runReviewSchema.safeParse(review).success).toBe(true);
    expect(review.plannedSessionId).toBe(SESSION_ID);
    expect(review.activityId).toBe(ACTIVITY_ID);
    expect(review.sessionDate).toBe('2026-12-06');
    expect(review.reviewedAt).toBe(NOW);
    // The DR-87 noon anchor of 2026-12-06 in Asia/Jakarta is 05:00Z, so this review is on time.
    expect(review.lateByHours).toBe(0);
    expect(review.feltStrength).toBe(3);
    expect(review.rpe).toBe(5);
    expect(review.painLabel).toBe('none');
    expect(review.painLevel).toBe('none');
    expect(review.pain).toStrictEqual([]);
    expect(review.challenges).toStrictEqual([]);
    expect(review.completion).toBeUndefined();
    expect(review.note).toBeUndefined();
    // One deterministic id per session: the same target never yields two rows.
    const again = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: ACTIVITY_ID,
    });

    expect('review' in again && again.review.id).toBe(review.id);
  });

  it('AC-F02-10: derives the matched activity from the plan when it is handed in', () => {
    const withMatch = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
      plan: PLAN,
      activities: [ACTIVITY],
    });
    const withoutPlan = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
    });

    expect('review' in withMatch && withMatch.review.activityId).toBe(ACTIVITY_ID);
    expect('review' in withoutPlan && withoutPlan.review.activityId).toBeNull();

    const unmatched = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
      plan: null,
      activities: [ACTIVITY],
    });

    expect('review' in unmatched && unmatched.review.activityId).toBeNull();
  });

  it('AC-F02-4: the pain level is derived from the entries, never from the label', () => {
    const table = [
      { entry: { ...PAIN_ENTRY, severity: 3, character: 'ache', effect: 'none' }, level: 'niggle' },
      { entry: { ...PAIN_ENTRY, severity: 4, character: 'ache', effect: 'none' }, level: 'pain' },
      { entry: { ...PAIN_ENTRY, severity: 2, character: 'sharp', effect: 'none' }, level: 'pain' },
      { entry: { ...PAIN_ENTRY, severity: 2, character: 'ache', effect: 'slowed' }, level: 'pain' },
    ] as const;

    for (const row of table) {
      const form = quick({ painLabel: 'niggle', pain: [row.entry] });
      const result = buildRunReview(form, {
        services: SERVICES,
        session: SESSION,
        activityId: null,
      });

      expect('review' in result && result.review.painLevel).toBe(row.level);
      // The stored label stays the user's pick; the derived level is what overrides it.
      expect('review' in result && result.review.painLabel).toBe('niggle');
    }
  });

  it('AC-F02-8: a skipped review stores null ratings and only the reason', () => {
    const result = buildRunReview(
      quick({ completion: 'skipped', completionReason: 'pain', feltStrength: null, rpe: null }),
      { services: SERVICES, session: SESSION, activityId: null },
    );

    if ('errors' in result) {
      throw new Error(`expected a review, got ${JSON.stringify(result.errors)}`);
    }

    expect(result.review.completion).toBe('skipped');
    expect(result.review.completionReason).toBe('pain');
    expect(result.review.feltStrength).toBeNull();
    expect(result.review.rpe).toBeNull();
    expect(runReviewSchema.safeParse(result.review).success).toBe(true);
  });

  it('AC-F02-6: refuses a 201-character note and a missing rating with issues, not a throw', () => {
    const longNote = buildRunReview(quick({ note: 'a'.repeat(NOTE_LIMIT + 1) }), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
    });
    const noRating = buildRunReview(quick({ feltStrength: null }), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
    });
    const overRange = buildRunReview(quick({ feltStrength: 7 }), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
    });

    expect('errors' in longNote && longNote.errors.map((issue) => issue.path)).toContain('note');
    expect('errors' in noRating && noRating.errors.map((issue) => issue.path)).toContain(
      'feltStrength',
    );
    expect('errors' in overRange && overRange.errors.map((issue) => issue.path)).toContain(
      'feltStrength',
    );
  });

  it('returns issues instead of throwing when the zone or the clock is unusable', () => {
    const badZone = buildRunReview(quick(), {
      services: { now: () => NOW, timeZone: 'Mars/Olympus' },
      session: SESSION,
      activityId: null,
    });
    const badClock = buildRunReview(quick(), {
      services: { now: () => 'not-an-instant', timeZone: TIME_ZONE },
      session: SESSION,
      activityId: null,
    });

    expect('errors' in badZone && badZone.errors.length).toBeGreaterThan(0);
    expect('errors' in badClock && badClock.errors.length).toBeGreaterThan(0);
  });

  it('AC-F02-9: editing keeps id/createdAt, advances updatedAt and recomputes lateByHours', () => {
    const first = buildRunReview(quick(), {
      services: SERVICES,
      session: SESSION,
      activityId: null,
    });

    if ('errors' in first) {
      throw new Error('expected a review');
    }

    const existing: RunReview = { ...first.review, id: REVIEW_ID };
    const later = buildRunReview(quick({ feltStrength: 4, rpe: 7 }), {
      services: { now: () => LATER, timeZone: TIME_ZONE },
      session: SESSION,
      activityId: null,
      existing,
    });

    if ('errors' in later) {
      throw new Error(`expected a review, got ${JSON.stringify(later.errors)}`);
    }

    expect(later.review.id).toBe(REVIEW_ID);
    expect(later.review.createdAt).toBe(existing.createdAt);
    expect(later.review.updatedAt).toBe(LATER);
    expect(later.review.reviewedAt).toBe(LATER);
    expect(later.review.lateByHours).toBeGreaterThan(existing.lateByHours);
    expect(later.review.feltStrength).toBe(4);
  });
});

describe('form mapping (REQ-F02-6/7)', () => {
  const review: RunReview = {
    id: REVIEW_ID,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    plannedSessionId: SESSION_ID,
    activityId: null,
    sessionDate: '2026-12-06',
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    completion: 'shortened',
    completionReason: 'time',
    painLabel: 'pain',
    pain: [PAIN_ENTRY],
    painLevel: 'pain',
    legSoreness: 2,
    challenges: ['legs_heavy'],
    tank: 'little',
    sleepQuality: 3,
    note: 'tight calf',
  };

  it('AC-F02-9: an existing review opens prefilled and round-trips', () => {
    const form = formFromReview(review);

    expect(form).toStrictEqual({
      feltStrength: 3,
      rpe: 6,
      completion: 'shortened',
      completionReason: 'time',
      painLabel: 'pain',
      pain: [PAIN_ENTRY],
      legSoreness: 2,
      challenges: ['legs_heavy'],
      tank: 'little',
      sleepQuality: 3,
      note: 'tight calf',
    });
  });

  it('AC-F02-7: a draft restores the answered fields and ignores strength challenges', () => {
    const form = formFromDraft({
      feltStrength: 4,
      rpe: 8,
      // A draft row is shared by both kinds, so a strength id may appear in it.
      challenges: ['legs_heavy', 'grip'],
      note: 'kept',
    });

    expect(form.feltStrength).toBe(4);
    expect(form.rpe).toBe(8);
    expect(form.challenges).toStrictEqual(['legs_heavy']);
    expect(form.note).toBe('kept');
    expect(form.pain).toStrictEqual([]);
    expect(form.completion).toBeNull();
  });
});

describe('buildRunDraft (REQ-F02-6, DR-86)', () => {
  it('builds one draft row per target with a deterministic id', () => {
    const first = buildRunDraft(quick(), { sessionId: SESSION_ID, now: NOW });
    const second = buildRunDraft(quick({ rpe: 6 }), { sessionId: SESSION_ID, now: NOW });

    expect(first).not.toBeNull();
    expect(first?.targetKey).toBe(`run:${SESSION_ID}`);
    expect(first?.kind).toBe('run');
    expect(first?.id).toBe(second?.id);
    expect(second?.form.rpe).toBe(6);
    // Only answered fields are stored: an untouched form field is absent, not a default.
    expect(second?.form.completion).toBeUndefined();
  });

  it('keeps the previous createdAt across autosaves and truncates the note to 200 characters', () => {
    const previous = buildRunDraft(quick(), { sessionId: SESSION_ID, now: NOW });
    const next = buildRunDraft(quick({ note: `${'a'.repeat(NOTE_LIMIT + 50)}` }), {
      sessionId: SESSION_ID,
      now: LATER,
      previous,
    });

    expect(next?.createdAt).toBe(previous?.createdAt);
    expect(next?.updatedAt).toBe(LATER);
    expect(next?.form.note).toHaveLength(NOTE_LIMIT);
  });

  it('never writes a draft for a form the draft schema cannot hold', () => {
    // A felt-strength value outside 1-5 is not representable, so the draft is refused (fail
    // closed) rather than stored and dropped on restore.
    expect(
      buildRunDraft(quick({ feltStrength: 9 }), { sessionId: SESSION_ID, now: NOW }),
    ).toBeNull();
  });
});

describe('the new chrome keeps one label source (DR-87, DR-89 C)', () => {
  /** Every string of a chrome group (the object and its nested groups flattened). */
  function flattenStrings(values: readonly unknown[]): string[] {
    const strings: string[] = [];

    for (const value of values) {
      if (typeof value === 'string') {
        strings.push(value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string') {
            strings.push(item);
          }
        }
      }
    }

    return strings;
  }

  it('AC-F02-11: no REVIEW_UI_EN value repeats a shared option label', () => {
    const sharedLabels = new Set<string>([
      ...Object.values(REVIEW_TRANSLATION_EN.feltStrength),
      ...Object.values(REVIEW_TRANSLATION_EN.rpeDescriptors),
      ...Object.values(REVIEW_TRANSLATION_EN.painLabels),
      ...Object.values(REVIEW_TRANSLATION_EN.completionValues),
      ...Object.values(REVIEW_TRANSLATION_EN.completionReasons),
      ...Object.values(REVIEW_TRANSLATION_EN.tank),
      ...Object.values(REVIEW_TRANSLATION_EN.legSoreness),
      ...Object.values(REVIEW_TRANSLATION_EN.nextDayAreas),
      ...Object.values(REVIEW_TRANSLATION_EN.challenges).map((challenge) => challenge.label),
    ]);
    const chrome = [
      ...flattenStrings(Object.values(REVIEW_UI_EN.reviewsPage)),
      ...flattenStrings(Object.values(REVIEW_UI_EN.runReview)),
      ...flattenStrings(Object.values(REVIEW_UI_EN.painBlock)),
      ...flattenStrings(Object.values(REVIEW_UI_EN.note)),
    ];

    expect(chrome.length).toBeGreaterThan(20);

    for (const value of chrome) {
      expect(sharedLabels.has(value)).toBe(false);
    }
  });

  it('AC-F02-11: the skip hint and the save labels exist as translated text', () => {
    expect(REVIEW_UI_EN.runReview.addDetails.trim()).not.toBe('');
    expect(REVIEW_UI_EN.runReview.save.trim()).not.toBe('');
    expect(REVIEW_UI_EN.runReview.errorPain.trim()).not.toBe('');
  });
});
