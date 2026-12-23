/**
 * F02 — the pure run-review form contract (AC-F02-2, AC-F02-3, AC-F02-4,
 * AC-F02-6, AC-F02-8, AC-F02-9, AC-F02-10; REQ-F02-2, REQ-F02-3, REQ-F02-4,
 * REQ-F02-5, REQ-F02-8).
 *
 * Contract under test (card §Interface Contract):
 * - `buildRunReview(form, { services, session, activityId })` returns either
 *   `{ review }` — a record the shared `runReviewSchema` accepts, with `painLevel`
 *   derived by `derivePainLevel`, `lateByHours` from the DR-87 noon anchor,
 *   `reviewedAt` from the injected clock and the envelope filled — or
 *   `{ errors }` and no record;
 * - `canSaveQuick(form)` is true only when both required ratings are set;
 * - `toggleChallenge(ids, id, max = 4)` adds, removes and refuses the fifth;
 * - `painBlockIssues(block)` is pure and total: junk input yields issues, never a
 *   throw.
 *
 * Everything is injected: the clock (`FIXED_NOW` = anchor + 1 h), the zone and a
 * fake store (DR-86). No network, no IndexedDB, no wall clock, no real health
 * data. The derived-pain table is the spec's (§2.2), asserted through the shared
 * helper so the record and the table can never drift.
 */
import { describe, expect, it } from 'vitest';

import {
  CHALLENGE_IDS,
  derivePainLevel,
  runReviewSchema,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';

import * as runFormModule from '../../../apps/web/src/reviews/run/runForm';
import {
  ACTIVITY_ID,
  CONTROL_CHAR_NOTE,
  FIXED_NOW,
  LATE_13H_NOW,
  NOTE_200,
  NOTE_201,
  RUN_TODAY_ID,
  TODAY_ANCHOR,
  ULID_PATTERN,
  XSS_NOTE,
  createFakeReviewStore,
  makeForm,
  makePainEntry,
  makeQuickForm,
  makeServices,
  makeSession,
  requireExport,
  runToday,
  seededIntegers,
} from './f02-fixtures';

/* -------------------------------------------------------------------------- */
/* Contract resolution                                                        */
/* -------------------------------------------------------------------------- */

interface ReviewError {
  readonly path: string;
  readonly message: string;
}

type BuildOutcome = { readonly review: RunReview } | { readonly errors: readonly ReviewError[] };

type BuildRunReview = (
  form: unknown,
  context: { services: unknown; session: PlannedSession; activityId: string | null },
) => BuildOutcome;

const buildRunReview = requireExport<BuildRunReview>(
  runFormModule,
  ['buildRunReview'],
  'buildRunReview',
);

const canSaveQuick = requireExport<(form: unknown) => boolean>(
  runFormModule,
  ['canSaveQuick'],
  'canSaveQuick',
);

const toggleChallenge = requireExport<
  (ids: readonly string[], id: string, max?: number) => string[]
>(runFormModule, ['toggleChallenge'], 'toggleChallenge');

const painBlockIssues = requireExport<(block: unknown) => readonly ReviewError[]>(
  runFormModule,
  ['painBlockIssues'],
  'painBlockIssues',
);

/* -------------------------------------------------------------------------- */
/* Harness                                                                    */
/* -------------------------------------------------------------------------- */

interface BuildOptions {
  readonly now?: string;
  readonly activityId?: string | null;
  readonly session?: PlannedSession;
}

/** A fake store plus the seam bundle, so `buildRunReview` sees the injected clock only. */
function servicesAt(now: string): unknown {
  return makeServices(createFakeReviewStore(), { now });
}

function build(form: unknown, options: BuildOptions = {}): BuildOutcome {
  return buildRunReview(form, {
    services: servicesAt(options.now ?? FIXED_NOW),
    session: options.session ?? runToday(),
    activityId: options.activityId === undefined ? null : options.activityId,
  });
}

/** The review of an outcome, or the refusal that prevented one. */
function reviewOf(outcome: BuildOutcome): RunReview {
  if (!('review' in outcome) || outcome.review === undefined) {
    const errors = 'errors' in outcome ? outcome.errors : [];
    throw new Error(`expected a record, got a refusal: ${JSON.stringify(errors)}`);
  }

  return outcome.review;
}

/** The refusal of an outcome, with every error echoed for diagnostics. */
function errorsOf(outcome: BuildOutcome): readonly ReviewError[] {
  if (!('errors' in outcome) || outcome.errors === undefined) {
    throw new Error(`expected a refusal, got a record: ${JSON.stringify(outcome)}`);
  }

  return outcome.errors;
}

/** Does any error point at `field` (the path or the message)? */
function mentions(errors: readonly ReviewError[], field: RegExp): boolean {
  return errors.some((error) => field.test(error.path) || field.test(error.message));
}

/* -------------------------------------------------------------------------- */
/* AC-F02-2 / REQ-F02-2 — Save is gated on both required fields               */
/* -------------------------------------------------------------------------- */

describe('AC-F02-2 — `canSaveQuick` is true only with both required ratings', () => {
  it('is false on an empty form, false on a partial form, true when both are set', () => {
    expect(canSaveQuick(makeForm()), 'both fields empty').toBe(false);
    expect(canSaveQuick(makeForm({ feltStrength: 3 })), 'only the rating set').toBe(false);
    expect(canSaveQuick(makeForm({ rpe: 6 })), 'only the RPE set').toBe(false);
    expect(canSaveQuick(makeForm({ feltStrength: 3, rpe: 6 })), 'both set').toBe(true);

    // Details without the two required fields still cannot save (Review §2.1).
    expect(
      canSaveQuick(makeForm({ challenges: ['legs_heavy'], tank: 'plenty', note: 'synthetic' })),
      'optional details do not replace a required rating',
    ).toBe(false);
  });

  it('accepts both boundaries (1/1 and 5/10) and lets the schema gate refuse the ranges', () => {
    expect(canSaveQuick(makeQuickForm(1, 1)), 'minimum/minimum').toBe(true);
    expect(canSaveQuick(makeQuickForm(5, 10)), 'maximum/maximum').toBe(true);
    expect(canSaveQuick(makeQuickForm(2, 3)), 'lower band').toBe(true);
    expect(canSaveQuick(makeQuickForm(4, 9)), 'upper band').toBe(true);

    // A partial form never passes, whatever the numbers are (AC-F02-2).
    const partial: readonly [number | null, number | null, string][] = [
      [null, 6, 'no feltStrength'],
      [3, null, 'no rpe'],
      [null, null, 'neither'],
    ];

    for (const [feltStrength, rpe, label] of partial) {
      expect(canSaveQuick(makeQuickForm(feltStrength, rpe)), label).toBe(false);
    }

    // The scale itself is enforced by the shared schema before anything is written
    // (REQ-F02-2), so an out-of-range or fractional value can never reach the store.
    const outOfRange: readonly [number, number, RegExp][] = [
      [0, 6, /feltStrength/i],
      [6, 6, /feltStrength/i],
      [3, 0, /rpe/i],
      [3, 11, /rpe/i],
      [2.5, 6, /feltStrength/i],
      [3, 6.5, /rpe/i],
    ];

    for (const [feltStrength, rpe, field] of outOfRange) {
      const outcome = build(makeQuickForm(feltStrength, rpe));

      expect('review' in outcome, `${String(feltStrength)}/${String(rpe)} must be refused`).toBe(
        false,
      );
      expect(mentions(errorsOf(outcome), field), `${String(feltStrength)}/${String(rpe)}`).toBe(
        true,
      );
    }
  });
});

/* -------------------------------------------------------------------------- */
/* REQ-F02-3 — the challenge cap                                              */
/* -------------------------------------------------------------------------- */

describe('AC-F02-5 / REQ-F02-3 — `toggleChallenge` enforces the max 4 cap', () => {
  it('adds, removes and refuses the fifth challenge (default max 4)', () => {
    expect(toggleChallenge([], 'legs_heavy')).toEqual(['legs_heavy']);
    expect(toggleChallenge(['legs_heavy', 'breathing'], 'breathing')).toEqual(['legs_heavy']);
    expect(toggleChallenge(['legs_heavy'], 'legs_heavy')).toEqual([]);

    const four = ['legs_heavy', 'breathing', 'mental', 'stomach'];
    expect(toggleChallenge(four, 'hydration'), 'the fifth is refused').toEqual(four);
    expect(toggleChallenge(four, 'legs_heavy'), 'deselect still works at the cap').toEqual([
      'breathing',
      'mental',
      'stomach',
    ]);
    expect(toggleChallenge(four, 'hydration', 5), 'an explicit larger cap is respected').toEqual([
      ...four,
      'hydration',
    ]);

    // Purity: the caller's array is never mutated (a draft must not change under it).
    const input = [...four];
    void toggleChallenge(input, 'hydration');
    expect(input).toEqual(four);
  });

  it('keeps length <= max and no duplicates over 200 seeded toggle sequences', () => {
    const picks = seededIntegers(202_612_07, 200, CHALLENGE_IDS.length);
    let state: string[] = [];

    for (const index of picks) {
      const id = CHALLENGE_IDS[index] as string;
      const before = [...state];
      state = toggleChallenge(state, id);

      expect(state.length, `length after selecting ${id}`).toBeLessThanOrEqual(4);
      expect(new Set(state).size, `duplicates after selecting ${id}`).toBe(state.length);
      expect(state.every((value) => (CHALLENGE_IDS as readonly string[]).includes(value))).toBe(
        true,
      );

      const expected = before.includes(id)
        ? before.filter((value) => value !== id)
        : before.length < 4
          ? [...before, id]
          : before;
      expect(state, `state after selecting ${id}`).toEqual(expected);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-10 / REQ-F02-2 — the record a quick save writes                     */
/* -------------------------------------------------------------------------- */

describe('AC-F02-10 — the record carries the envelope, the link and the injected clock', () => {
  it('writes a schema-valid record with the session, the local date and the DR-87 anchor', () => {
    const review = reviewOf(build(makeQuickForm(4, 7)));

    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
    expect(review.feltStrength).toBe(4);
    expect(review.rpe).toBe(7);
    expect(review.painLabel).toBe('none');
    expect(review.painLevel).toBe('none');
    expect(review.pain).toEqual([]);
    expect(review.challenges).toEqual([]);

    expect(review.plannedSessionId).toBe(RUN_TODAY_ID);
    expect(review.sessionDate).toBe('2026-12-07');
    expect(review.reviewedAt).toBe(FIXED_NOW);
    expect(review.lateByHours, 'anchor 05:00Z, reviewed 06:00Z').toBe(1);
    expect(review.schemaVersion).toBe(1);
    expect(review.deletedAt).toBeNull();
    expect(ULID_PATTERN.test(review.id), `id ${review.id}`).toBe(true);
  });

  it('stores the matched activity id, or null when no activity matched', () => {
    expect(reviewOf(build(makeQuickForm(), { activityId: ACTIVITY_ID })).activityId).toBe(
      ACTIVITY_ID,
    );
    expect(reviewOf(build(makeQuickForm(), { activityId: null })).activityId).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-4 — the derived pain level                                          */
/* -------------------------------------------------------------------------- */

describe('AC-F02-4 — `painLevel` is derived, never typed (Review §2.2)', () => {
  const cases: readonly {
    readonly label: 'niggle' | 'pain';
    readonly entry: ReturnType<typeof makePainEntry>;
    readonly expected: 'niggle' | 'pain';
    readonly why: string;
  }[] = [
    {
      label: 'niggle',
      entry: makePainEntry({ severity: 3, character: 'ache', effect: 'none' }),
      expected: 'niggle',
      why: 'severity 3 ache with no effect stays a niggle',
    },
    {
      label: 'niggle',
      entry: makePainEntry({ severity: 4, character: 'ache', effect: 'none' }),
      expected: 'pain',
      why: 'severity 4 crosses REVIEW_CONFIG.pain.painSeverityMin',
    },
    {
      label: 'niggle',
      entry: makePainEntry({ severity: 2, character: 'sharp', effect: 'none' }),
      expected: 'pain',
      why: 'a sharp character escalates even at severity 2',
    },
    {
      label: 'niggle',
      entry: makePainEntry({ severity: 2, character: 'ache', effect: 'slowed' }),
      expected: 'pain',
      why: 'an effect of slowed escalates even at severity 2',
    },
  ];

  it('derives niggle for a severity-3 ache, pain for severity 4, sharp and slowed', () => {
    for (const testCase of cases) {
      const review = reviewOf(
        build(
          makeForm({
            ...makeQuickForm(3, 6),
            painLabel: testCase.label,
            pain: [testCase.entry],
          }),
        ),
      );

      expect(review.painLabel, 'the label the user picked is stored as picked').toBe(
        testCase.label,
      );
      expect(review.painLevel, `the derived level overrides the label: ${testCase.why}`).toBe(
        testCase.expected,
      );
      expect(review.painLevel).toBe(derivePainLevel(review.pain));
      expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* REQ-F02-2 — a refusal writes nothing                                       */
/* -------------------------------------------------------------------------- */

describe('AC-F02-2 — a schema refusal returns errors and no record', () => {
  it('refuses a non-skipped form with no ratings and names both fields', () => {
    const errors = errorsOf(build(makeForm()));

    expect(errors.length).toBeGreaterThan(0);
    expect(mentions(errors, /feltStrength/i), JSON.stringify(errors)).toBe(true);
    expect(mentions(errors, /rpe/i), JSON.stringify(errors)).toBe(true);
    expect('review' in build(makeForm())).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/* REQ-F02-3 — completion reason                                              */
/* -------------------------------------------------------------------------- */

describe('REQ-F02-3 — a completion other than as_planned needs a reason', () => {
  it('refuses "shortened" with no reason and accepts it with one', () => {
    const refused = errorsOf(build(makeForm({ ...makeQuickForm(3, 6), completion: 'shortened' })));

    expect(mentions(refused, /completionReason/i), JSON.stringify(refused)).toBe(true);

    const accepted = reviewOf(
      build(
        makeForm({ ...makeQuickForm(3, 6), completion: 'shortened', completionReason: 'time' }),
      ),
    );

    expect(accepted.completion).toBe('shortened');
    expect(accepted.completionReason).toBe('time');
    expect(runReviewSchema.safeParse(accepted).success).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-8 — the skipped path                                                */
/* -------------------------------------------------------------------------- */

describe('AC-F02-8 — a skipped session saves with a reason and null ratings', () => {
  it('stores feltStrength and rpe as null, stays schema-valid, and refuses a missing reason', () => {
    const review = reviewOf(
      build(makeForm({ completion: 'skipped', completionReason: 'time' }), {
        session: runToday(),
      }),
    );

    expect(review.completion).toBe('skipped');
    expect(review.completionReason).toBe('time');
    expect(review.feltStrength, 'DR-19: a skipped review stores null').toBeNull();
    expect(review.rpe, 'DR-19: a skipped review stores null').toBeNull();
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
    expect(review.plannedSessionId).toBe(RUN_TODAY_ID);

    const errors = errorsOf(build(makeForm({ completion: 'skipped' })));
    expect(mentions(errors, /completionReason/i), JSON.stringify(errors)).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-6 — the note is bounded untrusted text                              */
/* -------------------------------------------------------------------------- */

describe('AC-F02-6 — the note is stored verbatim as text up to 200 characters', () => {
  it('keeps 200 verbatim, a script payload as text, strips control chars and refuses 201', () => {
    const bounded = reviewOf(build({ ...makeQuickForm(3, 6), note: NOTE_200 }));
    expect(bounded.note).toBe(NOTE_200);

    const script = reviewOf(build({ ...makeQuickForm(3, 6), note: XSS_NOTE }));
    expect(script.note, 'the payload is stored as text, never escaped or evaluated').toBe(XSS_NOTE);
    expect(runReviewSchema.safeParse(script).success).toBe(true);

    const cleaned = reviewOf(build({ ...makeQuickForm(3, 6), note: CONTROL_CHAR_NOTE }));
    expect(cleaned.note).toBe('abcd');

    const outcome = build({ ...makeQuickForm(3, 6), note: NOTE_201 });

    if ('errors' in outcome && outcome.errors !== undefined) {
      expect(mentions(outcome.errors, /note/i), JSON.stringify(outcome.errors)).toBe(true);
    } else {
      // The card allows a truncating UI: a stored note may never exceed the bound.
      const note = outcome.review.note ?? '';
      expect(note.length).toBeLessThanOrEqual(200);
      expect(note).toBe(NOTE_201.slice(0, 200));
    }
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-9 — lateByHours is recomputed from the anchor at each save          */
/* -------------------------------------------------------------------------- */

describe('AC-F02-9 — `lateByHours` is computed from the session anchor, not stored input', () => {
  it('recomputes 13 h and 25 h for the same session at two later clocks', () => {
    expect(TODAY_ANCHOR, 'the DR-87 anchor of the 2026-12-07 session').toBe(
      '2026-12-07T05:00:00.000Z',
    );
    expect(reviewOf(build(makeQuickForm(), { now: LATE_13H_NOW })).lateByHours).toBe(13);

    const yesterday = makeSession({ id: RUN_TODAY_ID, date: '2026-12-06' });
    const review = reviewOf(build(makeQuickForm(), { session: yesterday }));

    expect(review.sessionDate).toBe('2026-12-06');
    expect(review.lateByHours).toBe(25);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F02-3 — the pain block gate, pure and total                             */
/* -------------------------------------------------------------------------- */

describe('AC-F02-3 — `painBlockIssues` is total and reports an incomplete block', () => {
  /**
   * The card names the helper and the behaviour, not the block's field names, so the
   * documented shapes are tried (`label`/`entries` is the block's own vocabulary,
   * `painLabel`/`pain` is the record's) and the one that distinguishes a complete
   * entry from an empty labelled block is the one under test.
   */
  const shapes: readonly ((label: string, entries: readonly unknown[]) => unknown)[] = [
    (label, entries) => ({ label, entries }),
    (label, entries) => ({ painLabel: label, pain: entries }),
    (label, entries) => ({ painLabel: label, entries }),
  ];

  function recognisedShape(): (label: string, entries: readonly unknown[]) => unknown {
    for (const shape of shapes) {
      const complete = painBlockIssues(shape('niggle', [makePainEntry()]));
      const empty = painBlockIssues(shape('pain', []));
      if (complete.length === 0 && empty.length > 0) {
        return shape;
      }
    }

    throw new Error('painBlockIssues recognises none of the documented pain-block shapes');
  }

  it('never throws on partial or junk input', () => {
    const junk: readonly unknown[] = [
      undefined,
      null,
      {},
      { label: 'none' },
      { label: 'pain', entries: [] },
      { label: 'pain', entries: [{}] },
      { label: 'pain', entries: 'not-an-array' },
      { entries: [{ area: 'calf' }] },
      { painLabel: 'niggle', pain: [null, 42] },
    ];

    for (const value of junk) {
      expect(() => painBlockIssues(value), JSON.stringify(value)).not.toThrow();
      expect(Array.isArray(painBlockIssues(value)), JSON.stringify(value)).toBe(true);
    }
  });

  it('blocks a "pain" label with no complete entry and allows a complete one', () => {
    const block = recognisedShape();

    expect(painBlockIssues(block('pain', [])).length, '"Pain" with no entry').toBeGreaterThan(0);
    expect(
      painBlockIssues(block('niggle', [{ area: 'calf', side: 'left', severity: 5 }])).length,
      'a niggle without an effect is still incomplete (Review §2.2)',
    ).toBeGreaterThan(0);
    expect(painBlockIssues(block('pain', [makePainEntry()])).length, 'one complete entry').toBe(0);
  });
});
