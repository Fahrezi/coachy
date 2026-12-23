import {
  FELT_STRENGTH_VALUES,
  RPE_DESCRIPTORS,
  challengeIdSchema,
  computeLateByHours,
  createUlid,
  derivePainLevel,
  runReviewSchema,
  type Activity,
  type BodyArea,
  type ChallengeId,
  type CompletionReason,
  type CompletionValue,
  type PainCharacter,
  type PainEffect,
  type PainEntry,
  type PainLabel,
  type PainSide,
  type PainWhen,
  type Plan,
  type PlannedSession,
  type RunReview,
  type TankValue,
} from '@coach/shared';

import { matchActivities } from '../../import/match';
import {
  draftTargetKey,
  reviewDraftSchema,
  reviewDraftFormSchema,
  type ReviewDraft,
  type ReviewDraftForm,
} from '../draft';
import { zonedInstantFromLocalDate } from '../pending';

/**
 * The 7B run review form state and its pure mapping to a stored record (REQ-F02-1 … REQ-F02-8).
 *
 * Everything in this module is pure: the clock instant and the timezone arrive through the
 * injected `services` seam, the id comes from the (deterministic) envelope helper below, and no
 * I/O happens here — the screen owns the store calls. That is what makes the save rules testable
 * without a React tree.
 *
 * The form is deliberately "empty-able": every optional answer is `null`/`[]`/`''` until the user
 * touches it, so no rating field ever starts with a preselected value (Review §1.6, REQ-F02-1).
 * An incomplete pain entry is kept in the form (the user is mid-entry) but is never stored: the
 * draft keeps only complete entries and `buildRunReview` drops the rest, leaving the schema to
 * enforce the §2.2 rule that a `niggle`/`pain` label needs at least one entry.
 */

/** Most challenge chips one run review may carry (Review §2.1: max 4, REQ-F02-5). */
export const CHALLENGE_LIMIT = 4;

/** Most pain entries one review may carry (Review §2.2: up to 3). */
export const PAIN_ENTRY_LIMIT = 3;

/** Longest note the record accepts (Review §2.1: 200 characters). */
export const NOTE_LIMIT = 200;

/** The DR-87 anchor `lateByHours` is measured from (a planned session carries no time of day). */
export const RUN_REVIEW_ANCHOR_TIME = '12:00';

/** Lowest and highest pain severity the slider offers (Review §2.2). */
const MIN_PAIN_SEVERITY = 0;
const MAX_PAIN_SEVERITY = 10;

/** The five severity bands the slider describes itself with. */
const SEVERITY_BAND_COUNT = 5;

/** FNV-1a constants for the deterministic ULID byte source below (DR-15: bytes are a parameter). */
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** The fields of one pain entry, in the order the block shows them. */
const PAIN_ENTRY_FIELDS = ['area', 'side', 'severity', 'character', 'when', 'effect'] as const;

/** One pain entry as the form holds it: every field may still be unanswered. */
export interface RunReviewPainEntryForm {
  readonly area: BodyArea | null;
  readonly side: PainSide | null;
  readonly severity: number | null;
  readonly character: PainCharacter | null;
  readonly when: PainWhen | null;
  readonly effect: PainEffect | null;
}

/** An untouched pain entry, so the block can open a fresh row without inventing a value. */
export const EMPTY_PAIN_ENTRY: RunReviewPainEntryForm = Object.freeze({
  area: null,
  side: null,
  severity: null,
  character: null,
  when: null,
  effect: null,
});

/** The whole run review form: the quick layer, the standard layer and the extra layer. */
export interface RunReviewFormState {
  readonly feltStrength: number | null;
  readonly rpe: number | null;
  readonly completion: CompletionValue | null;
  readonly completionReason: CompletionReason | null;
  readonly painLabel: PainLabel | null;
  readonly pain: readonly RunReviewPainEntryForm[];
  readonly legSoreness: number | null;
  readonly challenges: readonly ChallengeId[];
  readonly tank: TankValue | null;
  readonly sleepQuality: number | null;
  readonly note: string;
}

/** One pending form issue: the offending path and a readable message (never shown verbatim). */
export interface RunReviewIssue {
  readonly path: string;
  readonly message: string;
}

/** Why Save is still blocked; the screen maps each reason to one translated sentence. */
export type RunReviewBlockReason = 'quick' | 'reason' | 'pain' | 'note';

/** The clock and zone the build needs; `ReviewServices` is assignable to it. */
export interface RunReviewServices {
  now: () => string;
  timeZone: string;
}

/** Everything `buildRunReview` needs besides the form. */
export interface RunReviewBuildContext {
  readonly services: RunReviewServices;
  readonly session: PlannedSession;
  /** The matched activity id, when the caller already resolved it. */
  readonly activityId: string | null;
  /**
   * The plan and activities to match the session against (REQ-F02-8). When both are given the
   * activity id is derived here with `matchActivities`; otherwise `activityId` is used as handed
   * in. Both paths fill the same record field.
   */
  readonly plan?: Plan | null;
  readonly activities?: readonly Activity[];
  /** The review being edited; its `id` and `createdAt` are kept (REQ-F02-7). */
  readonly existing?: RunReview | null;
}

/** The build result: one validated record, or the issues that refused it. */
export type RunReviewBuildResult =
  { readonly review: RunReview } | { readonly errors: readonly RunReviewIssue[] };

/** A form that has nothing answered yet: both required ratings empty (Review §1.6). */
export function emptyRunReviewForm(): RunReviewFormState {
  return Object.freeze({
    feltStrength: null,
    rpe: null,
    completion: null,
    completionReason: null,
    painLabel: null,
    pain: Object.freeze([]) as readonly RunReviewPainEntryForm[],
    legSoreness: null,
    challenges: Object.freeze([]) as readonly ChallengeId[],
    tank: null,
    sleepQuality: null,
    note: '',
  });
}

/** The skipped-session path: only a reason is asked (Review §2.1, REQ-F02-5). */
export function isSkippedRunReview(form: RunReviewFormState): boolean {
  return form.completion === 'skipped';
}

/**
 * Whether the two required quick ratings are set (Review §2.1: `feltStrength` 1-5, `rpe` 1-10).
 *
 * A value outside its range or a fractional/`NaN` number is not an answer: Save stays disabled,
 * exactly as `runReviewSchema` would refuse the record.
 */
export function canSaveQuick(form: RunReviewFormState): boolean {
  return isFeltStrength(form.feltStrength) && isRpe(form.rpe);
}

/**
 * Why Save is still blocked, or `null` when the form may be saved.
 *
 * The skipped path needs only a `completionReason`; every other path needs both quick ratings, a
 * reason whenever the completion is not `as_planned`, a complete pain block, and a note inside
 * the 200-character bound (which the schema refuses rather than truncates).
 */
export function runReviewBlockReason(form: RunReviewFormState): RunReviewBlockReason | null {
  if (isSkippedRunReview(form)) {
    if (form.completionReason === null) {
      return 'reason';
    }
  } else {
    if (!canSaveQuick(form)) {
      return 'quick';
    }

    if (
      form.completion !== null &&
      form.completion !== 'as_planned' &&
      form.completionReason === null
    ) {
      return 'reason';
    }
  }

  if (painBlockIssues(form).length > 0) {
    return 'pain';
  }

  if (noteExceedsLimit(form.note)) {
    return 'note';
  }

  return null;
}

/** Whether the form may be saved at all. */
export function canSaveRunReview(form: RunReviewFormState): boolean {
  return runReviewBlockReason(form) === null;
}

/**
 * Add or remove one challenge id, capped at `max` (Review §2.1: max 4).
 *
 * Removing always works. Adding is refused once `max` ids are selected, and a refusal returns the
 * **same array reference** so a caller can announce it without a second flag. The input is never
 * mutated.
 */
export function toggleChallenge<T extends string>(
  ids: readonly T[],
  id: T,
  max = CHALLENGE_LIMIT,
): readonly T[] {
  if (ids.includes(id)) {
    return ids.filter((candidate) => candidate !== id);
  }

  if (ids.length >= max) {
    return ids;
  }

  return [...ids, id];
}

/** The pain-block input `painBlockIssues` reads; both fields may be absent (`{}` is valid). */
export interface PainBlockInput {
  readonly painLabel?: PainLabel | null;
  readonly pain?: readonly RunReviewPainEntryForm[] | null;
}

/**
 * The §2.2 pain-block rules the form can state before the record exists.
 *
 * Pure and total: a missing array, a `null` entry or a junk value is read as "not answered"
 * instead of throwing, so a half-typed block never crashes the screen. One issue per missing
 * required field, plus the rule that a `niggle`/`pain` label needs at least one **complete**
 * entry (area, side, severity and effect) — which is what blocks Save for "Pain" with no details
 * (REQ-F02-4, AC-F02-3).
 */
export function painBlockIssues(
  block: PainBlockInput | null | undefined = {},
): readonly RunReviewIssue[] {
  const issues: RunReviewIssue[] = [];
  // Total on purpose: an untyped caller (a restored row, a test double) may hand in anything, and
  // a half-typed block must never crash the screen.
  const input: PainBlockInput = typeof block === 'object' && block !== null ? block : {};
  const entries: readonly unknown[] = Array.isArray(input.pain) ? input.pain : [];
  const label: unknown = input.painLabel ?? null;

  if (entries.length > PAIN_ENTRY_LIMIT) {
    issues.push({
      path: 'pain',
      message: `A review carries at most ${PAIN_ENTRY_LIMIT} pain entries`,
    });
  }

  entries.forEach((entry, index) => {
    if (isBlankPainEntry(entry)) {
      return;
    }

    if (!isFilled(entry, 'area')) {
      issues.push({ path: `pain.${index}.area`, message: 'pain area is required' });
    }

    if (!isFilled(entry, 'side')) {
      issues.push({ path: `pain.${index}.side`, message: 'pain side is required' });
    }

    if (!isSeverity(entry)) {
      issues.push({ path: `pain.${index}.severity`, message: 'pain severity is required (0-10)' });
    }

    if (!isFilled(entry, 'effect')) {
      issues.push({ path: `pain.${index}.effect`, message: 'pain effect is required' });
    }
  });

  if (label !== null && label !== 'none' && !entries.some((entry) => !isBlankPainEntry(entry))) {
    // The §2.2 rule: a niggle/pain label needs the details. One touched entry already reports its
    // own missing fields above, so this line is only the "Pain, no entry at all" refusal.
    issues.push({
      path: 'pain',
      message: 'pain must have at least one entry when the label is niggle or pain',
    });
  }

  return issues;
}

/** The complete pain entries of a form, in order: what the record and the draft may carry. */
export function completePainEntries(form: RunReviewFormState): readonly PainEntry[] {
  const entries: PainEntry[] = [];

  for (const entry of form.pain.slice(0, PAIN_ENTRY_LIMIT)) {
    const complete = toPainEntry(entry);

    if (complete !== null) {
      entries.push(complete);
    }
  }

  return entries;
}

/**
 * The descriptor band of a pain severity 0-10 (Review §2.2: the slider describes itself).
 * The bands are chrome, not thresholds: the derived pain level comes from `derivePainLevel`.
 */
export function painSeverityBand(severity: number): number {
  if (!Number.isFinite(severity) || severity <= MIN_PAIN_SEVERITY) {
    return 0;
  }

  if (severity > MAX_PAIN_SEVERITY) {
    return SEVERITY_BAND_COUNT - 1;
  }

  if (severity <= 3) {
    return 1;
  }

  return severity <= 6 ? 2 : severity <= 9 ? 3 : SEVERITY_BAND_COUNT - 1;
}

/**
 * The stored record of the form (REQ-F02-2/4/7/8), validated with the shared `runReviewSchema`.
 *
 * Fills `painLevel` with `derivePainLevel` over the complete entries (never typed), `lateByHours`
 * with `computeLateByHours` from the DR-87 noon anchor, `activityId` from `matchActivities` when
 * the plan and activities are handed in, `sessionDate` from the planned session, `reviewedAt` from
 * the injected clock, and the envelope. A refusal is a list of issues; nothing is thrown and
 * nothing is written here.
 */
export function buildRunReview(
  form: RunReviewFormState,
  ctx: RunReviewBuildContext,
): RunReviewBuildResult {
  try {
    const reviewedAt = ctx.services.now();
    const dueInstant = zonedInstantFromLocalDate(
      ctx.session.date,
      RUN_REVIEW_ANCHOR_TIME,
      ctx.services.timeZone,
    );
    const pain = completePainEntries(form);
    const skipped = isSkippedRunReview(form);
    const candidate = {
      id: ctx.existing?.id ?? stableRecordId(`run-review:${ctx.session.id}`, reviewedAt),
      schemaVersion: 1,
      createdAt: ctx.existing?.createdAt ?? reviewedAt,
      updatedAt: reviewedAt,
      deletedAt: null,
      plannedSessionId: ctx.session.id,
      activityId: resolveActivityId(ctx),
      sessionDate: ctx.session.date,
      reviewedAt,
      lateByHours: computeLateByHours(dueInstant, reviewedAt),
      feltStrength: skipped ? null : form.feltStrength,
      rpe: skipped ? null : form.rpe,
      ...(form.completion === null ? {} : { completion: form.completion }),
      ...(form.completionReason === null ? {} : { completionReason: form.completionReason }),
      painLabel: resolvedPainLabel(form.painLabel, pain),
      pain,
      painLevel: derivePainLevel(pain),
      ...(form.legSoreness === null ? {} : { legSoreness: form.legSoreness }),
      challenges: [...form.challenges],
      ...(form.tank === null ? {} : { tank: form.tank }),
      ...(form.sleepQuality === null ? {} : { sleepQuality: form.sleepQuality }),
      ...(form.note === '' ? {} : { note: form.note }),
    };

    const parsed = runReviewSchema.safeParse(candidate);

    if (!parsed.success) {
      return { errors: toIssues(parsed.error.issues) };
    }

    return { review: parsed.data };
  } catch (error) {
    return { errors: [{ path: 'form', message: messageOf(error) }] };
  }
}

/** The form state of an existing review, so editing opens prefilled (REQ-F02-7). */
export function formFromReview(review: RunReview): RunReviewFormState {
  return {
    feltStrength: review.feltStrength,
    rpe: review.rpe,
    completion: review.completion ?? null,
    completionReason: review.completionReason ?? null,
    painLabel: review.painLabel,
    pain: review.pain.map(painEntryToForm),
    legSoreness: review.legSoreness ?? null,
    challenges: [...review.challenges],
    tank: review.tank ?? null,
    sleepQuality: review.sleepQuality ?? null,
    note: review.note ?? '',
  };
}

/** The form state of a restored draft (REQ-F02-6); a mismatch is read as "not answered". */
export function formFromDraft(draft: ReviewDraftForm): RunReviewFormState {
  return {
    feltStrength: draft.feltStrength ?? null,
    rpe: draft.rpe ?? null,
    completion: draft.completion ?? null,
    completionReason: draft.completionReason ?? null,
    painLabel: draft.painLabel ?? null,
    pain: (draft.pain ?? []).slice(0, PAIN_ENTRY_LIMIT).map(painEntryToForm),
    legSoreness: draft.legSoreness ?? null,
    challenges: (draft.challenges ?? []).filter(isRunChallengeId).slice(0, CHALLENGE_LIMIT),
    tank: draft.tank ?? null,
    sleepQuality: draft.sleepQuality ?? null,
    note: draft.note ?? '',
  };
}

/**
 * The one draft row of this form (REQ-F02-6, DR-86).
 *
 * The row id is derived from the `targetKey`, so a target has exactly one draft row and re-saving
 * overwrites it instead of piling rows up. `null` when the mapped form does not validate: a draft
 * is read back by a strict schema, so an unrepresentable state is not written at all (fail
 * closed) rather than stored and dropped on restore.
 */
export function buildRunDraft(
  form: RunReviewFormState,
  input: {
    readonly sessionId: string;
    readonly now: string;
    /** The restored row, so its `createdAt` is kept across autosaves. */
    readonly previous?: ReviewDraft | null;
  },
): ReviewDraft | null {
  try {
    const targetKey = draftTargetKey('run', input.sessionId);
    const parsedForm = reviewDraftFormSchema.safeParse(draftFormFromState(form));

    if (!parsedForm.success) {
      return null;
    }

    const parsed = reviewDraftSchema.safeParse({
      id: input.previous?.id ?? stableRecordId(`run-draft:${targetKey}`, input.now),
      schemaVersion: 1,
      createdAt: input.previous?.createdAt ?? input.now,
      updatedAt: input.now,
      deletedAt: null,
      targetKey,
      kind: 'run',
      form: parsedForm.data,
    });

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The partial form a draft stores: only the answered fields, and only complete pain entries. */
function draftFormFromState(form: RunReviewFormState): ReviewDraftForm {
  const pain = completePainEntries(form);

  return {
    ...(form.feltStrength === null ? {} : { feltStrength: form.feltStrength }),
    ...(form.rpe === null ? {} : { rpe: form.rpe }),
    ...(form.completion === null ? {} : { completion: form.completion }),
    ...(form.completionReason === null ? {} : { completionReason: form.completionReason }),
    ...(form.painLabel === null ? {} : { painLabel: form.painLabel }),
    ...(pain.length === 0 ? {} : { pain: [...pain] }),
    ...(form.legSoreness === null ? {} : { legSoreness: form.legSoreness }),
    ...(form.challenges.length === 0 ? {} : { challenges: [...form.challenges] }),
    ...(form.tank === null ? {} : { tank: form.tank }),
    ...(form.sleepQuality === null ? {} : { sleepQuality: form.sleepQuality }),
    ...(form.note === '' ? {} : { note: form.note }),
  };
}

/** The stored label of a review: the user's pick, or the one the entries imply. */
function resolvedPainLabel(label: PainLabel | null, pain: readonly PainEntry[]): PainLabel {
  return label ?? derivePainLevel(pain);
}

/** The matched activity id (REQ-F02-8): derived from the plan when it is available. */
function resolveActivityId(ctx: RunReviewBuildContext): string | null {
  if (ctx.plan !== undefined && ctx.activities !== undefined) {
    const match = matchActivities({
      plan: ctx.plan,
      activities: ctx.activities,
      today: ctx.session.date,
    }).find((candidate) => candidate.plannedSessionId === ctx.session.id);

    return match?.activityIds[0] ?? null;
  }

  return ctx.activityId;
}

/** One form entry as a stored entry, or `null` while a required field is missing. */
function toPainEntry(entry: RunReviewPainEntryForm | null | undefined): PainEntry | null {
  if (entry === null || entry === undefined) {
    return null;
  }

  const { area, side, severity, effect } = entry;

  if (area === null || side === null || severity === null || effect === null) {
    return null;
  }

  if (!isSeverityValue(severity)) {
    return null;
  }

  const complete: PainEntry = { area, side, severity, effect };

  if (entry.character !== null) {
    complete.character = entry.character;
  }

  if (entry.when !== null) {
    complete.when = entry.when;
  }

  return complete;
}

/** One stored entry as a form entry. */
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

/** A run challenge id, so a strength id restored from a draft is ignored. */
function isRunChallengeId(value: unknown): value is ChallengeId {
  return typeof value === 'string' && challengeIdSchema.safeParse(value).success;
}

/** A whole number inside the 0-10 slider range. */
function isSeverityValue(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_PAIN_SEVERITY &&
    value <= MAX_PAIN_SEVERITY
  );
}

/**
 * A felt-strength answer: a whole number inside the shared 1-5 scale (the enum list is the
 * contract, so the bound is never re-typed here).
 */
function isFeltStrength(value: unknown): value is number {
  return isIntegerInScale(value, FELT_STRENGTH_VALUES[0], FELT_STRENGTH_VALUES.at(-1) ?? 5);
}

/** An RPE answer: a whole number inside the shared descriptor table's bounds. */
function isRpe(value: unknown): value is number {
  return isIntegerInScale(value, RPE_DESCRIPTORS[0].min, RPE_DESCRIPTORS.at(-1)?.max ?? 10);
}

/** A whole number inside an inclusive range. */
function isIntegerInScale(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** The fields of one entry, read without trusting the caller's runtime shape. */
function painEntryField(entry: unknown, field: (typeof PAIN_ENTRY_FIELDS)[number]): unknown {
  if (typeof entry !== 'object' || entry === null) {
    return undefined;
  }

  return (entry as Record<string, unknown>)[field];
}

/** Whether a field of an entry has an answer (a `null`/`undefined` field has none). */
function isFilled(entry: unknown, field: (typeof PAIN_ENTRY_FIELDS)[number]): boolean {
  const value = painEntryField(entry, field);

  return value !== undefined && value !== null;
}

/** Whether the severity of an entry is a real 0-10 answer. */
function isSeverity(entry: unknown): boolean {
  return isSeverityValue(painEntryField(entry, 'severity'));
}

/** An entry the user has not touched at all: it neither blocks nor counts. */
function isBlankPainEntry(entry: unknown): boolean {
  return PAIN_ENTRY_FIELDS.every((field) => !isFilled(entry, field));
}

/** The note bound (Review §2.1): over the limit the schema refuses rather than truncates. */
function noteExceedsLimit(note: string): boolean {
  return note.length > NOTE_LIMIT;
}

/** zod issues as the card's `{ path, message }` list. */
function toIssues(
  issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[],
): readonly RunReviewIssue[] {
  return issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

/** A caught value as a message, without echoing an unbounded string. */
function messageOf(error: unknown): string {
  const message = error instanceof Error ? error.message : 'the form could not be built';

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
