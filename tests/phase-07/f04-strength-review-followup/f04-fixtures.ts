/**
 * F04 — synthetic fixtures and doubles for the 7C after-session review, the next-morning
 * follow-up and the per-exercise previous values + progress chart.
 *
 * Sources, never the implementation: the F04 feature card
 * (`docs/reports/phase-07/features/F04-strength-review-followup.md`: REQ-F04-1..8,
 * AC-F04-1..9), the phase 07 plan §Interface Contracts, DR-83 (no package edit, no new
 * dependency), DR-84 (no new route/nav; `/reviews` + Home cards), DR-86 (the injected
 * services seam, drafts deleted on save), DR-87 (the noon anchor, the translation split),
 * DR-88 (test layout/caps) and DR-92 (`D-07-F03-1`: the stale `/reviews` intro copy is
 * removed here).
 *
 * Determinism (card §Required Test Coverage): every instant, zone, id and store is injected;
 * there is no network, no IndexedDB, no wall clock and no unseeded randomness. The store,
 * plan, review and draft doubles are the F01 ones (a QA-owned sibling suite) and the jsdom
 * helpers are the F02/F03 ones, reused rather than re-written, so the seam an F04 component
 * sees is exactly the seam F01/F02/F03 proved.
 *
 * Anchor arithmetic (`Asia/Jakarta` = UTC+7 all year, reused from F01):
 * - a session dated `2026-12-07` anchors its review clock at local noon
 *   = `2026-12-07T05:00:00.000Z`, so a review written at `FIXED_NOW`
 *   (`2026-12-07T06:00:00.000Z`) stores `lateByHours: 1`;
 * - a session dated `2026-12-06` anchors at `2026-12-06T05:00:00.000Z`, so the same
 *   `FIXED_NOW` stores `lateByHours: 25` — the late case;
 * - a review written at local 13:00 on `2026-12-06` (`REVIEWED_AT_DAY6`) becomes due for its
 *   follow-up at the **next local day** `2026-12-07 00:00` = `2026-12-06T17:00:00.000Z` and
 *   stops being due at exactly 72 h = `2026-12-09T06:00:00.000Z`.
 */
import type { ComponentType } from 'react';
import type {
  NextDayFollowUp,
  PlannedSession,
  StrengthExerciseReview,
  StrengthReview,
  StrengthSet,
  StrengthTemplate,
} from '@coach/shared';

import { zonedInstantFromLocalDate } from '../../../apps/web/src/reviews/pending';
import type { ReviewDraft } from '../../../apps/web/src/reviews/draft';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import type { ReviewStore } from '../../../apps/web/src/reviews/store';
import * as exerciseChartModule from '../../../apps/web/src/reviews/strength/ExerciseChart';
import * as exerciseHistoryModule from '../../../apps/web/src/reviews/strength/ExerciseHistory';
import * as followUpCardModule from '../../../apps/web/src/reviews/strength/FollowUpCard';
import * as followUpModule from '../../../apps/web/src/reviews/strength/followUp';
import * as sessionFormModule from '../../../apps/web/src/reviews/strength/sessionForm';
import * as sessionReviewFieldsModule from '../../../apps/web/src/reviews/strength/SessionReviewFields';
import * as templatesModule from '../../../apps/web/src/reviews/strength/templates';

import {
  CONTROL_CHAR_NOTE,
  DAY_MS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  HOUR_MS,
  ULID_PATTERN,
  XSS_NOTES,
  XSS_TITLE,
  captureSyncThrow,
  createFakeReviewStore,
  flattenStrings,
  makeDraftRow,
  makeFollowUp,
  makePlan,
  makeServices,
  makeSession,
  makeStrengthReview,
  makeStrengthSession,
  matchesTranslationValue,
  runToday,
  type FakeReviewStore,
  type FakeReviewStoreSeed,
} from '../f01-review-data-seam/f01-fixtures';
import { requireExport } from '../f02-run-review/f02-fixtures';

export {
  CONTROL_CHAR_NOTE,
  DAY_MS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  HOUR_MS,
  ULID_PATTERN,
  XSS_NOTES,
  XSS_TITLE,
  captureSyncThrow,
  createFakeReviewStore,
  flattenStrings,
  makeDraftRow,
  makeFollowUp,
  makePlan,
  makeServices,
  makeSession,
  makeStrengthReview,
  makeStrengthSession,
  matchesTranslationValue,
  requireExport,
  runToday,
  zonedInstantFromLocalDate,
};

export type { FakeReviewStore, FakeReviewStoreSeed, ReviewDraft, ReviewServices, ReviewStore };

/** One hostile note payload: it must stay inert text (card §Required Test Coverage). */
export const XSS_NOTE = XSS_NOTES[0];

/* -------------------------------------------------------------------------- */
/* Ids and instants                                                           */
/* -------------------------------------------------------------------------- */

/** The unreviewed strength session dated "today" (pending, 1 h past its noon anchor). */
export const STRENGTH_TODAY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAD';

/** The saved strength review that owns a due follow-up (date `2026-12-06`). */
export const FOLLOW_UP_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FE1';

/** A second strength review, used for the "existing follow-up of another review" case. */
export const SECOND_FOLLOW_UP_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FE2';

/** An older strength review, used for the oldest-first ordering case. */
export const OLDER_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FE3';

/** The follow-up row id of the fixtures. */
export const FOLLOW_UP_ID = '01ARZ3NDEKTSV4RRFFQ69G5FF1';

/** A draft row id for `strength:<id>` so "the draft is deleted on save" is observable. */
export const DRAFT_F04_ID = '01ARZ3NDEKTSV4RRFFQ69G5FC4';

/** Local 13:00 on `2026-12-06` in `Asia/Jakarta`: a review whose follow-up is due next day. */
export const REVIEWED_AT_DAY6 = '2026-12-06T06:00:00.000Z';

/** Local midnight of the **next** local day: `2026-12-07 00:00` in `Asia/Jakarta`. */
export const DUE_FROM_DAY7 = '2026-12-06T17:00:00.000Z';

/** Exactly 72 h after `REVIEWED_AT_DAY6`: the follow-up window's end. */
export const DUE_UNTIL_AFTER_DAY6 = '2026-12-09T06:00:00.000Z';

/** The local date of `FIXED_NOW` in `Asia/Jakarta` — the follow-up record's `date`. */
export const FOLLOW_UP_LOCAL_DATE = '2026-12-07';

/** The three exercise-history / chart review ids (ULID-shaped). */
export const ATTEMPT_RECENT_ID = '01ARZ3NDEKTSV4RRFFQ69G5FG1';
export const ATTEMPT_MIDDLE_ID = '01ARZ3NDEKTSV4RRFFQ69G5FG2';
export const ATTEMPT_OLDEST_ID = '01ARZ3NDEKTSV4RRFFQ69G5FG3';

/* -------------------------------------------------------------------------- */
/* The template library (read from the delivered modules, never re-typed)     */
/* -------------------------------------------------------------------------- */

export interface TemplateExerciseSpec {
  readonly exerciseId: string;
  readonly name: string;
  readonly plannedSets: number;
  readonly plannedReps: number;
  readonly plannedWeightKg: null;
}

/** `templateExercises(template)` — the planned exercises of one template (REQ-F03-1). */
export const templateExercises = requireExport<
  (template: StrengthTemplate) => readonly TemplateExerciseSpec[]
>(templatesModule, ['templateExercises'], 'apps/web/src/reviews/strength/templates.ts');

/** The five exercises of template A (Appendix D), in order. */
export const TEMPLATE_A: readonly TemplateExerciseSpec[] = templateExercises('A');

/** The first exercise of template A — the one the history/chart suites read. */
export const EXERCISE_ID = TEMPLATE_A[0]?.exerciseId ?? 'squat-or-leg-press';

/** A second exercise of template A: a history/chart must ignore it. */
export const OTHER_EXERCISE_ID = TEMPLATE_A[1]?.exerciseId ?? 'romanian-deadlift';

/* -------------------------------------------------------------------------- */
/* Components under test (card §Interface Contract)                           */
/* -------------------------------------------------------------------------- */

type ScreenComponent = ComponentType<Record<string, unknown>>;

/** `<SessionReviewFields value onChange />` (`reviews/strength/SessionReviewFields.tsx`). */
export const SessionReviewFields: ScreenComponent = requireExport<ScreenComponent>(
  sessionReviewFieldsModule,
  ['SessionReviewFields'],
  'apps/web/src/reviews/strength/SessionReviewFields.tsx',
  /Fields$/,
);

/** `<FollowUpCard services? onSaved? />` (`reviews/strength/FollowUpCard.tsx`). */
export const FollowUpCard: ScreenComponent = requireExport<ScreenComponent>(
  followUpCardModule,
  ['FollowUpCard'],
  'apps/web/src/reviews/strength/FollowUpCard.tsx',
  /Card$/,
);

/** `<ExerciseChart sessions exerciseId />` (`reviews/strength/ExerciseChart.tsx`). */
export const ExerciseChart: ScreenComponent = requireExport<ScreenComponent>(
  exerciseChartModule,
  ['ExerciseChart'],
  'apps/web/src/reviews/strength/ExerciseChart.tsx',
  /Chart$/,
);

/** `<ExerciseHistory reviews exerciseId />` (`reviews/strength/ExerciseHistory.tsx`). */
export const ExerciseHistory: ScreenComponent = requireExport<ScreenComponent>(
  exerciseHistoryModule,
  ['ExerciseHistory'],
  'apps/web/src/reviews/strength/ExerciseHistory.tsx',
  /History$/,
);

/* -------------------------------------------------------------------------- */
/* The pure follow-up derivation (card §Interface Contract)                   */
/* -------------------------------------------------------------------------- */

/** One due follow-up, exactly as the card's `DueFollowUp` names it (REQ-F04-3). */
export interface DueFollowUp {
  readonly strengthReviewId: string;
  readonly dueFrom: string;
  readonly dueUntil: string;
  readonly sessionDate: string;
}

/** The derivation input: the store's rows plus the injected clock and zone. */
export interface DueFollowUpInput {
  readonly strengthReviews: readonly StrengthReview[];
  readonly followUps: readonly NextDayFollowUp[];
  readonly now: string;
  readonly timeZone: string;
}

/** `deriveDueFollowUps({ strengthReviews, followUps, now, timeZone })` — pure (REQ-F04-3). */
export const deriveDueFollowUps = requireExport<
  (input: DueFollowUpInput) => readonly DueFollowUp[]
>(followUpModule, ['deriveDueFollowUps'], 'apps/web/src/reviews/strength/followUp.ts');

/* -------------------------------------------------------------------------- */
/* The pure review builder (card §Interface Contract)                         */
/* -------------------------------------------------------------------------- */

/** What `buildStrengthReview(input)` returns: a validated record or the issues that refused it. */
export interface BuildStrengthReviewResult {
  readonly review?: unknown;
  readonly errors?: readonly unknown[];
}

/** `buildStrengthReview(input)` — the F04 name for the compose + save path of `sessionForm.ts`. */
export function requireBuildStrengthReview(): (
  input: Record<string, unknown>,
) => BuildStrengthReviewResult {
  for (const module of [sessionFormModule, followUpModule, sessionReviewFieldsModule]) {
    const candidate = (module as Record<string, unknown>).buildStrengthReview;

    if (typeof candidate === 'function') {
      return candidate as (input: Record<string, unknown>) => BuildStrengthReviewResult;
    }
  }

  throw new Error(
    'buildStrengthReview is not exported by reviews/strength/sessionForm.ts, followUp.ts or ' +
      'SessionReviewFields.tsx (card §Interface Contract); exports found: ' +
      [
        ...Object.keys(sessionFormModule as Record<string, unknown>),
        ...Object.keys(followUpModule as Record<string, unknown>),
        ...Object.keys(sessionReviewFieldsModule as Record<string, unknown>),
      ].join(', '),
  );
}

/** The DR-87 review anchor of a session date: local noon in the injected zone. */
export function anchorOf(date: string, timeZone: string = FIXED_TIME_ZONE): string {
  return zonedInstantFromLocalDate(date, '12:00', timeZone);
}

/**
 * Compose a review through `buildStrengthReview`, trying the spellings the card leaves open.
 *
 * The card fixes the module behaviour (`buildStrengthReview(input)` validates the F03 exercises
 * plus the F04 block through `strengthReviewSchema`) and the block's record field names, not how
 * the block is passed in: flat on the input, nested under `after` / `afterSession` / `block` /
 * `review`, or merged into the form. The first shape that yields a `review` wins; when every
 * shape is refused the last outcome (its `errors`) is returned for the diagnosis.
 */
export function composeStrengthReview(args: {
  readonly form: Record<string, unknown>;
  readonly session: PlannedSession;
  readonly after: Record<string, unknown>;
  readonly now?: string;
  readonly timeZone?: string;
  readonly previous?: StrengthReview | null;
}): BuildStrengthReviewResult {
  const build = requireBuildStrengthReview();
  const timeZone = args.timeZone ?? FIXED_TIME_ZONE;
  const base: Record<string, unknown> = {
    form: args.form,
    session: args.session,
    now: args.now ?? FIXED_NOW,
    timeZone,
    dueInstant: anchorOf(args.session.date, timeZone),
  };

  if (args.previous !== undefined && args.previous !== null) {
    base.previous = args.previous;
  }

  const candidates: readonly Record<string, unknown>[] = [
    { ...base, ...args.after },
    { ...base, after: args.after },
    { ...base, afterSession: args.after },
    { ...base, block: args.after },
    { ...base, review: args.after },
    { ...base, form: { ...args.form, ...args.after } },
  ];

  let last: BuildStrengthReviewResult = {};

  for (const input of candidates) {
    const outcome = build(input);

    if (outcome === null || typeof outcome !== 'object') {
      continue;
    }

    last = outcome;

    if (outcome.review !== undefined && outcome.review !== null) {
      return outcome;
    }
  }

  return last;
}

/* -------------------------------------------------------------------------- */
/* The after-session block of the record (Review §3.3)                       */
/* -------------------------------------------------------------------------- */

/** The seven block fields of REQ-F04-1 (record names, used as the flat form state). */
export const AFTER_SESSION_DEFAULTS = Object.freeze({
  strengthFeel: null as number | null,
  rpe: null as number | null,
  energyBefore: null as number | null,
  challenges: [] as readonly string[],
  painLabel: null as string | null,
  pain: [] as readonly Record<string, unknown>[],
  note: '',
});

/** A flat after-session block, every field optional. */
export function afterSessionBlock(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return { ...AFTER_SESSION_DEFAULTS, ...overrides };
}

/* -------------------------------------------------------------------------- */
/* Planned sessions                                                           */
/* -------------------------------------------------------------------------- */

/** The strength session dated `2026-12-07` (template A by default; pending at `FIXED_NOW`). */
export function strengthSessionToday(
  template: StrengthTemplate = 'A',
  overrides: Partial<PlannedSession> = {},
): PlannedSession {
  return makeStrengthSession({
    id: STRENGTH_TODAY_ID,
    date: '2026-12-07',
    strengthTemplate: template,
    title: 'Synthetic strength session',
    ...overrides,
  });
}

/** The strength session dated `2026-12-06`: 25 h past its noon anchor at `FIXED_NOW` (late). */
export function strengthSessionYesterday(template: StrengthTemplate = 'A'): PlannedSession {
  return makeStrengthSession({
    id: '01ARZ3NDEKTSV4RRFFQ69G5FAW',
    date: '2026-12-06',
    strengthTemplate: template,
    title: 'Synthetic strength session',
  });
}

/* -------------------------------------------------------------------------- */
/* Strength reviews: follow-up sources and per-exercise history               */
/* -------------------------------------------------------------------------- */

/** A strength review written at `reviewedAt`, valid under `strengthReviewSchema`. */
export function reviewAt(
  reviewedAt: string,
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return makeStrengthReview({
    id: FOLLOW_UP_REVIEW_ID,
    plannedSessionId: null,
    date: '2026-12-06',
    createdAt: reviewedAt,
    updatedAt: reviewedAt,
    reviewedAt,
    lateByHours: 1,
    ...overrides,
  });
}

/** The saved review that owns a due follow-up at `FIXED_NOW` (local 13:00 on `2026-12-07`). */
export function reviewForFollowUp(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return reviewAt(REVIEWED_AT_DAY6, overrides);
}

/** A next-morning follow-up of `strengthReviewId` (`date` is the local follow-up date). */
export function followUpFor(
  strengthReviewId: string,
  overrides: Partial<NextDayFollowUp> = {},
): NextDayFollowUp {
  return makeFollowUp({
    id: FOLLOW_UP_ID,
    strengthReviewId,
    date: FOLLOW_UP_LOCAL_DATE,
    legSoreness: 1,
    ...overrides,
  });
}

/** One logged strength set (`StrengthSet` of Review §5). */
export function setRow(reps: number, weightKg: number, setNo = 1, done = true): StrengthSet {
  return {
    setNo,
    plannedReps: 8,
    plannedWeightKg: null,
    reps,
    weightKg,
    done,
  };
}

/** One reviewed exercise: its logged sets plus any effort answers handed in. */
export function attempt(
  exerciseId: string,
  sets: readonly StrengthSet[],
  overrides: Record<string, unknown> = {},
): StrengthExerciseReview {
  return {
    exerciseId,
    sets: sets.map((set) => ({ ...set })),
    jointDiscomfort: null,
    ...overrides,
  } as unknown as StrengthExerciseReview;
}

/** A saved strength review carrying the given exercise attempts. */
export function attemptReview(
  id: string,
  date: string,
  exercises: readonly StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  const reviewedAt = `${date}T06:00:00.000Z`;

  return makeStrengthReview({
    id,
    plannedSessionId: null,
    date,
    createdAt: reviewedAt,
    updatedAt: reviewedAt,
    reviewedAt,
    lateByHours: 1,
    exercises: exercises.map((exercise) => ({
      ...exercise,
      sets: (exercise.sets ?? []).map((set) => ({ ...set })),
    })),
    ...overrides,
  });
}

/** A strength review already saved for one session, with a full after-session block (edit case). */
export function existingReviewFor(
  session: PlannedSession,
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return makeStrengthReview({
    id: FOLLOW_UP_REVIEW_ID,
    plannedSessionId: session.id,
    date: session.date,
    template: session.strengthTemplate ?? 'A',
    exercises: [
      attempt(EXERCISE_ID, [
        setRow(8, 40, 1, true),
        setRow(8, 40, 2, true),
        setRow(8, 40, 3, true),
      ]),
    ],
    strengthFeel: 2,
    rpe: 5,
    energyBefore: 3,
    challenges: ['low_energy'],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    note: 'earlier note',
    createdAt: '2026-12-06T05:00:00.000Z',
    updatedAt: '2026-12-06T05:00:00.000Z',
    reviewedAt: '2026-12-06T05:00:00.000Z',
    lateByHours: 1,
    ...overrides,
  });
}

/* -------------------------------------------------------------------------- */
/* The strength session form handed to the pure builder                       */
/* -------------------------------------------------------------------------- */

/** Every template exercise with all its planned sets logged and done (F03 record shape). */
export function completedExercisesForm(
  template: StrengthTemplate = 'A',
  weightKg = 40,
): Record<string, unknown>[] {
  return templateExercises(template).map((spec) => ({
    exerciseId: spec.exerciseId,
    sets: Array.from({ length: spec.plannedSets }, (_unused, index) => ({
      setNo: index + 1,
      plannedReps: spec.plannedReps,
      plannedWeightKg: null,
      reps: spec.plannedReps,
      weightKg,
      done: true,
    })),
  }));
}

/** The completed F03 session form of one template (`{ template, exercises }`). */
export function completedSessionForm(
  template: StrengthTemplate = 'A',
  weightKg = 40,
): Record<string, unknown> {
  return { template, exercises: completedExercisesForm(template, weightKg) };
}

/* -------------------------------------------------------------------------- */
/* Chart sessions                                                             */
/* -------------------------------------------------------------------------- */

/** One chart session: its date and the logged sets of the exercise. */
export function chartSession(
  date: string,
  reps: number,
  weightKg: number,
): Record<string, unknown> {
  return { date, sets: [setRow(reps, weightKg, 1, true)] };
}

/* -------------------------------------------------------------------------- */
/* The draft row seeded so "the draft is deleted on save" is observable       */
/* -------------------------------------------------------------------------- */

/** One valid draft row for `strength:<session.id>`. */
export function draftForSession(session: PlannedSession): ReviewDraft {
  return makeDraftRow({
    id: DRAFT_F04_ID,
    targetKey: `strength:${session.id}`,
    kind: 'strength',
    form: { template: session.strengthTemplate ?? 'A' } as ReviewDraft['form'],
  });
}

/* -------------------------------------------------------------------------- */
/* Recording harness (what each F04 write actually passed, and in what order) */
/* -------------------------------------------------------------------------- */

export interface F04Harness {
  readonly store: ReviewStore;
  readonly services: ReviewServices;
  readonly rows: FakeReviewStore['rows'];
  /** Every value passed to `saveStrengthReview`, in order. */
  readonly savedReviews: StrengthReview[];
  /** Every value passed to `saveFollowUp`, in order. */
  readonly savedFollowUps: NextDayFollowUp[];
  /** Every value passed to `saveDraft`, in order. */
  readonly savedDrafts: ReviewDraft[];
  /** Every id passed to `deleteDraft`, in order. */
  readonly deletedDraftIds: string[];
  /** Every method call, in order. */
  readonly calls: FakeReviewStore['calls'];
  failNext(method: Parameters<FakeReviewStore['failNext']>[0], error: Error): void;
}

/** A fake store that records the arguments of the F04 writes; clock and zone injected. */
export function createF04Harness(
  seed: FakeReviewStoreSeed = {},
  options: { now?: string; timeZone?: string } = {},
): F04Harness {
  const base = createFakeReviewStore(seed);
  const savedReviews: StrengthReview[] = [];
  const savedFollowUps: NextDayFollowUp[] = [];
  const savedDrafts: ReviewDraft[] = [];
  const deletedDraftIds: string[] = [];

  // Every recording happens only after the base call resolved, so a rejected write stores and
  // records nothing: "what was written" is never confused with "what was attempted".
  const store: ReviewStore = {
    ...base,
    async saveStrengthReview(review: StrengthReview): Promise<void> {
      await base.saveStrengthReview(review);
      savedReviews.push(review);
    },
    async saveFollowUp(followUp: NextDayFollowUp): Promise<void> {
      await base.saveFollowUp(followUp);
      savedFollowUps.push(followUp);
    },
    async saveDraft(draft: ReviewDraft): Promise<void> {
      await base.saveDraft(draft);
      savedDrafts.push({ ...draft });
    },
    async deleteDraft(id: string): Promise<void> {
      await base.deleteDraft(id);
      deletedDraftIds.push(id);
    },
  };

  return {
    store,
    services: makeServices(store, options),
    rows: base.rows,
    savedReviews,
    savedFollowUps,
    savedDrafts,
    deletedDraftIds,
    calls: base.calls,
    failNext: (method, error): void => {
      base.failNext(method, error);
    },
  };
}
