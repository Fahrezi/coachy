import {
  computeLateByHours,
  createUlid,
  derivePainLevel,
  strengthChallengeIdSchema,
  strengthReviewSchema,
  type BodyArea,
  type PainEntry,
  type PainLabel,
  type PlannedSession,
  type StrengthChallengeId,
  type StrengthDifficulty,
  type StrengthExerciseReview,
  type StrengthForm,
  type StrengthReview,
  type StrengthSet,
  type StrengthTemplate,
} from '@coach/shared';

import {
  draftTargetKey,
  reviewDraftFormSchema,
  reviewDraftSchema,
  type ReviewDraft,
  type ReviewDraftForm,
} from '../draft';
import { zonedInstantFromLocalDate } from '../pending';
import type { RunReviewPainEntryForm } from '../run/runForm';
import { exerciseName, templateExercises } from './templates';

/**
 * The 7C strength session form state and its pure mapping to stored records (REQ-F03-3 … REQ-F03-8).
 *
 * Everything here is pure: the clock instant, the timezone and the due instant arrive as
 * arguments, the ids come from the deterministic envelope helper below, and no I/O happens — the
 * screen owns every store call. That is what makes the prefill, the set rules and the record
 * mapping testable without a React tree.
 *
 * Two shapes live side by side on purpose:
 *
 * - the **form** shape (`StrengthSetForm` / `StrengthExerciseForm`) holds text-entry state that
 *   is not yet a record: an empty weight input is `null`, a not-yet-confirmed set is `done: false`;
 * - the **record** shape (`StrengthSet` / `StrengthExerciseReview`, shared schemas) holds only
 *   what can be stored: `reps`/`weightKg` are numbers inside their shared bounds.
 *
 * The form is "empty-able" by decision (DR-87): a weight input starts **empty**, so a set can
 * only be confirmed once the user typed a number, and no weight is ever invented.
 *
 * A **skipped** exercise keeps its sets in the form (so un-skipping restores them) but clears
 * them on save: `sets: []`, no effort answers, `jointDiscomfort: null` (REQ-F03-5).
 */

/** A skip reason id (`pain`, `no_equipment`, `time`, `tired`, `other`) — the shared schema's. */
export type StrengthSkipReason = NonNullable<StrengthExerciseReview['skipReason']>;

/** Most sets one exercise may log (the shared `strengthSetSchema` ceiling, 20). */
export const MAX_SETS_PER_EXERCISE = 20;

/** Fewest sets an exercise keeps on screen: the last set stays, so no exercise becomes empty. */
export const MIN_SETS_PER_EXERCISE = 1;

/** Reps and weight bounds of the shared set schema (Review §5). */
const MIN_REPS = 0;
const MAX_REPS = 100;
const MIN_WEIGHT_KG = 0;
const MAX_WEIGHT_KG = 500;

/** Joint-discomfort severity bounds: the shared 0-10 pain scale of Review §2.2/§3.2. */
const MIN_DISCOMFORT = 0;
const MAX_DISCOMFORT = 10;

/** The DR-87 review anchor: a planned session carries no time of day. */
export const STRENGTH_REVIEW_ANCHOR_TIME = '12:00';

/**
 * The fields the shared `strengthReviewSchema` requires for the **after-session** review
 * (Review §3.3). They belong to F04: without a stored review to carry them, the schema refuses
 * the record and F03 stages the session log instead of inventing values.
 */
export const AFTER_SESSION_FIELD_PATHS = Object.freeze([
  'strengthFeel',
  'rpe',
  'challenges',
  'painLabel',
  'pain',
  'painLevel',
]);

/** FNV-1a constants for the deterministic ULID byte source below (DR-15: bytes are a parameter). */
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * One set as the screen holds it: the shared `StrengthSet` with the two editable values
 * possibly unanswered (`null` = an empty input, never zero).
 */
export interface StrengthSetForm {
  readonly setNo: number;
  readonly plannedReps: number | null;
  readonly plannedWeightKg: number | null;
  readonly reps: number | null;
  readonly weightKg: number | null;
  readonly done: boolean;
}

/** The optional joint discomfort of one exercise, either half possibly still unanswered. */
export interface JointDiscomfortForm {
  readonly area: BodyArea | null;
  readonly severity: number | null;
}

/** An untouched joint-discomfort answer: stored as `null` (REQ-F03-6, AC-F03-7). */
export const EMPTY_JOINT_DISCOMFORT: JointDiscomfortForm = Object.freeze({
  area: null,
  severity: null,
});

/** One exercise as the screen holds it: sets, skip state and the per-exercise effort answers. */
export interface StrengthExerciseForm {
  readonly exerciseId: string;
  /** The readable name (template name, or the id when the library does not know it). */
  readonly name: string;
  readonly sets: readonly StrengthSetForm[];
  readonly skipped: boolean;
  readonly skipReason: StrengthSkipReason | null;
  readonly repsInReserve: number | null;
  readonly extraSetsPossible: number | null;
  readonly form: StrengthForm | null;
  readonly difficulty: StrengthDifficulty | null;
  readonly jointDiscomfort: JointDiscomfortForm;
}

/**
 * The §3.3 after-session block as the screen holds it (REQ-F04-1).
 *
 * Every answer starts unanswered (`null`/empty), so nothing is preselected and no value is
 * invented. `painLevel` is never stored here: it is derived from the entries when the record is
 * built, exactly like the run review.
 */
export interface SessionReviewFormState {
  readonly strengthFeel: number | null;
  readonly rpe: number | null;
  readonly energyBefore: number | null;
  readonly challenges: readonly StrengthChallengeId[];
  readonly painLabel: PainLabel | null;
  readonly pain: readonly RunReviewPainEntryForm[];
  readonly note: string;
}

/** An untouched after-session block: every field unanswered. */
export function emptySessionReviewForm(): SessionReviewFormState {
  return Object.freeze({
    strengthFeel: null,
    rpe: null,
    energyBefore: null,
    challenges: Object.freeze([]) as readonly StrengthChallengeId[],
    painLabel: null,
    pain: Object.freeze([]) as readonly RunReviewPainEntryForm[],
    note: '',
  });
}

/** Whether any after-session answer was made (the F03 staging path only applies while untouched). */
export function isSessionReviewUntouched(
  value: SessionReviewFormState | null | undefined,
): boolean {
  if (value === null || value === undefined) {
    return true;
  }

  return (
    value.strengthFeel === null &&
    value.rpe === null &&
    value.energyBefore === null &&
    value.challenges.length === 0 &&
    value.painLabel === null &&
    value.pain.length === 0 &&
    value.note === ''
  );
}

/** The whole session form: the chosen template (or none yet), its exercises and its review block. */
export interface StrengthSessionFormState {
  readonly template: StrengthTemplate | null;
  readonly exercises: readonly StrengthExerciseForm[];
  /** The F04 after-session block; absent on an F03-only literal is read as untouched. */
  readonly afterSession?: SessionReviewFormState;
}

/** One form issue: the offending path and a readable message (never shown verbatim). */
export interface StrengthReviewIssue {
  readonly path: string;
  readonly message: string;
}

/** Everything `sessionFormToReview` needs besides the form (card §Interface Contract). */
export interface StrengthReviewBuildInput {
  readonly form: StrengthSessionFormState;
  readonly session: PlannedSession;
  /** The review being edited: its `id`/`createdAt` and after-session block are kept. */
  readonly previous?: StrengthReview | null;
  /** The injected clock: `reviewedAt`, `updatedAt` and the envelope. */
  readonly now: string;
  /** The injected IANA zone, used to anchor the review when no `dueInstant` is handed in. */
  readonly timeZone: string;
  /** The session's DR-87 local-noon anchor; an empty string derives it from `date`/`timeZone`. */
  readonly dueInstant: string;
  /** The after-session block; when omitted the form's own block (else `previous`) is used. */
  readonly afterSession?: SessionReviewFormState | null;
}

/** The build result: one validated record, or the issues that refused it (F04 owns the write). */
export interface StrengthReviewBuildResult {
  readonly review: StrengthReview | null;
  readonly errors: readonly StrengthReviewIssue[];
}

/** A form with nothing chosen yet: no template, no exercises, an untouched review block. */
export function emptyStrengthForm(): StrengthSessionFormState {
  return Object.freeze({
    template: null,
    exercises: Object.freeze([]) as readonly StrengthExerciseForm[],
    afterSession: emptySessionReviewForm(),
  });
}

/**
 * The DR-87 anchor instant of a session's review window: the local noon of the session date.
 *
 * @throws {RangeError} when the date is not a real calendar date or the zone is unknown.
 */
export function strengthDueInstant(date: string, timeZone: string): string {
  return zonedInstantFromLocalDate(date, STRENGTH_REVIEW_ANCHOR_TIME, timeZone);
}

/* -------------------------------------------------------------------------- */
/* Prefill (REQ-F03-3)                                                        */
/* -------------------------------------------------------------------------- */

/**
 * The exercises of a template, each prefilled (REQ-F03-3, DR-87).
 *
 * Per exercise: the **last non-deleted `StrengthReview` that logged it** → its last completed
 * set's `reps`/`weightKg`; otherwise the template `plannedReps` with `weightKg: 0` — the "empty
 * weight input" of the screen (a set is never `done` here, so a zero is not a logged weight).
 * The sets are the template's `plannedSets`, all unconfirmed.
 */
export function prefillExercises(input: {
  readonly template: StrengthTemplate;
  readonly lastReviews: readonly StrengthReview[];
}): readonly StrengthExerciseReview[] {
  return templateExercises(input.template).map((planned) => {
    const lastSet = lastCompletedSet(input.lastReviews, planned.exerciseId);
    const reps = lastSet === null ? planned.plannedReps : lastSet.reps;
    const weightKg = lastSet === null ? 0 : lastSet.weightKg;
    const sets: StrengthSet[] = [];

    for (let index = 0; index < planned.plannedSets; index += 1) {
      sets.push({
        setNo: index + 1,
        plannedReps: planned.plannedReps,
        plannedWeightKg: null,
        reps,
        weightKg,
        done: false,
      });
    }

    return { exerciseId: planned.exerciseId, sets };
  });
}

/**
 * The last completed set of one exercise across the live reviews, or `null`.
 *
 * Reviews are read newest first by `reviewedAt` (ties broken by `updatedAt`, then by a stable id
 * order), so "the last time I did this exercise" is deterministic. Tombstoned reviews are
 * ignored, and a review that logged the exercise without completing a set is passed over: it
 * carries no value to prefill from.
 */
function lastCompletedSet(
  reviews: readonly StrengthReview[],
  exerciseId: string,
): StrengthSet | null {
  const ordered = reviews
    .filter((review) => review.deletedAt === null)
    .slice()
    .sort(compareReviewsNewestFirst);

  for (const review of ordered) {
    const logged = review.exercises.find(
      (exercise) => exercise.exerciseId === exerciseId && exercise.skipped !== true,
    );

    if (logged === undefined) {
      continue;
    }

    const completed = logged.sets
      .filter((set) => set.done)
      .slice()
      .sort((left, right) => left.setNo - right.setNo);
    const last = completed.at(-1);

    if (last !== undefined) {
      return last;
    }
  }

  return null;
}

/** Newest `reviewedAt` first; ties fall back to `updatedAt` then `id`, so the order is total. */
function compareReviewsNewestFirst(left: StrengthReview, right: StrengthReview): number {
  const byReviewedAt = compareInstants(right.reviewedAt, left.reviewedAt);

  if (byReviewedAt !== 0) {
    return byReviewedAt;
  }

  const byUpdatedAt = compareInstants(right.updatedAt, left.updatedAt);

  if (byUpdatedAt !== 0) {
    return byUpdatedAt;
  }

  if (left.id === right.id) {
    return 0;
  }

  return left.id < right.id ? 1 : -1;
}

/** Whole-millisecond comparison; an unparseable instant sorts last, never throws. */
function compareInstants(left: string, right: string): number {
  const leftMs = Date.parse(left);
  const rightMs = Date.parse(right);
  const leftValue = Number.isFinite(leftMs) ? leftMs : 0;
  const rightValue = Number.isFinite(rightMs) ? rightMs : 0;

  if (leftValue === rightValue) {
    return 0;
  }

  return leftValue < rightValue ? -1 : 1;
}

/* -------------------------------------------------------------------------- */
/* Set and skip rules (REQ-F03-4 … REQ-F03-6)                                 */
/* -------------------------------------------------------------------------- */

/** A logged rep count: an integer inside the shared 0-100 bound. */
export function isValidReps(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= MIN_REPS && value <= MAX_REPS
  );
}

/** A logged weight: a finite number inside the shared 0-500 kg bound (0 and 500 included). */
export function isValidWeight(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= MIN_WEIGHT_KG &&
    value <= MAX_WEIGHT_KG
  );
}

/**
 * Whether a set may be confirmed (REQ-F03-4): it needs a numeric `reps` and a numeric `weightKg`.
 *
 * An empty (or non-numeric) weight field is the DR-87 case — the field starts empty — so a set
 * cannot be confirmed until the user typed a number. Returns the same set reference when refused
 * is not needed here: the caller compares state.
 */
export function isSetConfirmable(set: StrengthSetForm): boolean {
  return isValidReps(set.reps) && isValidWeight(set.weightKg);
}

/**
 * Tap-to-confirm (REQ-F03-4): toggles `done`.
 *
 * Confirming is refused — the same object is returned, so a caller can see that nothing
 * happened — while the set is not confirmable (empty or non-numeric weight, or invalid reps).
 * Un-confirming always works. The input is never mutated.
 */
export function toggleSetDone(set: StrengthSetForm): StrengthSetForm {
  if (set.done) {
    return { ...set, done: false };
  }

  if (!isSetConfirmable(set)) {
    return set;
  }

  return { ...set, done: true };
}

/**
 * Add one set at the end (REQ-F03-4), up to the 20-set ceiling.
 *
 * The new set copies the planned values and the typed reps/weight of the last **confirmed** set
 * (else of the last row) — the usual "same weight again" case — and is never confirmed itself.
 * At the ceiling the same array is returned.
 */
export function addSet(sets: readonly StrengthSetForm[]): readonly StrengthSetForm[] {
  if (sets.length >= MAX_SETS_PER_EXERCISE) {
    return sets;
  }

  const source = sets.filter((set) => set.done).at(-1) ?? sets.at(-1);

  return [
    ...sets,
    {
      setNo: sets.length + 1,
      plannedReps: source?.plannedReps ?? null,
      plannedWeightKg: source?.plannedWeightKg ?? null,
      reps: source?.reps ?? null,
      weightKg: source?.weightKg ?? null,
      done: false,
    },
  ];
}

/**
 * Remove the set of `setNo` and renumber the rest 1..n (REQ-F03-4).
 *
 * The last remaining set is kept (an exercise with no rows cannot be logged), and an unknown
 * `setNo` is a no-op: both return the same array reference. The input is never mutated.
 */
export function removeSet(
  sets: readonly StrengthSetForm[],
  setNo: number,
): readonly StrengthSetForm[] {
  if (sets.length <= MIN_SETS_PER_EXERCISE || !sets.some((set) => set.setNo === setNo)) {
    return sets;
  }

  return sets
    .filter((set) => set.setNo !== setNo)
    .map((set, index) => ({ ...set, setNo: index + 1 }));
}

/**
 * Whether the two quick effort answers may be answered (REQ-F03-6, AC-F03-6).
 *
 * The shared `strengthExerciseReviewSchema` refuses `repsInReserve`/`extraSetsPossible` without
 * at least one completed set, so the screen disables both rows (with a visible reason) until a
 * set is `done: true`. Total on junk input: a missing or malformed `sets` answers `false`.
 */
export function canRecordEffort(
  exercise:
    | {
        readonly skipped?: boolean;
        readonly sets?: readonly { readonly done?: boolean }[];
      }
    | null
    | undefined,
): boolean {
  // A skipped exercise hides the effort block, so it can never record effort either (REQ-F03-5).
  if (exercise?.skipped === true) {
    return false;
  }

  const sets: readonly { readonly done?: boolean }[] = Array.isArray(exercise?.sets)
    ? (exercise?.sets ?? [])
    : [];

  return sets.some((set) => set?.done === true);
}

/**
 * Skip an exercise with a reason, or un-skip it (`reason === null`) (REQ-F03-5).
 *
 * Skipping marks `skipped: true` and persists the `skipReason`; the sets and effort answers stay
 * in the form untouched, so un-skipping restores exactly what was there. What is stored is the
 * cleared shape: `exerciseReviewFromForm` empties the sets of a skipped exercise on save.
 */
export function markExerciseSkipped(exercise: StrengthExerciseForm): StrengthExerciseForm {
  return { ...exercise, skipped: true, skipReason: null };
}

export function skipExercise(
  exercise: StrengthExerciseForm,
  reason: StrengthSkipReason | null,
): StrengthExerciseForm {
  if (reason === null) {
    return { ...exercise, skipped: false, skipReason: null };
  }

  return { ...exercise, skipped: true, skipReason: reason };
}

/* -------------------------------------------------------------------------- */
/* Form ↔ record (REQ-F03-3, REQ-F03-7)                                      */
/* -------------------------------------------------------------------------- */

/** One stored set as the screen holds it: a zero weight on an unconfirmed set is an empty input. */
export function setFormFromReview(set: StrengthSet): StrengthSetForm {
  return {
    setNo: set.setNo,
    plannedReps: set.plannedReps,
    plannedWeightKg: set.plannedWeightKg,
    reps: set.reps,
    weightKg: set.done || set.weightKg > 0 ? set.weightKg : null,
    done: set.done,
  };
}

/** One stored exercise as the screen holds it. */
export function exerciseFormFromReview(exercise: StrengthExerciseReview): StrengthExerciseForm {
  const skipped = exercise.skipped === true && exercise.skipReason !== undefined;
  const discomfort = exercise.jointDiscomfort ?? null;

  return {
    exerciseId: exercise.exerciseId,
    name: exerciseName(exercise.exerciseId),
    sets: exercise.sets.map(setFormFromReview),
    skipped,
    skipReason: skipped ? (exercise.skipReason ?? null) : null,
    repsInReserve: exercise.repsInReserve ?? null,
    extraSetsPossible: exercise.extraSetsPossible ?? null,
    form: exercise.form ?? null,
    difficulty: exercise.difficulty ?? null,
    jointDiscomfort:
      discomfort === null
        ? EMPTY_JOINT_DISCOMFORT
        : { area: discomfort.area, severity: discomfort.severity },
  };
}

/** The form of an existing review, so editing (or reopening) opens prefilled (REQ-F03-7). */
export function strengthFormFromReview(review: StrengthReview): StrengthSessionFormState {
  return {
    template: review.template,
    exercises: review.exercises.map(exerciseFormFromReview),
    afterSession: sessionReviewFromReview(review),
  };
}

/** The after-session block of a stored review as form state. */
export function sessionReviewFromReview(review: StrengthReview): SessionReviewFormState {
  return {
    strengthFeel: review.strengthFeel,
    rpe: review.rpe,
    energyBefore: review.energyBefore ?? null,
    challenges: review.challenges.filter(isStrengthChallengeId),
    painLabel: review.painLabel,
    pain: review.pain.map(painEntryToForm),
    note: review.note ?? '',
  };
}

/** The form of a restored draft (REQ-F03-7); a draft without a template leaves it unset. */
export function strengthFormFromDraft(draft: ReviewDraftForm): StrengthSessionFormState {
  return {
    template: draft.template ?? null,
    exercises: (draft.exercises ?? []).map(exerciseFormFromReview),
    afterSession: sessionReviewFromDraftForm(draft),
  };
}

/** The after-session block of a restored draft; a missing field is "not answered". */
function sessionReviewFromDraftForm(draft: ReviewDraftForm): SessionReviewFormState {
  return {
    strengthFeel: draft.strengthFeel ?? null,
    rpe: draft.rpe ?? null,
    energyBefore: draft.energyBefore ?? null,
    challenges: (draft.challenges ?? []).filter(isStrengthChallengeId),
    painLabel: draft.painLabel ?? null,
    pain: (draft.pain ?? []).map(painEntryToForm),
    note: draft.note ?? '',
  };
}

/**
 * One loggable set of the record (Review §5 `StrengthSet`).
 *
 * An **unanswered** value — an empty weight input (`null`) or a non-numeric reading — stages as
 * `0`, the repository's existing convention for an unconfirmed set; it is never confirmable, so a
 * zero is never a logged weight. A number that is simply **out of range** (501 kg, -1, 101 reps)
 * is passed through untouched, so the shared `strengthSetSchema` refuses the record instead of
 * this mapping silently repairing it (DR-86). The set number is its 1-based position.
 */
function setReviewFromForm(set: StrengthSetForm, index: number): StrengthSet {
  const reps =
    typeof set.reps === 'number' && Number.isFinite(set.reps)
      ? set.reps
      : (set.plannedReps ?? MIN_REPS);
  const weightKg =
    typeof set.weightKg === 'number' && Number.isFinite(set.weightKg)
      ? set.weightKg
      : MIN_WEIGHT_KG;

  return {
    setNo: index + 1,
    plannedReps: set.plannedReps,
    plannedWeightKg: set.plannedWeightKg,
    reps,
    weightKg,
    done: set.done === true && isValidReps(reps) && isValidWeight(weightKg),
  };
}

/** The joint-discomfort value of the record: `null` until both halves are answered (AC-F03-7). */
function jointDiscomfortValue(
  form: JointDiscomfortForm | null | undefined,
): { readonly area: BodyArea; readonly severity: number } | null {
  const area = form?.area ?? null;
  const severity = form?.severity ?? null;

  if (area === null || severity === null) {
    return null;
  }

  if (!Number.isInteger(severity) || severity < MIN_DISCOMFORT || severity > MAX_DISCOMFORT) {
    return null;
  }

  return { area, severity };
}

/**
 * One exercise of the record (REQ-F03-4 … REQ-F03-6).
 *
 * A skipped exercise is stored **cleared**: no sets, no effort answers, `jointDiscomfort: null`
 * and its `skipReason` (REQ-F03-5). The two effort answers are only recorded while a set is
 * `done`, which is exactly what the shared schema enforces.
 *
 * Total on purpose: a restored draft, an older review or an untyped caller may hand in a
 * record-shaped exercise (no `name`, no `skipped`, no joint-discomfort object), and every absent
 * field is read as "not answered" rather than throwing. Nothing is clipped here — an out-of-range
 * set count or value reaches the shared schema and is refused there (DR-86).
 */
export function exerciseReviewFromForm(exercise: StrengthExerciseForm): StrengthExerciseReview {
  const skipped = exercise.skipped === true && exercise.skipReason != null;

  if (skipped) {
    return {
      exerciseId: exercise.exerciseId,
      skipped: true,
      skipReason: exercise.skipReason as StrengthSkipReason,
      sets: [],
      jointDiscomfort: null,
    };
  }

  const sets = Array.isArray(exercise.sets)
    ? exercise.sets.map((set, index) => setReviewFromForm(set, index))
    : [];
  const effort = canRecordEffort(exercise);
  const repsInReserve = exercise.repsInReserve ?? null;
  const extraSetsPossible = exercise.extraSetsPossible ?? null;

  return {
    exerciseId: exercise.exerciseId,
    sets,
    ...(effort && repsInReserve !== null ? { repsInReserve } : {}),
    ...(effort && extraSetsPossible !== null ? { extraSetsPossible } : {}),
    ...(exercise.form == null ? {} : { form: exercise.form }),
    ...(exercise.difficulty == null ? {} : { difficulty: exercise.difficulty }),
    jointDiscomfort: jointDiscomfortValue(exercise.jointDiscomfort),
  };
}

/** The exercises of the record, in form order (the shared schema caps the count at 30). */
export function sessionExercisesFromForm(
  form: StrengthSessionFormState,
): readonly StrengthExerciseReview[] {
  return Array.isArray(form.exercises) ? form.exercises.map(exerciseReviewFromForm) : [];
}

/**
 * The stored record of the form (card §Interface Contract), validated by the shared
 * `strengthReviewSchema`.
 *
 * The §3.3 after-session block (`strengthFeel`, `rpe`, `energyBefore`, `challenges`, pain, note)
 * belongs to **F04**, and the shared schema requires `strengthFeel`, `rpe`, `challenges`,
 * `painLabel`, `pain` and `painLevel`. So:
 *
 * - when the form edits an **existing** review (`previous`), that review's after-session block is
 *   carried over unchanged while the exercises, `template` and `updatedAt` are the new ones — the
 *   result is a schema-valid `StrengthReview` with its `id`/`createdAt` kept;
 * - otherwise the after-session fields are **absent**, the schema refuses the record, and the
 *   result is `{ review: null, errors }` with those paths. F03 stages the session log; F04 owns
 *   the record write. No after-session value is ever invented here (card §Risks).
 *
 * `lateByHours` comes from the shared `computeLateByHours` over the DR-87 anchor (`dueInstant`,
 * or the local noon of the session date in `timeZone`), `reviewedAt`/`updatedAt` from `now`.
 */
export function sessionFormToReview(input: StrengthReviewBuildInput): StrengthReviewBuildResult {
  return composeStrengthReview(input);
}

/**
 * The F04 full-record builder (card §Interface Contract): the F03 exercise payload plus the
 * after-session block, validated by the shared `strengthReviewSchema`.
 */
export function buildStrengthReview(input: StrengthReviewBuildInput): StrengthReviewBuildResult {
  return composeStrengthReview(input);
}

function composeStrengthReview(input: StrengthReviewBuildInput): StrengthReviewBuildResult {
  try {
    const { form, session, previous = null, now } = input;

    if (form.template === null) {
      return {
        review: null,
        errors: [{ path: 'template', message: 'A strength template (A, B or C) is required' }],
      };
    }

    const anchor =
      input.dueInstant === '' ? strengthDueInstant(session.date, input.timeZone) : input.dueInstant;
    const exercises = sessionExercisesFromForm(form);
    const afterSession = input.afterSession ?? form.afterSession ?? null;
    const candidate = {
      id: previous?.id ?? stableRecordId(`strength-review:${session.id}`, now),
      schemaVersion: 1,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
      plannedSessionId: session.id,
      date: session.date,
      template: form.template,
      exercises,
      ...(afterSession === null
        ? afterSessionFields(previous)
        : afterSessionFieldsFromForm(afterSession)),
      reviewedAt: now,
      lateByHours: computeLateByHours(anchor, now),
    };
    const parsed = strengthReviewSchema.safeParse(candidate);

    if (!parsed.success) {
      return { review: null, errors: toIssues(parsed.error.issues) };
    }

    return { review: parsed.data, errors: [] };
  } catch (error) {
    return { review: null, errors: [{ path: 'form', message: messageOf(error) }] };
  }
}

/**
 * The §3.3 after-session block of the record, composed from the form (REQ-F04-1, AC-F04-1/2).
 *
 * Unanswered required fields are omitted rather than invented, so the shared schema refuses the
 * record; `painLevel` is derived from the complete entries (never typed). Out-of-range numbers,
 * duplicate challenges and an over-long note pass through to the schema, which refuses them.
 */
function afterSessionFieldsFromForm(afterSession: SessionReviewFormState): Record<string, unknown> {
  const pain = completeSessionPainEntries(afterSession.pain);
  const fields: Record<string, unknown> = {
    challenges: [...afterSession.challenges],
    pain,
    painLevel: derivePainLevel(pain),
  };

  if (afterSession.strengthFeel !== null) {
    fields.strengthFeel = afterSession.strengthFeel;
  }

  if (afterSession.rpe !== null) {
    fields.rpe = afterSession.rpe;
  }

  if (afterSession.energyBefore !== null) {
    fields.energyBefore = afterSession.energyBefore;
  }

  if (afterSession.painLabel !== null) {
    fields.painLabel = afterSession.painLabel;
  }

  if (afterSession.note !== '') {
    fields.note = afterSession.note;
  }

  return fields;
}

/** The complete pain entries of the after-session form, in order. */
function completeSessionPainEntries(
  entries: readonly RunReviewPainEntryForm[],
): readonly PainEntry[] {
  const complete: PainEntry[] = [];

  for (const entry of entries) {
    const stored = toPainEntry(entry);

    if (stored !== null) {
      complete.push(stored);
    }
  }

  return complete;
}

/** One form entry as a stored pain entry, or `null` while a required field is missing. */
function toPainEntry(entry: RunReviewPainEntryForm | null | undefined): PainEntry | null {
  if (entry === null || entry === undefined) {
    return null;
  }

  const { area, side, severity, effect } = entry;

  if (area === null || side === null || severity === null || effect === null) {
    return null;
  }

  if (!Number.isInteger(severity) || severity < 0 || severity > 10) {
    return null;
  }

  const stored: PainEntry = { area, side, severity, effect };

  if (entry.character !== null) {
    stored.character = entry.character;
  }

  if (entry.when !== null) {
    stored.when = entry.when;
  }

  return stored;
}

/** One stored pain entry as form state. */
function painEntryToForm(entry: PainEntry): RunReviewPainEntryForm {
  return {
    area: entry.area,
    side: entry.side,
    severity: entry.severity,
    character: entry.character ?? null,
    when: entry.when ?? null,
    effect: entry.effect,
  };
}

/** A strength challenge id, so a run challenge id restored from a draft is ignored. */
function isStrengthChallengeId(value: unknown): value is StrengthChallengeId {
  return strengthChallengeIdSchema.safeParse(value).success;
}

/**
 * Whether every issue names a field of the F04 after-session block and nothing else — i.e. the
 * session log itself is valid and only the record write F04 owns is missing.
 */
export function isAfterSessionOnly(errors: readonly StrengthReviewIssue[]): boolean {
  return (
    errors.length > 0 &&
    errors.every((issue) => AFTER_SESSION_FIELD_PATHS.includes(issue.path.split('.')[0] ?? ''))
  );
}

/** The carried after-session block of an edited review; empty for a new one (see above). */
function afterSessionFields(previous: StrengthReview | null): Record<string, unknown> {
  if (previous === null) {
    return {};
  }

  return {
    strengthFeel: previous.strengthFeel,
    rpe: previous.rpe,
    ...(previous.energyBefore === undefined ? {} : { energyBefore: previous.energyBefore }),
    challenges: [...previous.challenges],
    painLabel: previous.painLabel,
    pain: previous.pain.map((entry) => ({ ...entry })),
    painLevel: previous.painLevel,
    ...(previous.note === undefined ? {} : { note: previous.note }),
  };
}

/* -------------------------------------------------------------------------- */
/* Drafts (REQ-F03-7, DR-86)                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The one draft row of this form (REQ-F03-7, DR-86).
 *
 * One row per `strength:<plannedSessionId|adhoc>` target: the id is derived from the `targetKey`,
 * so re-saving overwrites the same row instead of piling rows up. `null` when the mapped form
 * does not validate — a draft is read back by a strict schema, so an unrepresentable state is
 * not written at all (fail closed) rather than stored and dropped on restore.
 */
export function buildStrengthDraft(
  form: StrengthSessionFormState,
  input: {
    readonly sessionId: string;
    readonly now: string;
    /** The restored row, so its `id`/`createdAt` are kept across autosaves. */
    readonly previous?: ReviewDraft | null;
  },
): ReviewDraft | null {
  try {
    const targetKey = draftTargetKey('strength', input.sessionId);
    const parsedForm = reviewDraftFormSchema.safeParse(draftFormFromState(form));

    if (!parsedForm.success) {
      return null;
    }

    const parsed = reviewDraftSchema.safeParse({
      id: input.previous?.id ?? stableRecordId(`strength-draft:${targetKey}`, input.now),
      schemaVersion: 1,
      createdAt: input.previous?.createdAt ?? input.now,
      updatedAt: input.now,
      deletedAt: null,
      targetKey,
      kind: 'strength',
      form: parsedForm.data,
    });

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The partial form a strength draft stores: template, exercises and the after-session answers. */
function draftFormFromState(form: StrengthSessionFormState): ReviewDraftForm {
  const exercises = sessionExercisesFromForm(form);

  return {
    ...(form.template === null ? {} : { template: form.template }),
    ...(exercises.length === 0 ? {} : { exercises: [...exercises] }),
    ...afterSessionDraftFields(form.afterSession),
  };
}

/** The after-session answers a draft keeps; unanswered fields are absent. */
function afterSessionDraftFields(
  afterSession: SessionReviewFormState | null | undefined,
): Partial<ReviewDraftForm> {
  if (afterSession === null || afterSession === undefined) {
    return {};
  }

  const pain = completeSessionPainEntries(afterSession.pain);

  return {
    ...(afterSession.strengthFeel === null ? {} : { strengthFeel: afterSession.strengthFeel }),
    ...(afterSession.rpe === null ? {} : { rpe: afterSession.rpe }),
    ...(afterSession.energyBefore === null ? {} : { energyBefore: afterSession.energyBefore }),
    ...(afterSession.challenges.length === 0 ? {} : { challenges: [...afterSession.challenges] }),
    ...(afterSession.painLabel === null ? {} : { painLabel: afterSession.painLabel }),
    ...(pain.length === 0 ? {} : { pain: [...pain] }),
    ...(afterSession.note === '' ? {} : { note: afterSession.note }),
  };
}

/* -------------------------------------------------------------------------- */
/* Small shared helpers                                                       */
/* -------------------------------------------------------------------------- */

/** zod issues as the card's `{ path, message }` list. */
function toIssues(
  issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[],
): readonly StrengthReviewIssue[] {
  return issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

/** A caught value as a message, without echoing an unbounded string. */
function messageOf(error: unknown): string {
  const message = error instanceof Error ? error.message : 'the session could not be built';

  return message.slice(0, 200);
}

/**
 * The record id of a target (DR-15: the ULID clock and its randomness are parameters).
 *
 * The bytes are derived from the seed instead of drawn, so the id is deterministic — the same
 * session always maps to the same review/draft row — and no unseeded randomness or clock is read
 * here. The seed names the record kind and the target, so two targets never collide.
 */
function stableRecordId(seed: string, nowIso: string): string {
  const nowMs = Date.parse(nowIso);

  if (!Number.isFinite(nowMs)) {
    throw new RangeError('Expected a UTC ISO-8601 instant to derive the record id from');
  }

  return createUlid(nowMs, seededBytes(seed));
}

/** A byte source that expands the seed deterministically (FNV-1a), one byte per call slot. */
function seededBytes(seed: string): (count: number) => Uint8Array {
  return (count: number): Uint8Array => {
    const bytes = new Uint8Array(count);
    const length = seed.length === 0 ? 1 : seed.length;
    let hash = FNV_OFFSET_BASIS;

    for (let index = 0; index < count; index += 1) {
      hash = Math.imul(hash ^ seed.charCodeAt(index % length), FNV_PRIME) >>> 0;
      bytes[index] = hash & 0xff;
    }

    return bytes;
  };
}
