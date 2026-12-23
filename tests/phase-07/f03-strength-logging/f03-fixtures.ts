/**
 * F03 — synthetic fixtures and doubles for the 7C strength session logging.
 *
 * Sources, never the implementation: the F03 feature card
 * (`docs/reports/phase-07/features/F03-strength-logging.md`: REQ-F03-1..10,
 * AC-F03-1..11), the phase 07 plan §Interface Contracts, DR-84 (the flow renders
 * inside `/reviews`, selected by `?strength=`), DR-85 (interaction counts, not
 * scripted seconds), DR-86 (drafts and save semantics), DR-87 (the template
 * library lives in `apps/web`, the noon anchor, the translation split), DR-88
 * (test layout) and build plan Appendix D (template content).
 *
 * Determinism (card §Required Test Coverage): every instant, zone, id and store is
 * injected; there is no network, no IndexedDB, no wall clock and no unseeded
 * randomness. The store, plan and draft doubles are the F01 ones (a QA-owned
 * sibling suite) and are reused rather than re-written, so the seam an F03 screen
 * sees is exactly the seam F01 proved.
 *
 * Anchor arithmetic (DR-87, `Asia/Jakarta` = UTC+7 all year, reused from F01):
 * - a session dated `2026-12-07` anchors its `late` clock at local noon
 *   = `2026-12-07T05:00:00.000Z` (`TODAY_ANCHOR`);
 * - `FIXED_NOW` is `2026-12-07T06:00:00.000Z`, i.e. local 13:00 / 1 h past that
 *   anchor, so a review written now stores `lateByHours: 1`;
 * - a session dated `2026-12-06` anchors at `2026-12-06T05:00:00.000Z`, so a review
 *   written at `FIXED_NOW` stores `lateByHours: 25` — the `late` case.
 */
import type {
  PlannedSession,
  StrengthExerciseReview,
  StrengthReview,
  StrengthTemplate,
} from '@coach/shared';
import {
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  strengthExerciseReviewSchema,
  strengthSkipReasonSchema,
} from '@coach/shared';

import type { ReviewDraft } from '../../../apps/web/src/reviews/draft';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import type { ReviewStore } from '../../../apps/web/src/reviews/store';
import * as sessionFormModule from '../../../apps/web/src/reviews/strength/sessionForm';
import * as templatesModule from '../../../apps/web/src/reviews/strength/templates';

import {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  STRENGTH_YESTERDAY_ID,
  TODAY_ANCHOR,
  XSS_TITLE,
  captureRejection,
  captureSyncThrow,
  createFakeReviewStore,
  makePlan,
  makeServices,
  makeSession,
  makeStrengthReview,
  makeStrengthSession,
  type FakeReviewStore,
  type FakeReviewStoreSeed,
} from '../f01-review-data-seam/f01-fixtures';
import { requireExport } from '../f02-run-review/f02-fixtures';

export {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  STRENGTH_YESTERDAY_ID,
  TODAY_ANCHOR,
  XSS_TITLE,
  captureRejection,
  captureSyncThrow,
  createFakeReviewStore,
  makePlan,
  makeServices,
  makeSession,
  makeStrengthReview,
  makeStrengthSession,
  requireExport,
};

export type { FakeReviewStore, FakeReviewStoreSeed, ReviewDraft, ReviewServices, ReviewStore };

/* -------------------------------------------------------------------------- */
/* Ids, anchors and literals                                                 */
/* -------------------------------------------------------------------------- */

/** The strength session dated "today" (pending, 1 h past the noon anchor at `FIXED_NOW`). */
export const STRENGTH_TODAY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAD';

/** The strength session dated "yesterday" (pending and late: 25 h past the anchor). */
export const STRENGTH_YESTERDAY = STRENGTH_YESTERDAY_ID;

/** A strength session carrying no `strengthTemplate` (the picker path, REQ-F03-2). */
export const STRENGTH_PICKER_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAE';

/** A saved strength review written earlier for the 2026-12-03 session. */
export const EARLIER_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FD1';

/** A saved strength review written last for the 2026-12-06 session. */
export const LAST_REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FD2';

/** Local noon of the "yesterday" session in `Asia/Jakarta` (its DR-87 late anchor). */
export const YESTERDAY_ANCHOR = '2026-12-06T05:00:00.000Z';

/** The DR-87 due instant of the "today" session — what `sessionFormToReview` is given. */
export const TODAY_DUE_INSTANT = TODAY_ANCHOR;

/** The five skip reasons of Review §3.1, read from the shared schema (never re-typed). */
export const SKIP_REASONS: readonly string[] = [...strengthSkipReasonSchema.options];

/** The three strength form answers, read from the shared enum list. */
export const FORM_VALUES: readonly string[] = [...STRENGTH_FORM_VALUES];

/** The three strength difficulty answers, read from the shared enum list. */
export const DIFFICULTY_VALUES: readonly string[] = [...STRENGTH_DIFFICULTY_VALUES];

/** The template letters, in the order Appendix D lists them. */
export const TEMPLATE_LETTERS: readonly StrengthTemplate[] = ['A', 'B', 'C'];

/** The exercise counts of Appendix D: A=5, B=6, C=5. */
export const TEMPLATE_EXERCISE_COUNTS: Readonly<Record<StrengthTemplate, number>> = {
  A: 5,
  B: 6,
  C: 5,
};

/* -------------------------------------------------------------------------- */
/* Contract resolution (the card fixes the module and the export names)       */
/* -------------------------------------------------------------------------- */

/** The template specification shape of the card §Interface Contract. */
export interface TemplateExerciseSpec {
  readonly exerciseId: string;
  readonly name: string;
  readonly plannedSets: number;
  readonly plannedReps: number;
  readonly plannedWeightKg: null;
}

export interface StrengthTemplateSpec {
  readonly template: StrengthTemplate;
  readonly exercises: readonly TemplateExerciseSpec[];
}

/** The frozen template library (`STRENGTH_TEMPLATES`, card §Interface Contract). */
export function strengthTemplates(): Readonly<Record<StrengthTemplate, StrengthTemplateSpec>> {
  const value = (templatesModule as Record<string, unknown>).STRENGTH_TEMPLATES;

  if (value === undefined || value === null) {
    throw new Error(
      'apps/web/src/reviews/strength/templates.ts exports no STRENGTH_TEMPLATES; ' +
        `exports found: ${Object.keys(templatesModule as Record<string, unknown>).join(', ')}`,
    );
  }

  return value as Readonly<Record<StrengthTemplate, StrengthTemplateSpec>>;
}

/** `templateExercises(template)` — the exercise list of one template. */
export const templateExercises = requireExport<
  (template: StrengthTemplate) => readonly TemplateExerciseSpec[]
>(templatesModule, ['templateExercises'], 'apps/web/src/reviews/strength/templates.ts');

/** The exercise list of one template, as a plain array (tolerant of a readonly result). */
export function exercisesOf(template: StrengthTemplate): readonly TemplateExerciseSpec[] {
  const list = templateExercises(template);

  return Array.isArray(list) ? list : [];
}

/* -------------------------------------------------------------------------- */
/* The pure helpers under test (card §Interface Contract)                     */
/* -------------------------------------------------------------------------- */

/** `prefillExercises({ template, lastReviews })` — pure (REQ-F03-3). */
export const prefillExercises = requireExport<
  (input: {
    readonly template: StrengthTemplate;
    readonly lastReviews: readonly StrengthReview[];
  }) => readonly Record<string, unknown>[]
>(sessionFormModule, ['prefillExercises'], 'apps/web/src/reviews/strength/sessionForm.ts');

/** `sessionFormToReview({ form, session, previous?, now, timeZone, dueInstant })` — pure. */
export const sessionFormToReview = requireExport<
  (input: Record<string, unknown>) => SessionFormResult
>(sessionFormModule, ['sessionFormToReview'], 'apps/web/src/reviews/strength/sessionForm.ts');

/** `canRecordEffort(exercise) => boolean` — pure (REQ-F03-6). */
export const canRecordEffort = requireExport<(exercise: unknown) => boolean>(
  sessionFormModule,
  ['canRecordEffort'],
  'apps/web/src/reviews/strength/sessionForm.ts',
);

/** `toggleSetDone(set)` — pure (REQ-F03-4). */
export const toggleSetDone = requireExport<(set: unknown) => Record<string, unknown>>(
  sessionFormModule,
  ['toggleSetDone'],
  'apps/web/src/reviews/strength/sessionForm.ts',
);

/** `addSet(sets)` — pure (REQ-F03-4). */
export const addSet = requireExport<
  (sets: readonly unknown[]) => readonly Record<string, unknown>[]
>(sessionFormModule, ['addSet'], 'apps/web/src/reviews/strength/sessionForm.ts');

/** `removeSet(sets, setNo)` — pure (REQ-F03-4). */
export const removeSet = requireExport<
  (sets: readonly unknown[], setNo: number) => readonly Record<string, unknown>[]
>(sessionFormModule, ['removeSet'], 'apps/web/src/reviews/strength/sessionForm.ts');

/** `skipExercise(exercise, reason | null)` — pure (REQ-F03-5). */
export const skipExercise = requireExport<
  (exercise: unknown, reason: string | null) => Record<string, unknown>
>(sessionFormModule, ['skipExercise'], 'apps/web/src/reviews/strength/sessionForm.ts');

/** What `sessionFormToReview` returns: a validated record or a staged/refused result. */
export interface SessionFormResult {
  readonly review?: unknown;
  readonly errors?: readonly unknown[];
}

/* -------------------------------------------------------------------------- */
/* Planned sessions                                                            */
/* -------------------------------------------------------------------------- */

/** The "today" strength session (template A by default). */
export function strengthToday(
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

/** The "yesterday" strength session: pending and late at `FIXED_NOW` (25 h past the anchor). */
export function strengthYesterdaySession(template: StrengthTemplate = 'A'): PlannedSession {
  return makeStrengthSession({
    id: STRENGTH_YESTERDAY,
    date: '2026-12-06',
    strengthTemplate: template,
    title: 'Synthetic strength session',
  });
}

/**
 * A strength session with no `strengthTemplate` (REQ-F03-2: the visible A/B/C picker).
 *
 * The plan schema requires `strengthTemplate` to be null unless the slot is `strength`,
 * so this session sits in a non-strength slot: it exercises the *screen's* picker path
 * without inventing an invalid plan session.
 */
export function strengthWithoutTemplate(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return makeSession({
    id: STRENGTH_PICKER_ID,
    date: '2026-12-07',
    slot: 'quality',
    kind: 'strength',
    title: 'Synthetic strength session',
    plannedDistanceM: 0,
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  });
}

/* -------------------------------------------------------------------------- */
/* Sets, exercise reviews and saved strength reviews                           */
/* -------------------------------------------------------------------------- */

/** One logged set in the Review §5 `StrengthSet` shape. */
export interface SetFixture {
  readonly setNo: number;
  readonly plannedReps: number | null;
  readonly plannedWeightKg: number | null;
  readonly reps: number;
  readonly weightKg: number;
  readonly done: boolean;
}

/** One set; `done: false` by default (a set the owner has not confirmed yet). */
export function makeSet(overrides: Partial<SetFixture> = {}): SetFixture {
  return {
    setNo: 1,
    plannedReps: 8,
    plannedWeightKg: null,
    reps: 8,
    weightKg: 40,
    done: false,
    ...overrides,
  };
}

/** `count` sets, numbered 1..count. */
export function makeSets(count: number, overrides: Partial<SetFixture> = {}): SetFixture[] {
  return Array.from({ length: count }, (_unused, index) =>
    makeSet({ setNo: index + 1, ...overrides }),
  );
}

/** One exercise review of a stored `StrengthReview` (schema-valid by default). */
export function makeExerciseReview(
  exerciseId: string,
  sets: readonly SetFixture[] = [],
  overrides: Record<string, unknown> = {},
): StrengthExerciseReview {
  return {
    exerciseId,
    sets: sets.map((set) => ({ ...set })),
    ...overrides,
  } as unknown as StrengthExerciseReview;
}

/** One exercise review with at least one `done` set — the effort block's precondition. */
export function doneExercise(
  exerciseId: string,
  overrides: Record<string, unknown> = {},
): StrengthExerciseReview {
  return makeExerciseReview(exerciseId, [makeSet({ setNo: 1, done: true })], overrides);
}

/** A saved strength review carrying the given exercises. */
export function makeLoggedReview(
  exercises: readonly StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return makeStrengthReview({
    exercises: exercises.map((exercise) => ({
      ...exercise,
      sets: (exercise.sets ?? []).map((set) => ({ ...set })),
    })),
    ...overrides,
  }) as StrengthReview;
}

/** A saved review written for the 2026-12-03 session (the earlier of two attempts). */
export function earlierReview(
  exercises: readonly StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return makeLoggedReview(exercises, {
    id: EARLIER_REVIEW_ID,
    plannedSessionId: '01ARZ3NDEKTSV4RRFFQ69G5FA1',
    date: '2026-12-03',
    createdAt: '2026-12-03T06:00:00.000Z',
    updatedAt: '2026-12-03T06:00:00.000Z',
    reviewedAt: '2026-12-03T06:00:00.000Z',
    ...overrides,
  });
}

/** A saved review written for the 2026-12-06 session (the last attempt before "today"). */
export function lastReview(
  exercises: readonly StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return makeLoggedReview(exercises, {
    id: LAST_REVIEW_ID,
    plannedSessionId: STRENGTH_YESTERDAY,
    date: '2026-12-06',
    createdAt: '2026-12-06T06:00:00.000Z',
    updatedAt: '2026-12-06T06:00:00.000Z',
    reviewedAt: '2026-12-06T06:00:00.000Z',
    ...overrides,
  });
}

/** A tombstoned (`deletedAt` set) strength review: it must never feed a prefill. */
export function tombstonedReview(
  exercises: readonly StrengthExerciseReview[],
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return lastReview(exercises, {
    id: '01ARZ3NDEKTSV4RRFFQ69G5FD3',
    deletedAt: '2026-12-06T07:00:00.000Z',
    ...overrides,
  });
}

/* -------------------------------------------------------------------------- */
/* The session form (card §Interface Contract, `form` of sessionFormToReview)  */
/* -------------------------------------------------------------------------- */

/**
 * A session form: the chosen `template` and its exercises.
 *
 * The card fixes the module, the helper names and the `{ form, session, previous?,
 * now, timeZone, dueInstant }` input, not the field spellings of `form`; the F01
 * draft form schema (`reviews/draft.ts`, REQ-F01-3) already fixes the strength form
 * to `{ template, exercises }`, and the prefill helper returns `StrengthExerciseReview[]`,
 * so the form is built from exactly those two fields (plus any extra handed in).
 */
export function strengthForm(
  template: StrengthTemplate,
  exercises: readonly unknown[],
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return { template, exercises: exercises.map(cloneShallow), ...extra };
}

/** The F03 form of one template straight from the prefill helper (no last reviews). */
export function prefilledForm(
  template: StrengthTemplate = 'A',
  lastReviews: readonly StrengthReview[] = [],
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return strengthForm(template, prefillExercises({ template, lastReviews }), extra);
}

/**
 * A session the owner has finished logging on screen: every template exercise, its
 * planned sets, a numeric weight (a set cannot be confirmed without one, DR-87) and
 * `done: true` on every set. That is the only shape a save can accept; the tests hand
 * it to `sessionFormToReview` so a refusal can only come from the field under test.
 */
export function completedExercises(
  template: StrengthTemplate = 'A',
  options: { readonly weightKg?: number; readonly done?: boolean } = {},
): Record<string, unknown>[] {
  const weightKg = options.weightKg ?? 40;
  const done = options.done ?? true;

  return exercisesOf(template).map((spec) => ({
    exerciseId: spec.exerciseId,
    sets: Array.from({ length: spec.plannedSets }, (_unused, index) => ({
      setNo: index + 1,
      plannedReps: spec.plannedReps,
      plannedWeightKg: null,
      reps: spec.plannedReps,
      weightKg,
      done,
    })),
  }));
}

/** The completed session form of one template (see `completedExercises`). */
export function completedForm(
  template: StrengthTemplate = 'A',
  options: { readonly weightKg?: number; readonly done?: boolean } = {},
): Record<string, unknown> {
  return strengthForm(template, completedExercises(template, options));
}

/** A shallow copy of a record, so a test can never hand the same object to two tests. */
export function cloneShallow(value: unknown): Record<string, unknown> {
  return { ...(value as Record<string, unknown>) };
}

/* -------------------------------------------------------------------------- */
/* Shape-tolerant readers (the card fixes values, not every field spelling)    */
/* -------------------------------------------------------------------------- */

/** The exercise list of a prefill/form result. */
export function exercisesIn(value: unknown): readonly Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value as readonly Record<string, unknown>[];
  }

  const nested = (value as Record<string, unknown> | null)?.exercises;

  return Array.isArray(nested) ? (nested as readonly Record<string, unknown>[]) : [];
}

/** The set list of one exercise. */
export function setsIn(exercise: unknown): readonly Record<string, unknown>[] {
  const sets = (exercise as Record<string, unknown> | null)?.sets;

  return Array.isArray(sets) ? (sets as readonly Record<string, unknown>[]) : [];
}

/** The weight a set carries, whichever field the form uses. */
export function weightOf(set: unknown): unknown {
  const record = (set ?? {}) as Record<string, unknown>;

  return record.weightKg ?? record.weight ?? null;
}

/** The reps a set carries (`reps` first, then the planned reps). */
export function repsOf(set: unknown): unknown {
  const record = (set ?? {}) as Record<string, unknown>;

  return record.reps ?? record.plannedReps ?? null;
}

/** Is this an "empty" weight input (nothing invented by prefill)? */
export function isEmptyWeight(value: unknown): boolean {
  return value === null || value === undefined || value === '' || value === 0;
}

/** The saved review of a `sessionFormToReview` result, or `null` when it staged. */
export function reviewOf(result: SessionFormResult): StrengthReview | null {
  const review = result?.review;

  return review === null || review === undefined ? null : (review as StrengthReview);
}

/** The refusal list of a `sessionFormToReview` result. */
export function errorsOf(result: SessionFormResult): readonly unknown[] {
  return Array.isArray(result?.errors) ? (result.errors as readonly unknown[]) : [];
}

/** Does one exercise candidate satisfy the shared `strengthExerciseReviewSchema`? */
export function isValidExercise(value: unknown): boolean {
  return strengthExerciseReviewSchema.safeParse(value).success;
}

/* -------------------------------------------------------------------------- */
/* Recording harness (what the screen actually wrote, and in what order)       */
/* -------------------------------------------------------------------------- */

export interface F03Harness {
  readonly store: ReviewStore;
  readonly services: ReviewServices;
  readonly rows: FakeReviewStore['rows'];
  /** Every value passed to `saveDraft`, in order (the fake store upserts by id/targetKey). */
  readonly savedDrafts: ReviewDraft[];
  /** Every value passed to `saveStrengthReview`, in order. */
  readonly savedReviews: StrengthReview[];
  /** Every method call, in order. */
  readonly calls: FakeReviewStore['calls'];
  failNext(method: Parameters<FakeReviewStore['failNext']>[0], error: Error): void;
}

/**
 * A fake store that also records the **arguments** of the two strength writes the
 * card pins: the draft row (`targetKey`, form) and the review record (so an edit can
 * be checked for `id`/`createdAt`/`updatedAt` without the second write hiding the first).
 */
export function createF03Harness(seed: FakeReviewStoreSeed = {}): F03Harness {
  const base = createFakeReviewStore(seed);
  const savedDrafts: ReviewDraft[] = [];
  const savedReviews: StrengthReview[] = [];

  const store: ReviewStore = {
    ...base,
    async saveDraft(draft: ReviewDraft): Promise<void> {
      savedDrafts.push({ ...draft, form: { ...draft.form } } as ReviewDraft);
      await base.saveDraft(draft);
    },
    async saveStrengthReview(review: StrengthReview): Promise<void> {
      savedReviews.push(review);
      await base.saveStrengthReview(review);
    },
  };

  return {
    store,
    services: makeServices(store),
    rows: base.rows,
    savedDrafts,
    savedReviews,
    calls: base.calls,
    failNext: (method, error): void => {
      base.failNext(method, error);
    },
  };
}

/** The last draft a screen wrote, or `null` when it wrote none. */
export function lastDraft(harness: F03Harness): ReviewDraft | null {
  return harness.savedDrafts[harness.savedDrafts.length - 1] ?? null;
}

/** The last saved strength review, or `null` when the screen staged instead of saving. */
export function lastSavedReview(harness: F03Harness): StrengthReview | null {
  return harness.savedReviews[harness.savedReviews.length - 1] ?? null;
}

/* -------------------------------------------------------------------------- */
/* The exercise candidate used by the schema-boundary suites                   */
/* -------------------------------------------------------------------------- */

/** A schema-valid exercise review candidate: one done set, no effort answers. */
export function exerciseCandidate(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    exerciseId: 'synthetic_exercise',
    sets: [{ ...makeSet({ setNo: 1, done: true }) }],
    ...overrides,
  };
}
