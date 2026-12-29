import { Button } from '../../components/ui/button';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import {
  stripControlChars,
  type PlannedSession,
  type StrengthReview,
  type StrengthTemplate,
} from '@coach/shared';

import { ScaleRow } from '../components/ScaleRow';
import { draftTargetKey, type ReviewDraft } from '../draft';
import type { ReviewServices } from '../services';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { ExerciseCard } from './ExerciseCard';
import { ExerciseChart } from './ExerciseChart';
import { ExerciseHistory, exerciseSessions } from './ExerciseHistory';
import { SessionReviewFields } from './SessionReviewFields';
import {
  buildStrengthDraft,
  buildStrengthReview,
  emptySessionReviewForm,
  emptyStrengthForm,
  exerciseFormFromReview,
  isAfterSessionOnly,
  isSessionReviewUntouched,
  prefillExercises,
  strengthDueInstant,
  strengthFormFromDraft,
  strengthFormFromReview,
  type SessionReviewFormState,
  type StrengthExerciseForm,
  type StrengthSessionFormState,
} from './sessionForm';
import { STRENGTH_TEMPLATE_IDS } from './templates';

/**
 * The 7C strength session logging screen, mounted inside `/reviews` (REQ-F03-1 … REQ-F03-10).
 *
 * The template comes from the planned session (`strengthTemplate`), or from a visible A/B/C
 * picker when the session carries none; the chosen letter is stored on the review. Each exercise
 * is prefilled from the last session that logged it (else the template) with an **empty** weight
 * input (DR-87), confirmable per set, editable, extendable and skippable with a reason, with the
 * two quick effort answers (disabled until a set is confirmed), form, difficulty and optional
 * joint discomfort.
 *
 * Every change autosaves one draft row for `strength:<plannedSessionId>` (DR-86); the draft is
 * restored on mount, and a saved session is reopened prefilled, keeping its `id`/`createdAt`
 * while advancing `updatedAt`. The screen never builds a store, a clock or a zone: they arrive
 * through the `services` prop, so the whole flow is testable with a fake store and a fixed clock
 * and nothing here reads the wall clock or the network.
 *
 * **Save split with F04.** The shared `strengthReviewSchema` requires the §3.3 after-session
 * block (`strengthFeel`, `rpe`, `challenges`, pain), which F04 owns. So `sessionFormToReview`
 * returns a record only when the form edits an existing review (its after-session block is
 * carried over); a brand-new session is **staged**: the log stays in the draft and the one honest
 * line says so, and no after-session value is invented (card §Risks). Nothing is logged, ever.
 */
export interface StrengthSessionScreenProps {
  readonly session: PlannedSession;
  readonly services: ReviewServices;
  /** Called after a session review is stored (the page re-reads its pending list). */
  readonly onSaved?: () => void | Promise<void>;
}

/** What the screen is doing before the form is usable. */
type LoadState = 'reading' | 'ready' | 'unavailable';

/** The one text the screen can show for a blocked save. */
type SaveError = 'template' | 'schema' | 'store';

/** What the screen reports after a Save that wrote nothing wrong. */
type SaveStatus = 'saved' | 'staged';

/** Longest rendered session title (the plan's own bound, applied again for display). */
const MAX_TITLE_LENGTH = 200;

const TEMPLATE_OPTIONS = STRENGTH_TEMPLATE_IDS.map((template) => ({
  value: template,
  label: formatReviewUi(REVIEW_UI_EN.strengthSession.templateOption, { template }),
}));

export function StrengthSessionScreen({
  session,
  services,
  onSaved,
}: StrengthSessionScreenProps): ReactElement | null {
  const { store, now, timeZone } = services;
  const [loadState, setLoadState] = useState<LoadState>('reading');
  const [form, setForm] = useState<StrengthSessionFormState>(emptyStrengthForm);
  const [existing, setExisting] = useState<StrengthReview | null>(null);
  const [lastReviews, setLastReviews] = useState<readonly StrengthReview[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [status, setStatus] = useState<SaveStatus | null>(null);
  const draftRef = useRef<ReviewDraft | null>(null);
  const writingRef = useRef(false);
  const pendingDraftRef = useRef<StrengthSessionFormState | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadState('reading');

    void (async () => {
      try {
        const [reviews, drafts] = await Promise.all([
          store.listStrengthReviews(),
          store.listDrafts(),
        ]);

        if (cancelled) {
          return;
        }

        const live = liveReviewForSession(reviews, session.id);
        const targetKey = draftTargetKey('strength', session.id);
        const draft = latestDraft(drafts.filter((candidate) => candidate.targetKey === targetKey));
        const sessionTemplate = session.strengthTemplate ?? null;
        const liveReviews = reviews.filter((review) => review.deletedAt === null);

        draftRef.current = draft;
        setExisting(live);
        setLastReviews(liveReviews);
        // A stored review wins over a leftover draft: the record is the truth, and saving
        // deletes the draft anyway.
        setForm(initialForm(live, draft, sessionTemplate, liveReviews));
        setLoadState('ready');
      } catch {
        // A store that cannot be read says so in one honest line: nothing is invented and the
        // storage error is never echoed or logged.
        if (!cancelled) {
          setLoadState('unavailable');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store, session.id, session.strengthTemplate]);

  /**
   * Every change is autosaved as one draft row for this session (REQ-F03-7, DR-86).
   *
   * The writes are coalesced: while one draft write is in flight the next form state waits in a
   * ref, so typing cannot queue dozens of writes and no timer is needed (deterministic in jsdom).
   */
  async function persistDraft(next: StrengthSessionFormState): Promise<void> {
    pendingDraftRef.current = next;

    if (writingRef.current) {
      return;
    }

    writingRef.current = true;

    try {
      while (pendingDraftRef.current !== null) {
        const queued = pendingDraftRef.current;
        pendingDraftRef.current = null;

        const row = buildStrengthDraft(queued, {
          sessionId: session.id,
          now: now(),
          previous: draftRef.current,
        });

        if (row === null) {
          continue;
        }

        await store.saveDraft(row);
        draftRef.current = row;
      }
    } catch {
      // A draft that cannot be written is not a session error: the form stays usable and the
      // save reports its own failure.
    } finally {
      writingRef.current = false;
    }
  }

  function changeForm(next: StrengthSessionFormState): void {
    setForm(next);
    setStatus(null);
    setSaveError(null);
    void persistDraft(next);
  }

  function chooseTemplate(template: StrengthTemplate): void {
    // The template decides the exercise list: prefill it from the last reviews (REQ-F03-2/3).
    changeForm({
      template,
      exercises: prefillExercises({ template, lastReviews }).map(exerciseFormFromReview),
    });
  }

  function changeExercise(next: StrengthExerciseForm): void {
    changeForm({
      ...form,
      exercises: form.exercises.map((exercise) =>
        exercise.exerciseId === next.exerciseId ? next : exercise,
      ),
    });
  }

  function changeAfterSession(next: SessionReviewFormState): void {
    changeForm({ ...form, afterSession: next });
  }

  async function save(): Promise<void> {
    if (saving) {
      return;
    }

    if (form.template === null) {
      setSaveError('template');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setStatus(null);

    const afterSession = form.afterSession ?? emptySessionReviewForm();
    const result = buildStrengthReview({
      form,
      session,
      previous: existing,
      now: now(),
      timeZone,
      dueInstant: dueInstantFor(session, timeZone),
      afterSession,
    });

    if (result.review === null) {
      // A completely untouched after-session block leaves an F03-only session log staged (its
      // draft is already written) instead of inventing values; any answered block that is still
      // refused is a normal schema error.
      const staged = isSessionReviewUntouched(afterSession) && isAfterSessionOnly(result.errors);

      setStatus(staged ? 'staged' : null);
      setSaveError(staged ? null : 'schema');
      setSaving(false);
      return;
    }

    try {
      await store.saveStrengthReview(result.review);

      const draft = draftRef.current;

      if (draft !== null) {
        await store.deleteDraft(draft.id);
        draftRef.current = null;
      }

      setExisting(result.review);
      setStatus('saved');

      if (onSaved !== undefined) {
        await onSaved();
      }
    } catch {
      setSaveError('store');
    } finally {
      setSaving(false);
    }
  }

  if (loadState === 'reading') {
    return null;
  }

  if (loadState === 'unavailable') {
    return (
      <p className="text-base text-[var(--muted-foreground)]">
        {REVIEW_UI_EN.homeCard.unavailable}
      </p>
    );
  }

  const errorText = saveError === null ? null : errorMessage(saveError);
  const afterSession = form.afterSession ?? emptySessionReviewForm();
  const historyReviews =
    existing === null ? lastReviews : lastReviews.filter((review) => review.id !== existing.id);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">
        {formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: displayTitle(session.title) })}
      </h2>
      <p className="text-sm text-[var(--muted-foreground)]">{session.date}</p>

      {form.template === null ? (
        <ScaleRow
          legend={REVIEW_UI_EN.strengthSession.templateLegend}
          options={TEMPLATE_OPTIONS}
          value={form.template}
          onChange={chooseTemplate}
        />
      ) : (
        <p className="text-base text-[var(--foreground)]">
          {formatReviewUi(REVIEW_UI_EN.strengthSession.templateChosen, {
            template: form.template,
          })}
        </p>
      )}

      {form.exercises.map((exercise) => (
        <div key={exercise.exerciseId} className="flex flex-col gap-2">
          <ExerciseCard exercise={exercise} onChange={changeExercise} />
          <ExerciseHistory reviews={historyReviews} exerciseId={exercise.exerciseId} />
          <ExerciseChart
            sessions={exerciseSessions(historyReviews, exercise.exerciseId)}
            exerciseId={exercise.exerciseId}
          />
        </div>
      ))}

      <SessionReviewFields value={afterSession} onChange={changeAfterSession} />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={saving}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 py-2 text-base font-semibold"
          onClick={() => {
            void save();
          }}
        >
          {saving ? REVIEW_UI_EN.strengthSession.saving : REVIEW_UI_EN.strengthSession.save}
        </Button>
      </div>

      {errorText === null ? null : (
        <p role="alert" className="text-base text-[var(--warning)]">
          {errorText}
        </p>
      )}

      {status === null ? null : (
        <p role="status" className="text-base text-[var(--muted-foreground)]">
          {status === 'saved'
            ? REVIEW_UI_EN.strengthSession.saved
            : REVIEW_UI_EN.strengthSession.staged}
        </p>
      )}
    </section>
  );
}

/** One translated sentence per blocked or failed save; no schema or storage text is echoed. */
function errorMessage(error: SaveError): string {
  switch (error) {
    case 'template':
      return REVIEW_UI_EN.strengthSession.errorTemplate;
    case 'schema':
      return REVIEW_UI_EN.strengthSession.errorSchema;
    case 'store':
      return REVIEW_UI_EN.strengthSession.errorStore;
  }
}

/**
 * The form the screen opens with: the stored review, else the restored draft, else a fresh
 * prefill of the resolved template (REQ-F03-2/3/7). No draft and no template leaves the picker.
 */
function initialForm(
  live: StrengthReview | null,
  draft: ReviewDraft | null,
  sessionTemplate: StrengthTemplate | null,
  liveReviews: readonly StrengthReview[],
): StrengthSessionFormState {
  if (live !== null) {
    return strengthFormFromReview(live);
  }

  const restored = draft === null ? null : strengthFormFromDraft(draft.form);
  const template = restored?.template ?? sessionTemplate;

  if (template === null) {
    return restored ?? emptyStrengthForm();
  }

  if (restored !== null && restored.exercises.length > 0) {
    return restored;
  }

  return {
    template,
    exercises: prefillExercises({ template, lastReviews: liveReviews }).map(exerciseFormFromReview),
  };
}

/** The newest live strength review of one session, or `null`. */
function liveReviewForSession(
  reviews: readonly StrengthReview[],
  plannedSessionId: string,
): StrengthReview | null {
  return reviews
    .filter((review) => review.deletedAt === null && review.plannedSessionId === plannedSessionId)
    .reduce<StrengthReview | null>((latest, candidate) => {
      if (latest === null || candidate.updatedAt >= latest.updatedAt) {
        return candidate;
      }

      return latest;
    }, null);
}

/**
 * The newest of the draft rows of one target.
 *
 * DR-86 keeps one row per `targetKey`, but an imported or legacy store can still hand back more
 * than one row with the same key; restoring the most recently updated row is the only honest
 * choice there, and the draft row id is shared, so the next save upserts it.
 */
function latestDraft(drafts: readonly ReviewDraft[]): ReviewDraft | null {
  return drafts.reduce<ReviewDraft | null>((latest, candidate) => {
    if (latest === null || candidate.updatedAt >= latest.updatedAt) {
      return candidate;
    }

    return latest;
  }, null);
}

/** The session's DR-87 review anchor, or an empty string when the date or zone is unusable. */
function dueInstantFor(session: PlannedSession, timeZone: string): string {
  try {
    return strengthDueInstant(session.date, timeZone);
  } catch {
    // Left empty on purpose: `sessionFormToReview` reports the unusable anchor as a schema issue.
    return '';
  }
}

/** The session title as plain text: control characters stripped and the length capped. */
function displayTitle(title: string): string {
  const cleaned = stripControlChars(title).trim();

  return cleaned.length > MAX_TITLE_LENGTH ? `${cleaned.slice(0, MAX_TITLE_LENGTH)}…` : cleaned;
}
