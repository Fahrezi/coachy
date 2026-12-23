import {
  challengeIdSchema,
  completionReasonSchema,
  completionValueSchema,
  feltStrengthSchema,
  legSorenessSchema,
  oneToFiveSchema,
  painEntrySchema,
  painLabelSchema,
  recordBaseShape,
  rpeSchema,
  sleepQualitySchema,
  strengthChallengeIdSchema,
  strengthExerciseReviewSchema,
  strengthTemplateSchema,
  stripControlChars,
  tankSchema,
  ulidSchema,
} from '@coach/shared';
import { z } from 'zod';

/**
 * The draft/autosave record of the review UI (REQ-F01-3, DR-86).
 *
 * A draft lives in the existing `drafts` collection as a normal `SyncableRecord` with a
 * **web-local** strict zod schema (no shared schema owns autosave state): the ULID envelope, a
 * `targetKey` naming the thing being written (`run:<plannedSessionId|adhoc>` /
 * `strength:<plannedSessionId|adhoc>`), the `kind`, and the sanitized partial form.
 *
 * There is **one draft row per `targetKey`** (resolved by scan, see `findReviewDraft`): a draft is
 * per target, never per field. The form is deliberately partial — every field is optional — but
 * every value that is present is an enum id or a number in its shared range, because the ranges
 * and ids are imported from `@coach/shared` instead of being re-declared here.
 *
 * The note is untrusted free text: control characters are stripped and the value is truncated to
 * `MAX_DRAFT_NOTE_LENGTH`, so a draft row can never carry transport noise or an unbounded string.
 * A malformed stored row fails closed (`parseReviewDraft` returns `null`) — nothing is restored
 * and nothing crashes.
 */

/** The two review kinds a draft can belong to. */
export type ReviewDraftKind = 'run' | 'strength';

/** The `plannedSessionId` placeholder of a review that is not tied to a planned session. */
const ADHOC_TARGET_ID = 'adhoc';

/** Longest note a draft keeps (Review §2.1/§3.3 bound, applied by truncation on autosave). */
const MAX_DRAFT_NOTE_LENGTH = 200;

/** Most pain entries a draft keeps (Review §2.2: up to 3). */
const MAX_DRAFT_PAIN_ENTRIES = 3;

/** Most challenges a draft keeps (Review §2.1/§3.3: max 4). */
const MAX_DRAFT_CHALLENGES = 4;

/** Most reviewed exercises a strength draft keeps (the shared session ceiling). */
const MAX_DRAFT_EXERCISES = 30;

const DUPLICATE_CHALLENGE_MESSAGE = 'Expected each challenge id at most once';

/** The draft kind ids. */
const reviewDraftKindSchema = z.enum(['run', 'strength']);

/**
 * A draft note: control characters removed and the text truncated to 200 characters, so the
 * stored value is always renderable as plain text.
 */
const draftNoteSchema = z
  .string()
  .transform((value: string): string => stripControlChars(value).slice(0, MAX_DRAFT_NOTE_LENGTH));

/** The run and strength challenge id sets, in one list because a draft is one of the two kinds. */
const draftChallengeIdSchema = z.union([challengeIdSchema, strengthChallengeIdSchema]);

/**
 * The sanitized partial form of a draft: every field optional, every present value a shared enum
 * id or a number inside its shared range. The run quick/standard/extra layers and the strength
 * session fields live side by side because one schema owns both kinds; `kind` says which applies.
 */
export const reviewDraftFormSchema = z.strictObject({
  feltStrength: feltStrengthSchema.optional(),
  strengthFeel: feltStrengthSchema.optional(),
  rpe: rpeSchema.optional(),
  completion: completionValueSchema.optional(),
  completionReason: completionReasonSchema.optional(),
  painLabel: painLabelSchema.optional(),
  pain: z.array(painEntrySchema).max(MAX_DRAFT_PAIN_ENTRIES).optional(),
  legSoreness: legSorenessSchema.optional(),
  challenges: z
    .array(draftChallengeIdSchema)
    .max(MAX_DRAFT_CHALLENGES)
    .refine((values) => new Set(values).size === values.length, {
      message: DUPLICATE_CHALLENGE_MESSAGE,
    })
    .optional(),
  tank: tankSchema.optional(),
  sleepQuality: sleepQualitySchema.optional(),
  energyBefore: oneToFiveSchema.optional(),
  template: strengthTemplateSchema.optional(),
  exercises: z.array(strengthExerciseReviewSchema).max(MAX_DRAFT_EXERCISES).optional(),
  note: draftNoteSchema.optional(),
});

/** The sanitized partial form of one draft. */
export type ReviewDraftForm = z.infer<typeof reviewDraftFormSchema>;

/**
 * The `targetKey` grammar: `run:<ulid>` | `run:adhoc` | `strength:<ulid>` | `strength:adhoc`.
 * A whole-string check, so a key can never carry a second separator or a non-canonical id.
 */
function isDraftTargetKey(value: string): boolean {
  const separator = value.indexOf(':');

  if (separator <= 0) {
    return false;
  }

  const kind = value.slice(0, separator);
  const targetId = value.slice(separator + 1);

  if (kind !== 'run' && kind !== 'strength') {
    return false;
  }

  return targetId === ADHOC_TARGET_ID || ulidSchema.safeParse(targetId).success;
}

const draftTargetKeySchema = z
  .string()
  .refine(isDraftTargetKey, 'Expected run:<ulid> | run:adhoc | strength:<ulid> | strength:adhoc');

/**
 * One draft record: the ULID envelope, the `targetKey`, the `kind` and the partial form. The
 * `kind` must agree with the `targetKey` prefix, so the two can never disagree, and `deletedAt`
 * must be `null`: deleting a draft removes it from the collection, so a tombstoned row is never a
 * draft a screen may restore (DR-86).
 */
export const reviewDraftSchema = z
  .strictObject({
    ...recordBaseShape,
    deletedAt: z.null(),
    targetKey: draftTargetKeySchema,
    kind: reviewDraftKindSchema,
    form: reviewDraftFormSchema,
  })
  .superRefine((draft, ctx) => {
    if (!draft.targetKey.startsWith(`${draft.kind}:`)) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetKey'],
        message: 'targetKey must start with the draft kind (run: or strength:)',
      });
    }
  });

/** A validated draft record. */
export type ReviewDraft = z.infer<typeof reviewDraftSchema>;

/**
 * The draft key of one target: a planned session id, or `adhoc` when the review is not tied to a
 * planned session. One draft per key, never per field (DR-86).
 */
export function draftTargetKey(kind: ReviewDraftKind, plannedSessionId: string | null): string {
  return `${kind}:${plannedSessionId ?? ADHOC_TARGET_ID}`;
}

/**
 * Parse one stored row. A row that does not satisfy the strict schema is `null` rather than a
 * throw, so a malformed draft fails closed: the form restores nothing and the screen keeps
 * working.
 */
export function parseReviewDraft(raw: unknown): ReviewDraft | null {
  const result = reviewDraftSchema.safeParse(raw);

  return result.success ? result.data : null;
}

/** The one draft of a target, or `null` when the target has none (resolved by scan). */
export function findReviewDraft(
  drafts: readonly ReviewDraft[],
  targetKey: string,
): ReviewDraft | null {
  return drafts.find((draft) => draft.targetKey === targetKey) ?? null;
}
