import { Button } from '../../components/ui/button';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import {
  FELT_STRENGTH_IDS,
  FELT_STRENGTH_VALUES,
  REVIEW_TRANSLATION_EN,
  describeRpe,
  stripControlChars,
  type Activity,
  type Plan,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';

import { selectPlan } from '../../import/ImportPanel';
import { ScaleRow } from '../components/ScaleRow';
import { draftTargetKey, type ReviewDraft } from '../draft';
import type { ReviewServices } from '../services';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { RunReviewDetails } from './RunReviewDetails';
import {
  type RunReviewBlockReason,
  type RunReviewFormState,
  NOTE_LIMIT,
  buildRunDraft,
  buildRunReview,
  canSaveRunReview,
  emptyRunReviewForm,
  formFromDraft,
  formFromReview,
  isSkippedRunReview,
  runReviewBlockReason,
} from './runForm';

/**
 * The 7B run review screen, mounted inside `/reviews` (REQ-F02-1 … REQ-F02-9, DR-84).
 *
 * The quick layer asks for `feltStrength` and `rpe` — both empty at start (Review §1.6) — with a
 * **Save** that stays disabled until both are answered, and an **Add details** layer that opens
 * the rest (§2.1). The skipped path shows a reason only and hides the quick fields (§2.1,
 * REQ-F02-5). Every change autosaves one draft row for this session (DR-86), the draft is restored
 * on mount, and saving the review deletes it. An existing review opens prefilled and keeps its
 * `id`/`createdAt` (REQ-F02-7).
 *
 * The screen never builds a store, a clock or a zone: they arrive through the `services` prop, so
 * the whole flow is testable with a fake store and a fixed clock, and nothing here reads the wall
 * clock or the network. The record is built and validated by `buildRunReview` before it leaves the
 * screen, and a refusal writes nothing.
 */
export interface RunReviewScreenProps {
  readonly session: PlannedSession;
  readonly services: ReviewServices;
  /** Called after a review is stored (the page re-reads its pending list). */
  readonly onSaved?: () => void | Promise<void>;
}

/** What the screen is doing before the form is usable. */
type LoadState = 'reading' | 'ready' | 'unavailable';

/** The one text the screen can show for a blocked save. */
type SaveError = RunReviewBlockReason | 'schema' | 'store';

/** Longest rendered session title (the plan's own bound, applied again for display). */
const MAX_TITLE_LENGTH = 200;

const FELT_STRENGTH_OPTIONS = FELT_STRENGTH_VALUES.map((value, index) => ({
  value,
  label: REVIEW_TRANSLATION_EN.feltStrength[FELT_STRENGTH_IDS[index]],
}));

const RPE_OPTIONS = Array.from({ length: 10 }, (_unused, index) => index + 1).map((rpe) => {
  const descriptor = describeRpe(rpe);

  return {
    value: rpe,
    label: String(rpe),
    ...(descriptor === null
      ? {}
      : { description: REVIEW_TRANSLATION_EN.rpeDescriptors[descriptor] }),
  };
});

export function RunReviewScreen({
  session,
  services,
  onSaved,
}: RunReviewScreenProps): ReactElement | null {
  const { store, now } = services;
  const [loadState, setLoadState] = useState<LoadState>('reading');
  const [form, setForm] = useState<RunReviewFormState>(emptyRunReviewForm);
  const [existing, setExisting] = useState<RunReview | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [activities, setActivities] = useState<readonly Activity[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [saved, setSaved] = useState(false);
  const draftRef = useRef<ReviewDraft | null>(null);
  const writingRef = useRef(false);
  const pendingDraftRef = useRef<RunReviewFormState | null>(null);
  const detailsId = useId();
  const rpeHintId = useId();

  useEffect(() => {
    let cancelled = false;
    setLoadState('reading');

    void (async () => {
      try {
        const [plans, storedActivities, reviews, drafts] = await Promise.all([
          store.listPlans(),
          store.listActivities(),
          store.listRunReviews(),
          store.listDrafts(),
        ]);

        if (cancelled) {
          return;
        }

        const live =
          reviews.find(
            (review) => review.deletedAt === null && review.plannedSessionId === session.id,
          ) ?? null;
        const targetKey = draftTargetKey('run', session.id);
        const draft = latestDraft(drafts.filter((candidate) => candidate.targetKey === targetKey));

        draftRef.current = draft;
        setPlan(selectPlan(plans));
        setActivities(storedActivities);
        setExisting(live);
        // An existing review wins over a leftover draft: the record is the truth, and saving
        // deletes the draft anyway.
        setForm(
          live !== null
            ? formFromReview(live)
            : draft !== null
              ? formFromDraft(draft.form)
              : emptyRunReviewForm(),
        );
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
  }, [store, session.id]);

  /**
   * Every change is autosaved as one draft row for this session (REQ-F02-6, DR-86).
   *
   * The writes are coalesced: while one draft write is in flight the next form state waits in a
   * ref, so typing cannot queue dozens of writes and no timer is needed (deterministic in jsdom).
   */
  async function persistDraft(next: RunReviewFormState): Promise<void> {
    pendingDraftRef.current = next;

    if (writingRef.current) {
      return;
    }

    writingRef.current = true;

    try {
      while (pendingDraftRef.current !== null) {
        const queued = pendingDraftRef.current;
        pendingDraftRef.current = null;

        const row = buildRunDraft(queued, {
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
      // A draft that cannot be written is not a review error: the form stays usable and the
      // review save reports its own failure.
    } finally {
      writingRef.current = false;
    }
  }

  function changeForm(next: RunReviewFormState): void {
    setForm(next);
    setSaved(false);
    setSaveError(null);
    void persistDraft(next);
  }

  async function save(): Promise<void> {
    if (saving) {
      return;
    }

    const blocked = runReviewBlockReason(form);

    if (blocked !== null) {
      setSaveError(blocked);
      return;
    }

    setSaving(true);
    setSaveError(null);

    const result = buildRunReview(form, {
      services,
      session,
      activityId: null,
      plan,
      activities,
      existing,
    });

    if ('errors' in result) {
      // The schema refused the record: one honest sentence, nothing written, the draft kept.
      setSaveError('schema');
      setSaving(false);
      return;
    }

    try {
      await store.saveRunReview(result.review);

      const draft = draftRef.current;

      if (draft !== null) {
        await store.deleteDraft(draft.id);
        draftRef.current = null;
      }

      setExisting(result.review);
      setSaved(true);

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

  const skipped = isSkippedRunReview(form);
  const saveDisabled = saving || !canSaveRunReview(form);
  const errorText = saveError === null ? null : errorMessage(saveError);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">
        {formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: displayTitle(session.title) })}
      </h2>
      <p className="text-sm text-[var(--muted-foreground)]">{session.date}</p>

      {skipped ? (
        <p className="text-base text-[var(--muted-foreground)]">
          {REVIEW_UI_EN.runReview.skippedNotice}
        </p>
      ) : (
        <>
          <ScaleRow
            legend={REVIEW_UI_EN.runReview.feltStrengthLegend}
            options={FELT_STRENGTH_OPTIONS}
            value={form.feltStrength}
            onChange={(feltStrength: number) => {
              changeForm({ ...form, feltStrength });
            }}
          />
          <ScaleRow
            legend={REVIEW_UI_EN.runReview.rpeLegend}
            hint={REVIEW_UI_EN.runReview.rpeHint}
            hintId={rpeHintId}
            options={RPE_OPTIONS}
            value={form.rpe}
            onChange={(rpe: number) => {
              changeForm({ ...form, rpe });
            }}
          />
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={saveDisabled}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 py-2 text-base font-semibold"
          onClick={() => {
            void save();
          }}
        >
          {saving ? REVIEW_UI_EN.runReview.saving : REVIEW_UI_EN.runReview.save}
        </Button>
        <Button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-4 py-2 text-base"
          onClick={() => {
            setDetailsOpen((open) => !open);
          }}
        >
          {detailsOpen ? REVIEW_UI_EN.runReview.hideDetails : REVIEW_UI_EN.runReview.addDetails}
        </Button>
      </div>

      {detailsOpen ? (
        <div id={detailsId}>
          <RunReviewDetails value={form} onChange={changeForm} />
        </div>
      ) : null}

      {errorText === null ? null : (
        <p role="alert" className="text-base text-[var(--warning)]">
          {errorText}
        </p>
      )}

      {saved ? (
        <p role="status" className="text-base text-[var(--muted-foreground)]">
          {REVIEW_UI_EN.runReview.saved}
        </p>
      ) : null}
    </section>
  );
}

/** One translated sentence per blocked save; no schema or storage text ever reaches the user. */
function errorMessage(error: SaveError): string {
  switch (error) {
    case 'quick':
      return REVIEW_UI_EN.runReview.errorQuick;
    case 'reason':
      return REVIEW_UI_EN.runReview.errorReason;
    case 'pain':
      return REVIEW_UI_EN.runReview.errorPain;
    case 'note':
      return formatReviewUi(REVIEW_UI_EN.note.overLimit, { max: String(NOTE_LIMIT) });
    case 'schema':
      return REVIEW_UI_EN.runReview.errorSchema;
    case 'store':
      return REVIEW_UI_EN.runReview.errorStore;
  }
}

/**
 * The newest of the draft rows of one target.
 *
 * DR-86 keeps one row per `targetKey`, but an imported or legacy store can still hand back more
 * than one row with the same key. Restoring the most recently updated row is the only honest
 * choice there; the draft row id is shared, so the next save upserts it without piling up rows.
 */
function latestDraft(drafts: readonly ReviewDraft[]): ReviewDraft | null {
  return drafts.reduce<ReviewDraft | null>((latest, candidate) => {
    if (latest === null || candidate.updatedAt >= latest.updatedAt) {
      return candidate;
    }

    return latest;
  }, null);
}

/** The session title as plain text: control characters stripped and the length capped. */
function displayTitle(title: string): string {
  const cleaned = stripControlChars(title).trim();

  return cleaned.length > MAX_TITLE_LENGTH ? `${cleaned.slice(0, MAX_TITLE_LENGTH)}…` : cleaned;
}
